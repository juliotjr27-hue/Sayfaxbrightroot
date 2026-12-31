export type StringEnvironment = Record<string, string | undefined>;
export type LocalAuthState = "empty" | "incomplete" | "configured";

const hasValue = (value: string | undefined) => Boolean(value?.trim());

export function getLocalAuthState(environment: StringEnvironment): LocalAuthState {
  const username = hasValue(environment.ECART_ADMIN_USERNAME);
  const passwordHash = hasValue(environment.ECART_ADMIN_PASSWORD_HASH);
  const sessionSecret = hasValue(environment.ECART_SESSION_SECRET) || hasValue(environment.MANUS_JWT_SECRET);
  const hasAnyAdminConfiguration = username || passwordHash || hasValue(environment.ECART_SESSION_SECRET);

  if (!hasAnyAdminConfiguration) return "empty";
  return username && passwordHash && sessionSecret ? "configured" : "incomplete";
}

/** Fill only unset/blank process variables from the parsed .env.local file. */
export function applyLocalEnvFallback(
  target: StringEnvironment,
  localValues: Record<string, string>,
): void {
  for (const [key, value] of Object.entries(localValues)) {
    if (!hasValue(target[key]) && hasValue(value)) target[key] = value;
  }
}
