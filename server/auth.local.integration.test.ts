import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { createContext, type TrpcContext } from "./_core/context";
import { CUSTOM_AUTH_COOKIE_NAME, CUSTOM_CSRF_COOKIE_NAME, requestHasValidCsrf } from "./_core/customAuth";

const integrationSuite = process.env.RUN_LOCAL_AUTH_INTEGRATION === "1" ? describe : describe.skip;

type CookieCall = { name: string; value: string; options: Record<string, unknown> };
function makeRequest(cookie?: string, csrfHeader?: string) {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  if (csrfHeader) headers["x-ailecart-csrf"] = csrfHeader;
  return {
    protocol: "https",
    ip: "192.0.2.44",
    socket: { remoteAddress: "192.0.2.44" },
    headers,
  } as TrpcContext["req"];
}
function makeResponse(cookies: CookieCall[], cleared: Array<{ name: string; options: Record<string, unknown> }> = []) {
  return {
    cookie: (name: string, value: string, options: Record<string, unknown>) => { cookies.push({ name, value, options }); },
    clearCookie: (name: string, options: Record<string, unknown>) => { cleared.push({ name, options }); },
  } as TrpcContext["res"];
}

integrationSuite("local username/password authentication (isolated database only)", () => {
  it("rejects bad credentials and anonymous data access, then accepts a session and logs out", async () => {
    const setCookies: CookieCall[] = [];
    const cleared: Array<{ name: string; options: Record<string, unknown> }> = [];
    const anonymous = await createContext({ req: makeRequest(), res: makeResponse(setCookies, cleared) } as never);
    const anonymousCaller = appRouter.createCaller(anonymous);
    expect(await anonymousCaller.auth.me()).toBeNull();
    await expect(anonymousCaller.auth.login({ username: "wrong-admin", password: "Definitely-Wrong-Password" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(anonymousCaller.agent.status()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(anonymousCaller.agent.conversation({ id: "private-conversation" })).rejects.toMatchObject({ code: "FORBIDDEN" });

    const throttleCtx = await createContext({ req: { ...makeRequest(), ip: "192.0.2.45" } as TrpcContext["req"], res: makeResponse([], []) } as never);
    const throttleCaller = appRouter.createCaller(throttleCtx);
    for (let attempt = 0; attempt < 5; attempt++) {
      await expect(throttleCaller.auth.login({ username: "integration-admin", password: "Wrong-Password-2026!" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    }
    await expect(throttleCaller.auth.login({ username: "integration-admin", password: "Integration-Only-Password-2026!" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    await expect(anonymousCaller.auth.login({ username: "integration-admin", password: "Integration-Only-Password-2026!" })).resolves.toEqual({ success: true });
    expect(setCookies).toHaveLength(2);
    const sessionCookie = setCookies.find(cookie => cookie.name === CUSTOM_AUTH_COOKIE_NAME)!;
    const csrfCookie = setCookies.find(cookie => cookie.name === CUSTOM_CSRF_COOKIE_NAME)!;
    expect(sessionCookie.options).toMatchObject({ httpOnly: true, secure: true, sameSite: "none", path: "/" });
    expect(csrfCookie.options).toMatchObject({ httpOnly: false, secure: true, sameSite: "none", path: "/" });

    const token = sessionCookie.value;
    const csrfToken = csrfCookie.value;
    const authenticatedRequest = makeRequest(`${CUSTOM_AUTH_COOKIE_NAME}=${token}; ${CUSTOM_CSRF_COOKIE_NAME}=${csrfToken}`, csrfToken);
    expect(requestHasValidCsrf(authenticatedRequest)).toBe(true);
    expect(requestHasValidCsrf(makeRequest(`${CUSTOM_AUTH_COOKIE_NAME}=${token}; ${CUSTOM_CSRF_COOKIE_NAME}=${csrfToken}`, "not-the-cookie-token"))).toBe(false);
    const authenticated = await createContext({ req: authenticatedRequest, res: makeResponse(setCookies, cleared) } as never);
    const authenticatedCaller = appRouter.createCaller(authenticated);
    expect(await authenticatedCaller.auth.me()).toMatchObject({ name: "integration-admin", role: "admin" });
    expect(await authenticatedCaller.agent.status()).toMatchObject({ governance: "ADN L’ÉCART actif" });
    expect((await authenticatedCaller.agent.conversations()).length).toBeGreaterThanOrEqual(0);

    await authenticatedCaller.auth.logout();
    expect(cleared).toHaveLength(2);
    expect(cleared.find(cookie => cookie.name === CUSTOM_AUTH_COOKIE_NAME)).toMatchObject({ options: { httpOnly: true, secure: true, sameSite: "none" } });
    expect(cleared.find(cookie => cookie.name === CUSTOM_CSRF_COOKIE_NAME)).toMatchObject({ options: { httpOnly: false, secure: true, sameSite: "none" } });
    const afterLogout = await createContext({ req: makeRequest(), res: makeResponse(setCookies, cleared) } as never);
    expect(await appRouter.createCaller(afterLogout).auth.me()).toBeNull();
  });
});
