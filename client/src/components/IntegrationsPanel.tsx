import { useState } from "react";
import { AlertTriangle, CheckCircle2, CircleDashed, ExternalLink, Pause, Play, Plus, RefreshCw, Trash2, Webhook, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";

type Integration = {
  id: string;
  name: string;
  description: string | null;
  host: string;
  enabled: boolean;
  approvalRequired: boolean;
  tokenConfigured: boolean;
  authMode: "none" | "bearer" | "api_key";
  authHeaderName: string | null;
  lastTestAt: Date | string | null;
  lastTestHttpStatus: number | null;
  lastTestErrorCode: string | null;
  lastTestDurationMs: number | null;
  verified: boolean;
};

type FormState = {
  name: string;
  description: string;
  endpointUrl: string;
  authMode: "none" | "bearer" | "api_key";
  authHeaderName: string;
  authSecret: string;
  clearCredential: boolean;
  enabled: boolean;
  approvalRequired: boolean;
};

const blankForm = (): FormState => ({ name: "", description: "", endpointUrl: "", authMode: "none", authHeaderName: "x-api-key", authSecret: "", clearCredential: false, enabled: true, approvalRequired: true });
const inputClass = "mt-1.5 h-11 w-full rounded-xl border border-[#cbd9ce] bg-white px-3 text-sm text-[#31483b] outline-none placeholder:text-[#a0aca4] focus:border-[#83a990]";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl border border-[#dce5dd] bg-white px-3 py-2 text-sm font-medium text-[#46614f] transition hover:border-[#9ab9a4] hover:bg-[#f7fbf7] disabled:cursor-not-allowed disabled:opacity-50";

function formatDate(value: Date | string | null) {
  if (!value) return "Jamais";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date indisponible" : new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function IntegrationsPanel() {
  const [form, setForm] = useState<FormState>(blankForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmTestId, setConfirmTestId] = useState<string | null>(null);
  const [logsIntegrationId, setLogsIntegrationId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const utils = trpc.useUtils();
  const integrations = trpc.integrations.list.useQuery();
  const create = trpc.integrations.create.useMutation({ onSuccess: async () => { setForm(blankForm()); setEditingId(null); setFormError(""); setNotice("Webhook enregistré. Aucun test n’a été lancé automatiquement."); await utils.integrations.list.invalidate(); } });
  const update = trpc.integrations.update.useMutation({ onSuccess: async () => { setForm(blankForm()); setEditingId(null); setFormError(""); setNotice("Modifications enregistrées. Aucun test n’a été lancé automatiquement."); await utils.integrations.list.invalidate(); } });
  const remove = trpc.integrations.remove.useMutation({ onSuccess: async () => { setConfirmDeleteId(null); setNotice("Webhook supprimé."); await utils.integrations.list.invalidate(); } });
  const test = trpc.integrations.test.useMutation({ onSuccess: async () => { setConfirmTestId(null); setNotice("Résultat du test actualisé."); await utils.integrations.list.invalidate(); } });
  const runHistory = trpc.integrations.runs.useQuery({ id: logsIntegrationId ?? "" }, { enabled: Boolean(logsIntegrationId) });

  const startEdit = (item: Integration) => {
    setEditingId(item.id);
    // Intentionally do not populate the URL or saved credential into browser state.
    setForm({ name: item.name, description: item.description ?? "", endpointUrl: "", authMode: item.authMode, authHeaderName: item.authHeaderName ?? "x-api-key", authSecret: "", clearCredential: false, enabled: item.enabled, approvalRequired: item.approvalRequired });
    setFormError("");
    setNotice("");
  };
  const cancelEdit = () => { setEditingId(null); setForm(blankForm()); setFormError(""); };
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setNotice("");
    const name = form.name.trim();
    if (!name) { setFormError("Donne un nom à cette intégration."); return; }
    if (!editingId && !form.endpointUrl.trim()) { setFormError("L’URL du webhook est requise."); return; }
    if (form.endpointUrl.trim() && !/^https:\/\//i.test(form.endpointUrl.trim())) { setFormError("Utilise une URL HTTPS pour le webhook."); return; }
    if (form.authMode !== "none" && !editingId && !form.authSecret.trim()) { setFormError("Ajoute le jeton ou la clé API correspondant au mode d’authentification."); return; }
    if (form.authMode === "api_key" && !/^[!#$%&'*+.^_`|~0-9A-Za-z-]{1,64}$/.test(form.authHeaderName)) { setFormError("Le nom de l’en-tête API est invalide."); return; }
    if (editingId) {
      update.mutate({ id: editingId, name, description: form.description.trim() || undefined, ...(form.endpointUrl.trim() ? { endpointUrl: form.endpointUrl.trim() } : {}), authMode: form.authMode, ...(form.authMode === "api_key" ? { authHeaderName: form.authHeaderName } : {}), ...(form.authSecret ? { authSecret: form.authSecret } : {}), ...(form.clearCredential ? { clearCredential: true } : {}), enabled: form.enabled, approvalRequired: form.approvalRequired });
    } else {
      create.mutate({ name, description: form.description.trim() || undefined, endpointUrl: form.endpointUrl.trim(), authMode: form.authMode, ...(form.authMode === "api_key" ? { authHeaderName: form.authHeaderName } : {}), ...(form.authSecret ? { authSecret: form.authSecret } : {}), enabled: form.enabled, approvalRequired: form.approvalRequired });
    }
  };
  const saving = create.isPending || update.isPending;
  const items = (integrations.data?.items ?? []) as Integration[];

  return <section className="min-h-full bg-[#f6f7f4] px-5 py-7 text-[#1e2d26] md:px-10">
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[10px] uppercase tracking-[0.22em] text-[#789080]">Administration · connexions</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#183126]">API & intégrations</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#6f8176]">Configure les destinations webhook sortantes et vérifie leur réponse réelle.</p></div>
        {!editingId && <Button onClick={() => { setForm(blankForm()); setFormError(""); setNotice(""); }} className="gap-2 bg-[#1f5c43] hover:bg-[#174b36]"><Plus className="h-4 w-4" />Ajouter un webhook</Button>}
      </header>

      <div role="note" className="mb-5 rounded-2xl border border-[#cbd9ce] bg-[#eef4ee] p-4 text-sm leading-6 text-[#496352]"><p className="font-semibold text-[#294a36]">Périmètre de cette première version</p><p className="mt-1">Cette page gère et teste des webhooks sortants. L’exécution d’appels par l’Agent nécessite encore une gouvernance et un mapping d’actions : elle n’est pas active ici.</p></div>
      <div role="alert" className="mb-6 flex gap-3 rounded-2xl border border-[#ead9b8] bg-[#fffaf0] p-4 text-sm leading-6 text-[#745b2f]"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" /><div><p className="font-semibold">Un test envoie une vraie requête POST</p><p className="mt-1">Le service destinataire peut traiter cette requête et démarrer une automatisation. Le test n’est jamais lancé à l’enregistrement : déclenche-le uniquement quand tu es prêt·e.</p></div></div>

      {(notice || formError || integrations.error || create.error || update.error || remove.error || test.error) && <div role="status" className={`mb-5 rounded-xl border px-4 py-3 text-sm ${formError || integrations.error || create.error || update.error || remove.error || test.error ? "border-red-200 bg-red-50 text-red-700" : "border-[#cbd9ce] bg-white text-[#496352]"}`}>{formError || integrations.error?.message || create.error?.message || update.error?.message || remove.error?.message || test.error?.message || notice}</div>}

      <form onSubmit={submit} className="mb-6 rounded-[24px] border border-[#dce5dd] bg-white p-5 shadow-[0_12px_40px_rgba(49,72,59,0.04)] md:p-6">
        <div className="mb-5 flex items-center gap-3"><div className="rounded-xl bg-[#e7f1e8] p-2.5 text-[#1f5c43]"><Webhook className="h-5 w-5" /></div><div><h2 className="font-semibold text-[#183126]">{editingId ? "Modifier l’intégration" : "Nouvelle intégration"}</h2><p className="text-xs text-[#829087]">Les informations sensibles ne sont pas réaffichées après enregistrement.</p></div></div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-[#31483b]">Nom<input className={inputClass} required maxLength={120} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Ex. Notifications internes" /></label>
          <label className="text-sm font-medium text-[#31483b]">URL HTTPS du webhook<input className={inputClass} type="url" autoComplete="url" required={!editingId} value={form.endpointUrl} onChange={event => setForm({ ...form, endpointUrl: event.target.value })} placeholder={editingId ? "Laisser vide pour conserver l’URL enregistrée" : "https://exemple.fr/webhook"} /></label>
          <label className="text-sm font-medium text-[#31483b]">Authentification<select className={inputClass} value={form.authMode} onChange={event => setForm({ ...form, authMode: event.target.value as FormState["authMode"], clearCredential: event.target.value === "none", authSecret: event.target.value === "none" ? "" : form.authSecret })}><option value="none">Aucune</option><option value="bearer">Jeton Bearer</option><option value="api_key">Clé API dans un header</option></select></label>
          {form.authMode === "api_key" && <label className="text-sm font-medium text-[#31483b]">Nom du header<input className={inputClass} maxLength={64} value={form.authHeaderName} onChange={event => setForm({ ...form, authHeaderName: event.target.value })} placeholder="x-api-key" /></label>}
          {form.authMode !== "none" && <label className="text-sm font-medium text-[#31483b]">{form.authMode === "bearer" ? "Jeton Bearer" : "Clé API"}<span className="font-normal text-[#829087]"> (secret)</span><input className={inputClass} type="password" autoComplete="new-password" value={form.authSecret} onChange={event => setForm({ ...form, authSecret: event.target.value, clearCredential: false })} placeholder={editingId ? "Vide = conserver la valeur actuelle" : "Saisie masquée"} />{editingId && <span className="mt-1 block text-xs text-[#829087]">{items.find(item => item.id === editingId)?.tokenConfigured ? "Une valeur est déjà configurée, elle ne sera pas réaffichée." : "Aucune valeur enregistrée."}<button type="button" className="ml-2 text-red-700 underline" onClick={() => setForm({ ...form, clearCredential: true, authSecret: "" })}>Supprimer le secret enregistré</button></span>}</label>}
          <label className="text-sm font-medium text-[#31483b]">Description <span className="font-normal text-[#829087]">(facultative)</span><input className={inputClass} maxLength={500} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="À quoi sert cette connexion ?" /></label>
        </div>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
          <label className="flex cursor-pointer items-start gap-2 text-sm text-[#496352]"><input type="checkbox" className="mt-1 accent-[#1f5c43]" checked={form.enabled} onChange={event => setForm({ ...form, enabled: event.target.checked })} /><span><span className="font-medium">Activé</span><span className="block text-xs text-[#829087]">Mettre ce webhook en pause ou en service.</span></span></label>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-[#496352]"><input type="checkbox" className="mt-1 accent-[#1f5c43]" checked={form.approvalRequired} onChange={event => setForm({ ...form, approvalRequired: event.target.checked })} /><span><span className="font-medium">Approbation requise</span><span className="block text-xs text-[#829087]">Réglage de politique pour un futur usage par l’Agent, non actif actuellement.</span></span></label>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" onClick={cancelEdit}>Annuler</Button><Button type="submit" disabled={saving} className="bg-[#1f5c43] hover:bg-[#174b36]">{saving ? "Enregistrement…" : "Enregistrer sans tester"}</Button></div>
      </form>

      {integrations.isLoading ? <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#7a8c81]"><CircleDashed className="h-4 w-4 animate-spin" />Chargement des intégrations…</div> : integrations.error ? <div className="rounded-2xl border border-red-100 bg-white p-6 text-sm text-red-700">Impossible de charger les intégrations pour le moment.</div> : items.length === 0 ? <div className="rounded-[24px] border border-dashed border-[#cbd9ce] bg-white px-6 py-12 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e7f1e8] text-[#568169]"><Webhook className="h-6 w-6" /></div><h2 className="mt-4 text-lg font-semibold text-[#183126]">Aucun webhook configuré</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#718478]">Ajoute une destination sortante pour la gérer et lancer un test manuel quand tu le souhaites.</p><Button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="mt-5 gap-2 bg-[#1f5c43] hover:bg-[#174b36]"><Plus className="h-4 w-4" />Ajouter un webhook</Button></div> : <div className="space-y-4">{items.map(item => <article key={item.id} className="rounded-[24px] border border-[#dce5dd] bg-white p-5 shadow-[0_12px_40px_rgba(49,72,59,0.04)] md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4"><div className="flex min-w-0 items-start gap-3"><div className="rounded-xl bg-[#e7f1e8] p-2.5 text-[#568169]"><Webhook className="h-5 w-5" /></div><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold text-[#183126]">{item.name}</h2><span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${item.enabled ? "bg-[#eaf5ec] text-[#356047]" : "bg-[#f0f2f0] text-[#748078]"}`}>{item.enabled ? "Activé" : "En pause"}</span><span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${item.verified ? "bg-[#eaf5ec] text-[#356047]" : "bg-[#f4f2ec] text-[#81785e]"}`}>{item.verified ? "Test réussi" : "Non vérifié"}</span></div>{item.description && <p className="mt-1 text-sm text-[#718478]">{item.description}</p>}<p className="mt-2 flex items-center gap-1.5 break-all text-xs text-[#829087]"><ExternalLink className="h-3.5 w-3.5 shrink-0" />{item.host}</p></div></div>
          <div className="flex flex-wrap gap-2"><button type="button" className={buttonClass} onClick={() => setConfirmTestId(item.id)} disabled={test.isPending || !item.enabled}><RefreshCw className={`h-4 w-4 ${test.isPending ? "animate-spin" : ""}`} />Tester maintenant</button><button type="button" className={buttonClass} onClick={() => update.mutate({ id: item.id, enabled: !item.enabled })} disabled={update.isPending}>{item.enabled ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{item.enabled ? "Mettre en pause" : "Activer"}</button><button type="button" className={buttonClass} onClick={() => { startEdit(item); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Modifier</button><button type="button" className={buttonClass} onClick={() => setLogsIntegrationId(logsIntegrationId === item.id ? null : item.id)}>Historique</button><button type="button" aria-label={`Supprimer ${item.name}`} className="inline-flex items-center justify-center rounded-xl border border-red-100 bg-white px-3 py-2 text-sm text-red-700 hover:bg-red-50" onClick={() => setConfirmDeleteId(item.id)}><Trash2 className="h-4 w-4" /><span className="sr-only">Supprimer</span></button></div>
        </div>
        <div className="mt-5 grid gap-3 rounded-2xl bg-[#f6f8f5] p-4 text-xs text-[#718478] sm:grid-cols-2 lg:grid-cols-4"><p><span className="block text-[#8a9a90]">Authentification</span><span className="mt-1 block font-medium text-[#496352]">{item.authMode === "none" ? "Aucune" : item.authMode === "bearer" ? `Bearer · ${item.tokenConfigured ? "secret masqué" : "non configuré"}` : `API key ${item.authHeaderName ?? "header"} · ${item.tokenConfigured ? "secret masqué" : "non configurée"}`}</span></p><p><span className="block text-[#8a9a90]">Dernier test réel</span><span className="mt-1 block font-medium text-[#496352]">{formatDate(item.lastTestAt)}</span></p><p><span className="block text-[#8a9a90]">Réponse</span><span className="mt-1 block font-medium text-[#496352]">{item.lastTestHttpStatus ? `HTTP ${item.lastTestHttpStatus}` : item.lastTestErrorCode ? item.lastTestErrorCode : "Aucun résultat"}{item.lastTestDurationMs != null ? ` · ${item.lastTestDurationMs} ms` : ""}</span></p><p><span className="block text-[#8a9a90]">Politique d’approbation</span><span className="mt-1 block font-medium text-[#496352]">{item.approvalRequired ? "Requise" : "Non requise"} · réglage futur Agent, non actif</span></p></div>
        {logsIntegrationId === item.id && <div className="mt-4 rounded-2xl border border-[#dce5dd] bg-[#f8faf7] p-4"><h3 className="text-sm font-semibold text-[#294a36]">Historique des tests · derniers 50</h3>{runHistory.isLoading ? <p className="mt-2 text-xs text-[#829087]">Chargement…</p> : runHistory.error ? <p className="mt-2 text-xs text-red-700">Impossible de charger l’historique.</p> : (runHistory.data ?? []).length === 0 ? <p className="mt-2 text-xs text-[#829087]">Aucun test réel enregistré.</p> : <ul className="mt-3 space-y-2">{runHistory.data!.map(run => <li key={run.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-[#e2e9e2] pt-2 text-xs"><span className={run.outcome === "success" ? "font-medium text-[#356047]" : "font-medium text-red-700"}>{run.outcome === "success" ? "Succès" : "Échec"} · {run.httpStatus ? `HTTP ${run.httpStatus}` : run.errorCode ?? "Erreur inconnue"} · {run.durationMs} ms</span><time className="text-[#829087]">{formatDate(run.createdAt)}</time></li>)}</ul>}</div>}
        {confirmTestId === item.id && <div role="alertdialog" aria-label="Confirmer le test du webhook" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="font-semibold text-amber-900">Envoyer une vraie requête au webhook « {item.name} » ?</p><p className="mt-1 text-sm leading-5 text-amber-800">Destination : {item.host}. Le POST de test peut déclencher une automatisation chez le destinataire. Aucun test n’est lancé sans cette confirmation.</p><div className="mt-3 flex flex-wrap justify-end gap-2"><button type="button" className={buttonClass} onClick={() => setConfirmTestId(null)}><X className="h-4 w-4" />Annuler</button><Button disabled={test.isPending} onClick={() => test.mutate({ id: item.id })} className="bg-amber-800 hover:bg-amber-900">{test.isPending ? "Envoi du test…" : "Confirmer et envoyer le test"}</Button></div></div>}
        {confirmDeleteId === item.id && <div role="alertdialog" aria-label="Confirmer la suppression" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-3"><p className="text-sm text-red-800">Supprimer « {item.name} » ? Cette action est définitive.</p><div className="flex gap-2"><button type="button" className={buttonClass} onClick={() => setConfirmDeleteId(null)}><X className="h-4 w-4" />Annuler</button><Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate({ id: item.id })}>{remove.isPending ? "Suppression…" : "Confirmer la suppression"}</Button></div></div>}
      </article>)}</div>}
      <p className="mt-6 text-center text-[11px] leading-5 text-[#829087]">« Test réussi » reflète uniquement un vrai HTTP 2xx enregistré par le serveur. La politique d’approbation affichée est informative et ne bloque pas l’exécution dans cette version.</p>
    </div>
  </section>;
}
