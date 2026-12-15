// Le Grand Défi : création de compte et mot de passe oublié par question secrète.
// Cette fonction utilise la clé de service (jamais visible dans le navigateur) : les réponses secrètes
// ne sont stockées que sous forme d'empreinte PBKDF2, dans une table fermée aux clients.
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const DOMAIN = "grand-defi.ludo2910.github.io";
const NQ = 10;                    // nombre de questions proposées côté appli
const MAX_SIGNUPS_PER_HOUR = 30;  // garde-fou global contre la création en masse
const MAX_TRIES = 5, LOCK_MIN = 15;
// Code d'invitation : lu dans la table fermée defi_invite (jamais dans le dépôt ni dans la page).
async function inviteCode(): Promise<string> {
  const { data } = await admin.from("defi_invite").select("code").limit(1).maybeSingle();
  return String(data?.code ?? Deno.env.get("INVITE_CODE") ?? "").replace(/\D/g, "");
}
let badInvites = 0, badSince = Date.now();
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const fail = (error: string, status = 400) => out({ ok: false, error }, status);

const cleanLogin = (v: unknown) => String(v ?? "").trim().toLowerCase();
const okLogin = (l: string) => /^[a-z0-9._-]{2,30}$/.test(l);
const normAnswer = (a: unknown) =>
  String(a ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[^a-z0-9]/g, "");
function weakPassword(p: string): string {
  if (p.length < 10) return "Le mot de passe doit faire au moins 10 caractères.";
  if (p.length > 128) return "Le mot de passe est trop long.";
  if (!/[a-zA-Z]/.test(p) || !/\d/.test(p)) return "Le mot de passe doit contenir des lettres et des chiffres.";
  if (/^(.)\1+$/.test(p) || /0123|1234|2345|3456|4567|5678|6789|azerty|qwerty|password|motdepasse|grand.?defi/i.test(p)) return "Ce mot de passe est trop facile à deviner.";
  return "";
}
const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b as ArrayBuffer)).map((x) => x.toString(16).padStart(2, "0")).join("");
async function hashAnswer(norm: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(norm), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 150000 }, key, 256);
  return hex(bits);
}
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const emailOf = (login: string) => (login.includes("@") ? login : `${login}@${DOMAIN}`);
const fakeQid = (login: string) => (Array.from(login).reduce((s, c) => s + c.charCodeAt(0), 0) % NQ) + 1;
const goodQid = (q: unknown) => Number.isInteger(q) && (q as number) >= 1 && (q as number) <= NQ;

async function storeAnswer(userId: string, login: string, qid: number, answer: string, upsert: boolean) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const row = { user_id: userId, login, qid, salt, hash: await hashAnswer(normAnswer(answer), salt), tries: 0, locked_until: null };
  return upsert ? await admin.from("defi_recovery").upsert(row, { onConflict: "user_id" }) : await admin.from("defi_recovery").insert(row);
}

async function signup(b: any) {
  if (Date.now() - badSince > 3600_000) { badInvites = 0; badSince = Date.now(); }
  if (badInvites >= 20) return fail("Trop d'essais. Réessaie plus tard.", 429);
  const given = String(b.invite ?? "").replace(/\D/g, "");
  const INVITE = await inviteCode();
  if (!INVITE || !same(given, INVITE)) {
    badInvites++;
    await new Promise((r) => setTimeout(r, 1000));
    return fail("Code d'invitation incorrect.", 403);
  }
  const login = cleanLogin(b.login);
  if (!okLogin(login)) return fail("L'identifiant doit faire 2 à 30 caractères : lettres, chiffres, point, tiret.");
  const pw = String(b.password ?? ""), weak = weakPassword(pw);
  if (weak) return fail(weak);
  if (!goodQid(b.qid)) return fail("Choisis une question secrète.");
  if (normAnswer(b.answer).length < 3) return fail("La réponse à la question secrète est trop courte.");
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await admin.from("defi_recovery").select("user_id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) >= MAX_SIGNUPS_PER_HOUR) return fail("Trop de créations de compte en ce moment. Réessaie dans une heure.", 429);
  const { data: taken } = await admin.from("defi_recovery").select("user_id").eq("login", login).maybeSingle();
  if (taken) return fail("Cet identifiant est déjà pris.", 409);
  const { data, error } = await admin.auth.admin.createUser({ email: emailOf(login), password: pw, email_confirm: true });
  if (error || !data?.user) {
    return /already|exists|registered/i.test(error?.message ?? "") ? fail("Cet identifiant est déjà pris.", 409) : fail("Le compte n'a pas pu être créé. Réessaie.", 500);
  }
  const { error: e2 } = await storeAnswer(data.user.id, login, b.qid, String(b.answer), false);
  if (e2) { await admin.auth.admin.deleteUser(data.user.id); return fail("Le compte n'a pas pu être créé. Réessaie.", 500); }
  return out({ ok: true });
}

async function question(b: any) {
  const login = cleanLogin(b.login);
  if (!login) return fail("Entre ton identifiant.");
  const { data } = await admin.from("defi_recovery").select("qid").eq("login", login).maybeSingle();
  // un identifiant inconnu reçoit une question plausible : on ne révèle pas qui a un compte
  return out({ ok: true, qid: data?.qid ?? fakeQid(login) });
}

async function reset(b: any) {
  const login = cleanLogin(b.login), pw = String(b.password ?? ""), weak = weakPassword(pw);
  if (weak) return fail(weak);
  const generic = () => fail("Réponse incorrecte ou identifiant inconnu.", 403);
  const { data: r } = await admin.from("defi_recovery").select("*").eq("login", login).maybeSingle();
  if (!r) { await hashAnswer(normAnswer(b.answer), "x"); return generic(); }
  if (r.locked_until && new Date(r.locked_until).getTime() > Date.now()) {
    const min = Math.ceil((new Date(r.locked_until).getTime() - Date.now()) / 60000);
    return fail(`Trop d'essais. Réessaie dans ${min} minute${min > 1 ? "s" : ""}.`, 429);
  }
  const ok = same(await hashAnswer(normAnswer(b.answer), r.salt), r.hash);
  if (!ok) {
    const tries = (r.tries ?? 0) + 1;
    await admin.from("defi_recovery").update(tries >= MAX_TRIES ? { tries: 0, locked_until: new Date(Date.now() + LOCK_MIN * 60000).toISOString() } : { tries }).eq("user_id", r.user_id);
    return generic();
  }
  const { error } = await admin.auth.admin.updateUserById(r.user_id, { password: pw });
  if (error) return fail("Le mot de passe n'a pas pu être changé. Réessaie.", 500);
  await admin.from("defi_recovery").update({ tries: 0, locked_until: null }).eq("user_id", r.user_id);
  return out({ ok: true });
}

// Un compte connecté (par exemple le tien, créé avant cette fonction) choisit ou change sa question secrète.
async function setq(b: any, req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user?.email) return fail("Connecte-toi d'abord.", 401);
  if (!goodQid(b.qid)) return fail("Choisis une question secrète.");
  if (normAnswer(b.answer).length < 3) return fail("La réponse à la question secrète est trop courte.");
  const email = data.user.email.toLowerCase(), login = email.endsWith("@" + DOMAIN) ? email.slice(0, -(DOMAIN.length + 1)) : email;
  const { data: other } = await admin.from("defi_recovery").select("user_id").eq("login", login).maybeSingle();
  if (other && other.user_id !== data.user.id) return fail("Impossible pour cet identifiant.", 409);
  const { error: e2 } = await storeAnswer(data.user.id, login, b.qid, String(b.answer), true);
  return e2 ? fail("Enregistrement impossible. Réessaie.", 500) : out({ ok: true });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return fail("Méthode non autorisée.", 405);
  let b: any;
  try { b = await req.json(); } catch { return fail("Requête invalide."); }
  try {
    switch (b?.action) {
      case "signup": return await signup(b);
      case "question": return await question(b);
      case "reset": return await reset(b);
      case "setq": return await setq(b, req);
      default: return fail("Action inconnue.");
    }
  } catch (_e) {
    return fail("Erreur du serveur. Réessaie.", 500);
  }
});
