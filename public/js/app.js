// Parla v0.1 — single-page app. No build step, no framework.
import { LEVELS, LEVEL_INFO, WORDS, CONFUSABLES, USUK_RULES, FUTURE_CHAPTERS } from "./content.js";
import { icon, flag, landmark } from "./icons.js";
import { RULES } from "./rules.js";

export const APP_NAME = "Parla";
const VERSION = "0.2.4";
const STORE_KEY = "lm.state.v1";
const AUTH_KEY = "lm.auth.v1";
const BOX_DAYS = [0, 1, 2, 4, 7, 15, 30]; // Leitner review intervals
const MASTERED_BOX = 4;
const NEW_PER_DAY = { 5: 4, 10: 8, 15: 12, 20: 16 };

const $app = document.getElementById("app");
let S = null;           // learner state
let AUTH = null;        // { id, secret, syncCode }
let view = { name: "home" };
let run = null;         // active exercise session

// ---------------- utilities ----------------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad2 = (n) => String(n).padStart(2, "0");
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; // local calendar day
const parseDay = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); }; // local midnight
const today = () => ymd();
const dayDiff = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const fmtDate = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const norm = (s) => String(s).trim().replace(/\s+/g, " ").toLowerCase();
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  del(k) { try { localStorage.removeItem(k); } catch { } },
};

function freshState(name) {
  return {
    v: 1, name, createdAt: Date.now(), updatedAt: Date.now(),
    placement: null, startLevel: null, target: null, minutes: 10,
    passed: {}, words: {}, xp: 0,
    streak: { count: 0, best: 0, last: null }, daily: { date: today(), xp: 0 },
    history: {}, sessions: 0, voice: "en-US",
  };
}

// ---------------- word catalog ----------------
const CATALOG = {};
for (const lvl of LEVELS) for (const e of WORDS[lvl]) CATALOG["w:" + e.word] = { key: "w:" + e.word, kind: "word", level: lvl, ...e, ctx: e.ex };
CONFUSABLES.forEach((c, i) => { CATALOG["c:" + i] = { key: "c:" + i, kind: "confuse", word: c.a, level: "mix", ...c }; });
for (const r of USUK_RULES) for (const [us, uk] of r.pairs) CATALOG["u:" + us] = { key: "u:" + us, kind: "usuk", word: us, us, uk, rule: r.id, level: "usuk" };

for (const r of RULES) for (const [prompt, answer] of r.items) CATALOG[`r:${r.id}:${answer}`] = { key: `r:${r.id}:${answer}`, kind: "rule", word: answer, prompt, rule: r.id, level: "rule" };
const ruleKeys = (id) => Object.keys(CATALOG).filter((k) => k.startsWith(`r:${id}:`));
const typeFor = (e) => (e.kind === "usuk" ? "usuk-type" : e.kind === "confuse" ? "confuse" : e.kind === "rule" ? "rule" : "dictate");
const levelKeys = (lvl) => WORDS[lvl].map((e) => "w:" + e.word);
const stat = (k) => S.words[k] || { s: 0, c: 0, w: 0, b: 0, d: null };
const isMastered = (k) => stat(k).b >= MASTERED_BOX;
const isDue = (k) => { const st = S.words[k]; return st && st.d && st.d <= today() && st.b < 6; };

function workingLevel() {
  for (const l of LEVELS) if (!S.passed[l]) return l;
  return "C2";
}
function placedLevel() {
  let p = null;
  for (const l of LEVELS) if (S.passed[l]) p = l;
  return p;
}

// ---------------- persistence & sync ----------------
let pushTimer = null;
function save() {
  S.updatedAt = Math.max(Date.now(), (S.updatedAt || 0) + 1); // always moves forward, even if the clock is behind
  store.set(STORE_KEY, S);
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushCloud, 1500);
}
async function api(path, opts = {}) {
  const headers = { "content-type": "application/json" };
  if (AUTH) headers.authorization = `Bearer ${AUTH.id}.${AUTH.secret}`;
  const res = await fetch(path, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}
async function pushCloud() {
  if (!AUTH || !navigator.onLine || !S) return false;
  try {
    const r = await api("/api/progress", { method: "PUT", body: JSON.stringify({ state: S, updatedAt: S.updatedAt, name: S.name }) });
    if (r.status === 409) { await pullCloud(true); return false; }
    return r.ok;
  } catch { return false; /* offline: next save retries */ }
}
// Combine two copies of progress so nothing learned on either device is lost.
// Answers and XP keep the larger value; badges and passed levels are kept if either copy has them;
// settings (name, goal, minutes, voice) come from the copy changed last.
function mergeState(local, remote) {
  if (!local) return remote;
  if (!remote) return local;
  const newer = (remote.updatedAt || 0) > (local.updatedAt || 0) ? remote : local;
  const older = newer === remote ? local : remote;
  const m = { ...older, ...newer };
  const max = (k) => Math.max(local[k] || 0, remote[k] || 0);
  m.words = { ...(older.words || {}) };
  for (const [k, st] of Object.entries(newer.words || {})) {
    const o = m.words[k];
    if (!o) { m.words[k] = st; continue; }
    const base = (st.l || 0) >= (o.l || 0) ? st : o; // latest attempt sets the review box and date
    m.words[k] = { ...base, s: Math.max(st.s || 0, o.s || 0), c: Math.max(st.c || 0, o.c || 0), w: Math.max(st.w || 0, o.w || 0) };
  }
  m.history = { ...(older.history || {}) };
  for (const [d, h] of Object.entries(newer.history || {})) {
    const o = m.history[d] || {};
    m.history[d] = { xp: Math.max(h.xp || 0, o.xp || 0), c: Math.max(h.c || 0, o.c || 0), t: Math.max(h.t || 0, o.t || 0) };
  }
  for (const k of ["passed", "cpPassed", "flags"]) m[k] = { ...(older[k] || {}), ...(newer[k] || {}) };
  for (const k of ["passed", "cpPassed"]) for (const [l, v] of Object.entries(older[k] || {})) if (v) m[k][l] = true;
  m.badges = { ...(newer.badges || {}) };
  for (const [b, d] of Object.entries(older.badges || {})) if (!m.badges[b] || d < m.badges[b]) m.badges[b] = d;
  for (const k of ["xp", "sessions", "checkpoints", "weeksWon"]) m[k] = max(k);
  m.placement = newer.placement || older.placement;
  const ls = local.streak || {}, rs = remote.streak || {};
  const st = (rs.last || "") > (ls.last || "") ? rs : ls;
  m.streak = { ...st, best: Math.max(ls.best || 0, rs.best || 0) };
  if (local.daily?.date === remote.daily?.date) m.daily = { date: local.daily.date, xp: Math.max(local.daily.xp || 0, remote.daily.xp || 0) };
  m.updatedAt = max("updatedAt");
  return m;
}
async function pullCloud(force = false) {
  if (!AUTH) return;
  try {
    const r = await api("/api/progress");
    if (r.ok && r.data.state && (force || r.data.updatedAt !== (S?.updatedAt || 0))) {
      const remote = { ...r.data.state, updatedAt: Math.max(r.data.state.updatedAt || 0, r.data.updatedAt || 0) };
      const merged = mergeState(S, remote);
      const changed = JSON.stringify(merged) !== JSON.stringify(remote);
      S = merged;
      if (changed) { S.updatedAt = Math.max(S.updatedAt || 0, r.data.updatedAt || 0); save(); } // send the combined copy back
      else store.set(STORE_KEY, S);
      if (!run) render();
    } else if (r.status === 401) {
      toast("This device was signed out. Sign in again with your sync code.");
    }
  } catch { }
}
let creating = null;
async function ensureAccount() {
  if (AUTH || !navigator.onLine) return;
  if (creating) return creating; // one sign-up at a time, so no duplicate accounts
  creating = createAccount().finally(() => { creating = null; });
  return creating;
}
async function createAccount() {
  try {
    const r = await api("/api/users", { method: "POST", body: JSON.stringify({ name: S.name }) });
    if (r.ok) { AUTH = { id: r.data.id, secret: r.data.secret, syncCode: r.data.syncCode }; store.set(AUTH_KEY, AUTH); pushCloud(); }
  } catch { }
}

// ---------------- speech ----------------
let voices = [];
function loadVoices() { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; }
if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function voiceFor(lang) {
  const prefs = lang === "en-GB" ? ["Daniel", "Google UK English", "Serena", "Kate"] : ["Samantha", "Google US English", "Ava", "Allison", "Alex"];
  const pool = voices.filter((v) => v.lang?.replace("_", "-").startsWith(lang));
  return prefs.map((p) => pool.find((v) => v.name.includes(p))).find(Boolean) || pool[0] || null;
}
function deviceSay(text, lang, rate) {
  if (!window.speechSynthesis) { toast("Your browser can't read words aloud. Try Safari or Chrome."); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = rate; const v = voiceFor(lang); if (v) u.voice = v;
  speechSynthesis.speak(u);
}
const ttsUrl = (text, lang) => `/api/tts?v=${lang === "en-GB" ? "uk" : "us"}&t=${encodeURIComponent(text)}`;
// Natural voice (v0.2.3): clips come from Cloudflare Workers AI and stay on the device after the first play.
// If a clip can't be fetched (offline, daily limit, not set up), the device voice reads it instead.
const player = typeof Audio === "function" ? new Audio() : null;
const clips = new Map(); // "us|text" -> Promise<object URL or null>
let playToken = 0, naturalDown = 0;
function clip(text, lang) {
  const v = lang === "en-GB" ? "uk" : "us", key = v + "|" + text;
  if (!clips.has(key)) {
    clips.set(key, (async () => {
      // Saved on this device (offline mode or played before)? Play it from there, even with no internet.
      try { const hit = await window.caches?.match(ttsUrl(text, lang)); if (hit) return URL.createObjectURL(await hit.blob()); } catch { }
      if (!navigator.onLine) return null;
      if (Date.now() < naturalDown) return null; // limit reached recently: don't keep asking
      try {
        const r = await fetch(ttsUrl(text, lang));
        if (!r.ok) { if (r.status === 503) naturalDown = Date.now() + 10 * 60 * 1000; clips.delete(key); return null; }
        return URL.createObjectURL(await r.blob());
      } catch { clips.delete(key); return null; }
    })());
  }
  return clips.get(key);
}
function playUrl(url, rate, token) {
  return new Promise((resolve) => {
    if (token !== playToken) return resolve(false);
    player.src = url; player.playbackRate = rate; player.preservesPitch = true;
    player.onended = () => resolve(true); player.onerror = () => resolve(false);
    player.play().catch(() => resolve(false));
  });
}
// parts: [{ text, rate }] spoken in order. rate 1 = normal; device voice uses its own pace.
async function speak(parts, lang = S?.voice || "en-US") {
  const token = ++playToken;
  window.speechSynthesis?.cancel(); player?.pause();
  const natural = player && S?.naturalVoice !== false;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const url = natural ? await clip(p.text, lang) : null;
    if (token !== playToken) return;
    if (!url || !(await playUrl(url, p.rate, token))) {
      if (token !== playToken) return;
      for (const q of parts.slice(i)) deviceSay(q.text, lang, q.rate * 0.9);
      return;
    }
  }
}
function say(text, { lang = S?.voice || "en-US", rate = 0.9 } = {}) { speak([{ text, rate: rate / 0.9 }], lang); }
function sayItem(it, mode = "full") {
  const lang = it.lang || S?.voice || "en-US", w = it.entry.word, ctx = it.entry.ctx;
  const sentence = ctx ? ctx.replace("___", w) : null;
  if (mode === "slow") return speak([{ text: w, rate: 0.65 }], lang);
  if (mode === "sentence" && sentence) return speak([{ text: sentence, rate: 1 }], lang);
  if (mode === "full" && sentence) return speak([{ text: w, rate: 1 }, { text: sentence, rate: 1 }, { text: w, rate: 1 }], lang);
  speak([{ text: w, rate: 1 }], lang);
}
// Phones only allow sound after a tap: unlock the player on the first touch.
document.addEventListener("pointerdown", () => { if (player && !player.src) { player.src = "/silence.mp3"; player.play().catch(() => {}); } }, { once: true });

// ---------------- offline mode (v0.2.4) ----------------
// A setting for this device only (not synced). When on, Parla saves the natural-voice clip of every word
// in the learner's current level, so practice sounds the same with no internet. Lessons and words are
// always saved by the service worker. Anything not saved (sentences, other chapters) uses the device voice.
const OFFLINE_KEY = "lm.offline.v1";
const VOICE_CACHE = "parla-voice"; // same cache name as in sw.js
let OFF = store.get(OFFLINE_KEY) || { on: false };
let offlineJob = null;
const offlineState = { level: null, voice: null, total: 0, saved: 0, stop: null }; // stop: null | "limit" | "offline" | "error"
function offlineText() {
  if (!OFF.on) return "Save the voice for your level on this device, so you can practice with no internet.";
  if (S?.naturalVoice === false) return "Ready. With no internet, your device voice reads the words.";
  const o = offlineState, lvl = o.level || workingLevel();
  if (!o.total) return `Getting ${lvl} ready…`;
  if (o.saved >= o.total) return `Ready. Voice for all ${o.total} ${lvl} words is saved on this device.`;
  const part = `${o.saved} of ${o.total} ${lvl} words saved.`;
  if (o.stop === "limit") return `${part} The rest saves tomorrow (daily voice limit). Until then, your device voice reads them.`;
  if (o.stop === "offline") return `${part} The rest saves when you're back online.`;
  if (o.stop === "error") return `${part} Couldn't save the rest. It tries again next time you open ${APP_NAME}.`;
  return `Saving voice… ${part}`;
}
function showOffline() { const el = document.getElementById("offline-status"); if (el) el.textContent = offlineText(); }
function saveOffline() {
  if (!OFF.on || !S || offlineJob) return offlineJob;
  offlineJob = (async () => {
    try { await navigator.storage?.persist?.(); } catch { } // ask the browser not to clear saved clips
    const level = workingLevel(), lang = S.voice || "en-US", words = WORDS[level].map((e) => e.word);
    Object.assign(offlineState, { level, voice: lang, total: words.length, saved: 0, stop: null });
    if (S.naturalVoice === false || !window.caches) { offlineState.saved = words.length; return showOffline(); }
    let cache;
    try { cache = await caches.open(VOICE_CACHE); } catch { offlineState.stop = "error"; return showOffline(); }
    const missing = [];
    for (const w of words) (await cache.match(ttsUrl(w, lang))) ? offlineState.saved++ : missing.push(w);
    showOffline();
    let next = 0;
    const keepGoing = () => OFF.on && S && S.voice === lang && !offlineState.stop && next < missing.length;
    const worker = async () => {
      while (keepGoing()) {
        if (!navigator.onLine) { offlineState.stop = "offline"; break; }
        const url = ttsUrl(missing[next++], lang);
        try {
          const r = await fetch(url);
          if (r.status === 503) { offlineState.stop = "limit"; break; }
          if (r.ok) { if (!(await cache.match(url))) await cache.put(url, r); offlineState.saved++; showOffline(); }
        } catch { offlineState.stop = navigator.onLine ? "error" : "offline"; }
      }
    };
    await Promise.all([worker(), worker(), worker()]); // three at a time: quick, but gentle on the server
    showOffline();
  })().finally(() => {
    offlineJob = null;
    // Voice or level changed while saving: get the new one ready too.
    if (OFF.on && S && !offlineState.stop && (S.voice !== offlineState.voice || workingLevel() !== offlineState.level)) saveOffline();
  });
  return offlineJob;
}

// ---------------- letter diff ----------------
function diffTiles(typed, target) {
  const a = [...typed.trim()], b = [...target];
  const A = a.map((c) => c.toLowerCase()), B = b.map((c) => c.toLowerCase());
  const m = a.length, n = b.length;
  const D = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
  const out = []; let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1)) {
      out.unshift(A[i - 1] === B[j - 1] ? { c: b[j - 1], t: "ok" } : { c: b[j - 1], u: a[i - 1], t: "bad" }); i--; j--;
    } else if (j > 0 && D[i][j] === D[i][j - 1] + 1) { out.unshift({ c: b[j - 1], t: "missing" }); j--; }
    else { out.unshift({ c: a[i - 1], t: "extra" }); i--; }
  }
  return out;
}
const tilesHTML = (cells, cls = "") => `<div class="tiles reveal ${cls}" aria-hidden="true">${cells.map((x, i) => `<span class="tile ${x.t || ""}" style="animation-delay:${i * 28}ms">${x.c === " " ? "&nbsp;" : esc(x.c)}</span>`).join("")}</div>`;
const wordTiles = (w, t = "ok", cls = "") => tilesHTML([...w].map((c) => ({ c, t })), cls);
// Tiles sized to fit one row on any phone. A wrong letter shows the right one, with what you typed crossed out in the corner.
const fitTiles = (cells, cls = "") => `<div class="tiles fit reveal ${cls}" style="--n:${Math.max(cells.length, 6)}" aria-hidden="true">${cells.map((x, i) =>
  `<span class="tile ${x.t || ""}" style="animation-delay:${i * 28}ms">${x.c === " " ? "&nbsp;" : esc(x.c)}${x.t === "bad" && x.u ? `<span class="was">${esc(x.u)}</span>` : ""}</span>`).join("")}</div>`;
function markedAnswer(value, target) {
  const cells = diffTiles(value, target);
  const has = (t) => cells.some((x) => x.t === t);
  const legend = [has("bad") && `<span><i class="k-bad"></i>wrong letter</span>`, has("missing") && `<span><i class="k-miss"></i>missing</span>`, has("extra") && `<span><i class="k-extra"></i>remove</span>`].filter(Boolean).join("");
  return `<div class="mark" role="img" aria-label="You typed ${esc(value.trim())}. Correct spelling: ${esc(target)}">
    <p class="mark-label" style="margin-top:0">Your answer, fixed in place</p>${fitTiles(cells)}
    <div class="legend">${legend}</div>
    <p class="mark-label">Correct</p>${fitTiles([...target].map((c) => ({ c, t: "ok" })))}</div>`;
}

// ---------------- exercise generation ----------------
function distractors(entry) {
  const set = new Set(entry.miss.filter((m) => norm(m) !== norm(entry.word)));
  const w = entry.word;
  const muts = [
    () => w.replace(/(.)\1/, "$1"),
    () => w.replace(/([bcdfglmnprst])(?!\1)/, "$1$1"),
    () => w.replace(/ie/, "ei"), () => w.replace(/ei/, "ie"),
    () => w.replace(/ance/, "ence"), () => w.replace(/ence/, "ance"),
    () => w.replace(/able$/, "ible"), () => w.replace(/ible$/, "able"),
    () => { if (w.length < 4) return null; const i = 1 + Math.floor(Math.random() * (w.length - 2)); return w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2); },
  ];
  for (const f of shuffle(muts)) { if (set.size >= 3) break; const v = f(); if (v && norm(v) !== norm(w) && !CATALOG["w:" + v]) set.add(v); }
  return [...set].slice(0, 2);
}
function gapPattern(entry) {
  const w = entry.word, miss = entry.miss[0] || "";
  const hide = new Set();
  // Hide the letters people get wrong (where the common mistake differs), plus a few more.
  const d = miss ? diffTiles(miss, w) : [];
  let idx = 0; for (const cell of d) { if (cell.t === "extra") continue; if (cell.t !== "ok") hide.add(idx); idx++; }
  const want = Math.max(2, Math.round(w.length * 0.35));
  for (const i of shuffle([...[...w].keys()])) { if (hide.size >= want) break; if (/[a-z]/i.test(w[i])) hide.add(i); }
  return [...w].map((c, i) => (hide.has(i) ? "_" : c)).join("");
}
function makeItem(entry, type) {
  const it = { entry, type };
  if (type === "choose") it.options = shuffle([entry.word, ...distractors(entry)]);
  if (type === "fill") it.pattern = gapPattern(entry);
  if (type === "confuse") it.options = shuffle(entry.o);
  if (type === "usuk-pick") { it.ask = Math.random() < 0.6 ? "us" : "uk"; it.options = shuffle([entry.us, entry.uk]); }
  if (type === "usuk-type") { it.ask = Math.random() < 0.5 ? "uk" : "us"; it.lang = it.ask === "uk" ? "en-GB" : "en-US"; }
  return it;
}
const WORD_TYPES = ["dictate", "choose", "fill", "cover", "dictate"];
function wordItems(keys, types = WORD_TYPES) { return keys.map((k, i) => makeItem(CATALOG[k], types[i % types.length])); }
function confuseItems(n) { return pick(CONFUSABLES.map((_, i) => "c:" + i), n).map((k) => makeItem(CATALOG[k], "confuse")); }
function usukItems(keys) { return keys.map((k, i) => makeItem(CATALOG[k], i % 2 ? "usuk-type" : "usuk-pick")); }

function newWordKeys(n) {
  const out = [];
  for (const l of LEVELS.slice(LEVELS.indexOf(workingLevel()))) {
    for (const k of levelKeys(l)) { if (!S.words[k]) out.push(k); if (out.length >= n) return out; }
  }
  return out;
}

function buildMission() {
  const newN = Math.min(6, NEW_PER_DAY[S.minutes] || 8);
  const due = shuffle(Object.keys(S.words).filter((k) => isDue(k) && CATALOG[k]));
  const dueWords = due.filter((k) => CATALOG[k].kind === "word").slice(0, 6);
  const dueOther = due.filter((k) => CATALOG[k].kind !== "word").slice(0, 2);
  const fresh = newWordKeys(newN);
  let items = [...wordItems(shuffle([...dueWords, ...fresh]))];
  for (const k of dueOther) items.push(makeItem(CATALOG[k], typeFor(CATALOG[k])));
  const ruleNew = Object.keys(CATALOG).filter((k) => k.startsWith("r:") && !S.words[k]);
  if (ruleNew.length) items.push(makeItem(CATALOG[pick(ruleNew, 1)[0]], "rule"));
  items.push(...confuseItems(dueOther.length ? 1 : 2));
  const usukNew = Object.keys(CATALOG).filter((k) => k.startsWith("u:") && !S.words[k]);
  items.push(...usukItems(pick(usukNew.length ? usukNew : Object.keys(CATALOG).filter((k) => k.startsWith("u:")), 2)));
  items = items.slice(0, 14);
  return { kind: "mission", title: "Today's mission", items: shuffle(items) };
}

// ---------------- scoring ----------------
function record(key, correct) {
  const st = { ...stat(key) };
  st.s++; correct ? st.c++ : st.w++;
  st.b = correct ? Math.min(6, st.b + 1) : 1;
  st.d = ymd(addDays(BOX_DAYS[st.b]));
  st.l = Date.now();
  S.words[key] = st;
}
function addXP(n) {
  if (S.daily.date !== today()) S.daily = { date: today(), xp: 0 };
  S.daily.xp += n; S.xp += n;
  const h = S.history[today()] || { xp: 0, c: 0, t: 0 };
  h.xp += n; S.history[today()] = h;
}
function markDay(correct, total) {
  const h = S.history[today()] || { xp: 0, c: 0, t: 0 };
  h.c += correct; h.t += total; S.history[today()] = h;
  const t = today();
  if (S.streak.last !== t) {
    const gap = S.streak.last ? dayDiff(S.streak.last, t) : 99;
    if (gap === 1) S.streak.count++;
    else if (gap === 2 && (S.freezes || 0) > 0) { S.freezes--; S.streak.count++; S.flags = { ...(S.flags || {}), freezeUsed: t }; }
    else S.streak.count = 1;
    S.streak.last = t; S.streak.best = Math.max(S.streak.best, S.streak.count);
  }
}
const dailyGoal = () => (S.minutes || 10) * 10;
function streakNow() {
  if (!S.streak.last) return 0;
  const d = dayDiff(S.streak.last, today());
  return d <= 1 || (d === 2 && (S.freezes || 0) > 0) ? S.streak.count : 0;
}

// ----- weeks, freezes, badges -----
function weekStart(date = new Date()) { const d = new Date(date); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return ymd(d); }
function weekDays() { const start = parseDay(weekStart()); return [...Array(7)].map((_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return ymd(d); }); }
const goalMet = (d) => (S.history[d]?.xp || 0) >= dailyGoal();
const weekProgress = () => weekDays().filter(goalMet).length;
const weeklyTarget = () => S.weeklyTarget || 5;
function refreshWeek() {
  const w = weekStart();
  if (S.freezeWeek !== w) { S.freezes = 1; S.freezeWeek = w; }
}

const BADGES = [
  { id: "placed", title: "First step", about: "Finish the placement test", test: () => !!S.placement },
  { id: "mission", title: "On a mission", about: "Complete your first session", test: () => S.sessions >= 1 },
  { id: "streak3", title: "Three in a row", about: "Reach a 3-day streak", test: () => S.streak.best >= 3 },
  { id: "streak7", title: "One full week", about: "Reach a 7-day streak", test: () => S.streak.best >= 7 },
  { id: "streak30", title: "Habit formed", about: "Reach a 30-day streak", test: () => S.streak.best >= 30 },
  { id: "words25", title: "25 words", about: "Master 25 words", test: () => masteredCount() >= 25 },
  { id: "words100", title: "100 words", about: "Master 100 words", test: () => masteredCount() >= 100 },
  { id: "words500", title: "500 words", about: "Master 500 words", test: () => masteredCount() >= 500 },
  { id: "perfect", title: "Flawless", about: "Score 100% in a session of 8 or more", test: () => !!S.flags?.perfect },
  { id: "checkpoint", title: "Gatekeeper", about: "Pass a level checkpoint", test: () => (S.checkpoints || 0) >= 1 },
  { id: "b2", title: "Upper intermediate", about: "Pass the B2 checkpoint", test: () => !!S.cpPassed?.B2 },
  { id: "c1", title: "Advanced speller", about: "Pass the C1 checkpoint", test: () => !!S.cpPassed?.C1 },
  { id: "bridge", title: "Both sides", about: "Master 20 US and UK pairs", test: () => Object.keys(S.words).filter((k) => k.startsWith("u:") && isMastered(k)).length >= 20 },
  { id: "mixups", title: "No more mix-ups", about: "Master 15 classic mix-ups", test: () => Object.keys(S.words).filter((k) => k.startsWith("c:") && isMastered(k)).length >= 15 },
  { id: "rules", title: "Rule maker", about: "Master every item in 3 spelling rules", test: () => RULES.filter((r) => ruleKeys(r.id).every(isMastered)).length >= 3 },
  { id: "weekly", title: "Week won", about: "Hit your weekly goal", test: () => (S.weeksWon || 0) >= 1 },
];
function masteredCount() { return Object.keys(S.words).filter((k) => CATALOG[k] && isMastered(k)).length; }
function checkBadges() {
  S.badges = S.badges || {};
  const fresh = BADGES.filter((b) => !S.badges[b.id] && b.test());
  for (const b of fresh) S.badges[b.id] = today();
  return fresh;
}
function checkWeek() {
  const w = weekStart();
  if (weekProgress() >= weeklyTarget() && S.weekWon !== w) { S.weekWon = w; S.weeksWon = (S.weeksWon || 0) + 1; addXP(100); return true; }
  return false;
}
function weekDots(onDark = false) {
  const labels = ["M", "T", "W", "T", "F", "S", "S"], t = today();
  return `<div class="week" aria-label="${weekProgress()} of ${weeklyTarget()} goal days this week">${weekDays().map((d, i) =>
    `<span class="day ${goalMet(d) ? "met" : ""} ${d === t ? "today" : ""} ${onDark ? "on-dark" : ""}" title="${d}">${labels[i]}</span>`).join("")}</div>`;
}

// ---------------- plan ----------------
function buildPlan() {
  const from = LEVELS.indexOf(workingLevel());
  const to = LEVELS.indexOf(S.target || "C1");
  const perDay = NEW_PER_DAY[S.minutes] || 8;
  const rows = []; let day = 0;
  for (let i = from; i <= to && i >= 0; i++) {
    const l = LEVELS[i];
    const remaining = levelKeys(l).filter((k) => !isMastered(k)).length;
    const days = Math.ceil(remaining / perDay) + 3; // + review and checkpoint days
    day += days;
    rows.push({ level: l, days, by: addDays(day) });
  }
  return { rows, totalDays: day };
}

// ---------------- rendering helpers ----------------
function toast(msg) {
  document.querySelector(".toast")?.remove();
  const t = document.createElement("div"); t.className = "toast"; t.role = "status"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3200);
}
function go(name, extra = {}) { view = { name, ...extra }; run = null; render(); window.scrollTo(0, 0); }

const brand = (cls = "") => `<div class="brand ${cls}"><img class="brand-mark" src="/icon.svg" alt="">${APP_NAME}</div>`;
function topBar() {
  const lvl = placedLevel() || "—";
  return `<header class="top"><div class="top-inner">
    <div class="brand"><img class="brand-mark" src="/icon.svg" alt="">${APP_NAME}</div>
    <span class="stat-chip chip-streak" title="Day streak">${icon("flame")}${streakNow()}<span class="sr-only"> day streak</span></span>
    <span class="stat-chip chip-level" title="Your level">${esc(lvl)}<span class="sr-only"> level</span></span>
    <button class="avatar" data-go="account" aria-label="Account" ${view.name === "account" ? 'aria-current="page"' : ""}>${esc((S?.name || "?").trim().charAt(0).toUpperCase())}</button>
  </div></header>`;
}
function tabBar() {
  const tabs = [["home", "Journey", "path"], ["practice", "Practice", "bolt"], ["words", "Words", "book"], ["progress", "Progress", "chart"]];
  return `<nav class="tabs" aria-label="Main"><div class="tabs-inner">${tabs.map(([v, label, ic]) =>
    `<button class="tab" data-go="${v}" ${view.name === v ? 'aria-current="page"' : ""}>${icon(ic)}<span>${label}</span></button>`).join("")}</div></nav>`;
}
function page(inner, { tabs = true } = {}) {
  $app.innerHTML = `<div class="shell ${tabs ? "has-tabs" : ""}">${tabs ? topBar() : ""}<main class="${tabs ? "" : "bare"}">${inner}</main>${tabs ? tabBar() : ""}</div>`;
}

// ---------------- screens ----------------
function render() {
  if (!S) return renderWelcome();
  if (run) return renderExercise();
  if (!S.placement && view.name !== "placement-intro") return renderPlacementIntro();
  const screens = { home: renderHome, practice: renderPractice, words: renderWords, progress: renderProgress, plan: renderPlanSetup, "placement-intro": renderPlacementIntro, usuk: renderUsukRule, lesson: renderLesson, summary: renderSummary, account: renderAccount };
  (screens[view.name] || renderHome)();
}

function renderWelcome(restore = false) {
  const hero = APP_NAME.split("");
  $app.innerHTML = `<div class="welcome stack-lg">
    <div class="tiles hero" aria-hidden="true">${hero.map((c, i) => c === " " ? `<span class="gap"></span>` : `<span class="tile ${i === 0 ? "lit" : ""}" style="animation-delay:${i * 70}ms">${c}</span>`).join("")}</div>
    <div class="stack">
      <h1>Stop the typos. Spell English with confidence.</h1>
      <p class="lede">A 5-minute test finds your CEFR level (A1 to C2). Then you get a daily plan, in American spelling with British variants.</p>
    </div>
    ${restore ? `
    <form class="stack" id="restore-form">
      <div class="field"><label for="code">Your sync code</label>
        <input class="input" id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-2345" maxlength="9" required></div>
      <p class="error" id="err" role="alert"></p>
      <button class="btn block" type="submit">Sign in</button>
      <button class="btn quiet block" type="button" data-act="new">I'm new here</button>
    </form>` : `
    <form class="stack" id="name-form">
      <div class="field"><label for="name">What should we call you?</label>
        <input class="input" id="name" autocomplete="given-name" maxlength="40" placeholder="Your first name" required></div>
      <button class="btn block" type="submit">Continue</button>
      <button class="btn quiet block" type="button" data-act="restore">I already use Parla (sign in with a code)</button>
    </form>`}
  </div>`;
  const f = document.getElementById(restore ? "restore-form" : "name-form");
  f.querySelector("input").focus();
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!restore) {
      const name = document.getElementById("name").value.trim().slice(0, 40);
      if (!name) return;
      S = freshState(name); save(); ensureAccount(); go("placement-intro");
    } else {
      const code = document.getElementById("code").value;
      const err = document.getElementById("err");
      err.textContent = "";
      try {
        const r = await api("/api/restore", { method: "POST", body: JSON.stringify({ code }) });
        if (!r.ok) { err.textContent = r.data.error || "That code didn't work."; return; }
        AUTH = { id: r.data.id, secret: r.data.secret, syncCode: r.data.syncCode }; store.set(AUTH_KEY, AUTH);
        S = r.data.state || freshState(r.data.name); store.set(STORE_KEY, S);
        toast(`Welcome back, ${S.name}.`); go("home");
      } catch { err.textContent = "You're offline. Connect to the internet to restore."; }
    }
  });
  $app.querySelector("[data-act]")?.addEventListener("click", (e) => renderWelcome(e.currentTarget.dataset.act === "restore"));
}

function renderPlacementIntro() {
  view = { name: "placement-intro" };
  page(`${brand("brand-bare")}<div class="stack-lg" style="max-width:560px;margin:0 auto">
    <div class="stack">
      <h1>Hi ${esc(S.name)}. Let's find your level.</h1>
      <p class="lede">Hear words and type them, then pick correct spellings. About 5 minutes.</p>
    </div>
    <ul class="list">
      <li><div class="row">${icon("headphones")}<div class="grow"><div class="title">Turn your sound on</div><div class="sub">Headphones help. Test the voice first.</div></div><button class="btn ghost small" data-act="test">Test voice</button></div></li>
      <li><div class="row">${icon("keyboard")}<div class="grow"><div class="title">No autocorrect here</div><div class="sub">Type what you believe is right. Mistakes are useful.</div></div></div></li>
      <li><div class="row">${icon("target")}<div class="grow"><div class="title">Scored on the CEFR scale</div><div class="sub">A1 to C2, the scale used by IELTS and TOEFL</div></div></div></li>
    </ul>
    <button class="btn block" data-act="start">Start placement test</button>
  </div>`, { tabs: false });
  $app.querySelector('[data-act="test"]').onclick = () => say("Hello. This is how words will sound.");
  $app.querySelector('[data-act="start"]').onclick = startPlacement;
}

// ----- placement (adaptive) -----
function startPlacement() {
  const p = { idx: 2, results: {}, correct: 0, total: 0 };
  run = { kind: "placement", title: "Placement test", p, items: placementStage(2), i: 0, score: 0, answered: false, log: [], missed: [], xp: 0 };
  render();
}
function placementStage(idx) {
  const keys = pick(levelKeys(LEVELS[idx]), 4);
  return keys.map((k, i) => makeItem(CATALOG[k], i % 2 ? "choose" : "dictate"));
}
function placementAdvance() {
  const p = run.p, lvl = LEVELS[p.idx];
  const stageCorrect = run.log.slice(-4).filter(Boolean).length;
  const passed = stageCorrect >= 3;
  p.results[lvl] = passed;
  let next = null;
  if (passed && p.idx < 5 && p.results[LEVELS[p.idx + 1]] === undefined) next = p.idx + 1;
  else if (!passed && p.idx > 0 && p.results[LEVELS[p.idx - 1]] === undefined) next = p.idx - 1;
  if (next !== null) { p.idx = next; run.items.push(...placementStage(next)); return false; }
  // Finished: placed level = highest level passed with every lower tested level passed.
  let placed = -1;
  LEVELS.forEach((l, i) => { if (p.results[l]) placed = Math.max(placed, i); });
  if (placed >= 0) for (let i = 0; i <= placed; i++) S.passed[LEVELS[i]] = true;
  S.placement = { level: placed >= 0 ? LEVELS[placed] : "Pre-A1", date: today(), correct: run.log.filter(Boolean).length, total: run.log.length };
  S.startLevel = S.placement.level;
  S.target = LEVELS[Math.min(5, Math.max(placed + 2, 3))];
  save();
  run = null; go("plan", { fromPlacement: true });
  return true;
}

// ----- exercise player -----
function startRun(session) { run = { ...session, i: 0, score: 0, answered: false, log: [], xp: 0, missed: [] }; render(); window.scrollTo(0, 0); }

const KIND_LABEL = {
  dictate: "Listen and type", choose: "Pick the correct spelling", fill: "Fill the gaps", cover: "Look, cover, write",
  confuse: "Choose the right word", rule: "Apply the rule", "usuk-pick": "US or UK?", "usuk-type": "Switch the spelling",
};

function renderExercise() {
  const it = run.items[run.i];
  if (!it) return finishRun();
  const pct = Math.round((run.i / run.items.length) * 100);
  const e = it.entry;
  let body = "";
  switch (it.type) {
    case "dictate":
      body = `<p class="ex-prompt">Type the word you hear.</p>
        ${e.def ? `<p class="muted" style="margin-top:6px">Meaning: ${esc(e.def)}</p>` : ""}
        <div class="speak"><button class="speak-main" data-act="say" aria-label="Play word">${icon("speaker")}</button>
        <div style="display:grid;gap:8px;align-content:center"><button class="btn ghost small" data-act="slow">Slower</button>${e.ctx ? `<button class="btn ghost small" data-act="sentence">In a sentence</button>` : ""}</div></div>${answerBox()}`; break;
    case "fill":
      body = `<p class="ex-prompt">Complete the word.</p>
        <div style="margin:22px 0">${tilesHTML([...it.pattern].map((c) => ({ c: c === "_" ? " " : c, t: c === "_" ? "missing" : "hint" })))}</div>
        <div class="speak" style="margin:0 0 20px"><button class="btn ghost small" data-act="say">${icon("speaker")} Hear it</button></div>${answerBox("Type the whole word")}`; break;
    case "cover":
      body = `<p class="ex-prompt">Look at the word. When it hides, type it.</p>
        <div id="cover-zone" style="margin:28px 0">${wordTiles(e.word, "hint")}</div>
        <div id="cover-input" hidden>${answerBox()}</div>
        <div class="ex-actions" id="cover-go"><button class="btn" data-act="cover">I've got it</button></div>`; break;
    case "choose":
      body = `<p class="ex-prompt">Which spelling is correct?</p>
        <div class="speak" style="margin:18px 0"><button class="btn ghost small" data-act="say">${icon("speaker")} Hear it</button></div>${optionsHTML(it.options)}`; break;
    case "rule": {
      const r = RULES.find((x) => x.id === e.rule);
      body = `<p class="muted">${esc(r.title)}</p><p class="ex-prompt" style="margin:10px 0 24px;font-size:32px">${esc(e.prompt)}</p>${answerBox("Type the full word")}`; break;
    }
    case "confuse":
      body = `<p class="ex-sentence">${esc(e.s).replace("___", '<span class="blank">?</span>')}</p><div style="height:22px"></div>${optionsHTML(it.options)}`; break;
    case "usuk-pick": {
      const side = it.ask === "us" ? "American" : "British";
      body = `<div class="side">${flag(it.ask)} ${side} spelling</div>
        <p class="ex-prompt" style="margin-top:10px">Which is the ${side} spelling?</p>
        <div style="display:flex;justify-content:center;margin:18px 0">${landmark(it.ask)}</div>${optionsHTML(it.options)}`; break;
    }
    case "usuk-type": {
      const from = it.ask === "uk" ? "us" : "uk", shown = from === "us" ? e.us : e.uk;
      body = `<div class="duo">
          <div class="card">${flag(from)}<div class="word">${esc(shown)}</div><span class="muted small">${from === "us" ? "American" : "British"}</span></div>
          <div class="card">${flag(it.ask)}<div class="word muted">?</div><span class="muted small">${it.ask === "us" ? "American" : "British"}</span></div>
        </div>
        <p class="ex-prompt" style="margin:22px 0 14px">Type the ${it.ask === "us" ? "American" : "British"} spelling.</p>${answerBox()}`; break;
    }
  }
  page(`<div class="ex">
    <div class="ex-top"><button class="icon-btn" data-act="quit" aria-label="End session">${icon("close")}</button>
      <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
      <span class="muted small">${run.i + 1}/${run.items.length}</span></div>
    <div class="ex-kind">${run.kind === "placement" ? "Placement · " : ""}${KIND_LABEL[it.type]}</div>
    ${body}
    <div id="fb"></div>
  </div>`, { tabs: false });
  wireExercise(it);
}
const answerBox = (ph = "Type here") => `<form id="ans-form"><label class="sr-only" for="ans">Your answer</label>
  <input class="answer" id="ans" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${ph}">
  <div class="ex-actions"><button class="btn" type="submit">Check</button></div></form>`;
const optionsHTML = (opts) => `<div class="options">${opts.map((o, i) => `<button class="option" data-opt="${esc(o)}"><span class="key">${i + 1}</span>${esc(o)}</button>`).join("")}</div>`;

function correctAnswer(it) {
  if (it.type === "confuse") return it.entry.a;
  if (it.type === "usuk-pick" || it.type === "usuk-type") return it.ask === "us" ? it.entry.us : it.entry.uk;
  return it.entry.word;
}

function wireExercise(it) {
  const q = (s) => $app.querySelector(s);
  q('[data-act="quit"]').onclick = () => {
    document.onkeydown = null;
    if (run.kind === "placement") { run = null; return go("placement-intro"); }
    if (run.log.length === 0 || confirm("End this session? Answers so far are saved.")) { run = null; save(); go("home"); }
  };
  q('[data-act="say"]')?.addEventListener("click", () => sayItem(it, "word"));
  q('[data-act="slow"]')?.addEventListener("click", () => sayItem(it, "slow"));
  q('[data-act="sentence"]')?.addEventListener("click", () => sayItem(it, "sentence"));
  if (it.type === "dictate") setTimeout(() => sayItem(it), 250);
  if (it.type === "cover") {
    q('[data-act="cover"]').onclick = () => { q("#cover-zone").innerHTML = tilesHTML([...it.entry.word].map(() => ({ c: " ", t: "hint" }))); q("#cover-go").remove(); q("#cover-input").hidden = false; q("#ans").focus(); };
  }
  const form = q("#ans-form");
  if (form) {
    if (it.type !== "cover") q("#ans").focus();
    form.addEventListener("submit", (e) => { e.preventDefault(); if (run.answered) return next(); const v = q("#ans").value; if (!v.trim()) return; answer(it, v); });
  }
  $app.querySelectorAll(".option").forEach((b) => b.addEventListener("click", () => { if (!run.answered) answer(it, b.dataset.opt, b); }));
  document.onkeydown = (e) => {
    if (!run) { document.onkeydown = null; return; }
    if (e.target.closest && e.target.closest("button")) return; // buttons handle their own Enter
    if (run.answered && e.key === "Enter" && !form) { e.preventDefault(); next(); }
    if (!run.answered && /^[1-4]$/.test(e.key) && !form) { const b = $app.querySelectorAll(".option")[+e.key - 1]; b?.click(); }
  };
}

function answer(it, value, btn) {
  run.answered = true;
  const target = correctAnswer(it);
  const ok = norm(value) === norm(target);
  run.log.push(ok);
  if (ok) run.score++; else run.missed.push(it.entry.key);
  if (run.kind !== "placement") {
    record(it.entry.key, ok);
    const gain = ok ? 10 : 2; run.xp += gain; addXP(gain);
  }
  // visual result
  if (btn) {
    $app.querySelectorAll(".option").forEach((b) => { b.disabled = true; if (norm(b.dataset.opt) === norm(target)) b.classList.add(ok ? "picked-ok" : "reveal-ok"); });
    if (!ok) btn.classList.add("picked-bad");
  } else {
    const inp = $app.querySelector("#ans"); inp.readOnly = true;
    // Show the result where the learner typed: the input becomes the marked word.
    if (!ok) inp.closest("form").insertAdjacentHTML("beforebegin", markedAnswer(value, target));
    if (!ok) inp.hidden = true;
    if (ok) inp.classList.add("is-ok");
  }
  const fb = $app.querySelector("#fb");
  const typed = !btn;
  let extra = "";
  if (it.type === "confuse") extra = `<p>${esc(it.entry.why)}</p>`;
  if (it.entry.kind === "word" && it.entry.def) extra = `<p><strong>${esc(it.entry.word)}</strong>: ${esc(it.entry.def)}</p><p class="muted small" style="margin-top:4px">${esc(it.entry.ex.replace("___", it.entry.word))}</p>`;
  if (it.type === "rule") { const r = RULES.find((x) => x.id === it.entry.rule); extra = `<p><strong>${esc(r.title)}:</strong> ${esc(r.rule)}</p>`; }
  if (it.type.startsWith("usuk")) { const r = USUK_RULES.find((x) => x.id === it.entry.rule); extra = `<p><strong>${esc(r.title)}:</strong> ${esc(r.tip)}</p><p class="muted small" style="margin-top:6px">US ${esc(it.entry.us)} · UK ${esc(it.entry.uk)}</p>`; }
  fb.innerHTML = `<div class="feedback ${ok ? "ok" : "bad"}" role="status">
    <h3 style="${extra || !ok && !typed ? "" : "margin-bottom:0"}">${ok ? pickPraise() : "Not quite"}</h3>
    ${typed ? "" : (ok ? "" : `<p>Correct: <strong class="word">${esc(target)}</strong></p>`)}
    ${extra ? `<div style="margin-top:10px">${extra}</div>` : ""}
  </div>
  <div class="ex-actions"><button class="btn" data-act="next">${run.i + 1 >= run.items.length && run.kind !== "placement" ? "See results" : "Continue"}</button></div>`;
  if (form()) $app.querySelector("#ans-form .ex-actions")?.remove();
  $app.querySelector('[data-act="next"]').onclick = next;
  $app.querySelector('[data-act="next"]').focus();
  if (!ok && typed && it.type !== "usuk-type") setTimeout(() => say(target, { lang: it.lang || "en-US", rate: 0.8 }), 300);
  function form() { return $app.querySelector("#ans-form"); }
}
function pickPraise() { return ["Correct", "Nailed it", "Exactly", "Spot on", "Perfect"][Math.floor(Math.random() * 5)]; }

function next() {
  if (!run) return;
  if (run.kind === "placement" && (run.i + 1) % 4 === 0) {
    run.i++; run.answered = false;
    if (run.i >= run.items.length && placementAdvance()) return;
    return render();
  }
  run.i++; run.answered = false; render();
}

function finishRun() {
  document.onkeydown = null;
  const r = run; run = null;
  const total = r.log.length, correct = r.score;
  markDay(correct, total);
  S.sessions++;
  let unlocked = null;
  if (r.kind === "checkpoint" && total && correct / total >= 0.8) { S.passed[r.level] = true; unlocked = r.level; S.checkpoints = (S.checkpoints || 0) + 1; S.cpPassed = { ...(S.cpPassed || {}), [r.level]: true }; addXP(50); r.xp += 50; saveOffline(); }
  if (total >= 8 && correct === total) S.flags = { ...(S.flags || {}), perfect: true };
  if (r.kind === "mission") { addXP(20); r.xp += 20; }
  const weekWon = checkWeek();
  const badges = checkBadges();
  const froze = S.flags?.freezeUsed === today();
  save();
  view = { name: "summary", result: { ...r, correct, total, unlocked, badges, weekWon, froze } };
  render(); window.scrollTo(0, 0);
}

function renderSummary() {
  const r = view.result;
  const pct = r.total ? Math.round((r.correct / r.total) * 100) : 0;
  const isCheck = r.kind === "checkpoint";
  const headline = isCheck ? (r.unlocked ? `${r.unlocked} checkpoint passed` : `Checkpoint not passed yet`) : pct >= 80 ? "Great session" : pct >= 50 ? "Good work" : "Every mistake counts";
  const missed = [...new Set(r.missed)].map((k) => CATALOG[k]).filter(Boolean);
  page(`<div class="celebrate stack-lg" style="max-width:560px;margin:0 auto">
    <div class="stack"><div class="big-num">${pct}%</div><h1>${headline}</h1>
      <p class="lede" style="margin:0 auto">${r.correct} of ${r.total} correct · +${r.xp} XP${isCheck && !r.unlocked ? " · you need 80% to pass" : ""}</p></div>
    ${r.unlocked ? `<div class="card"><h3>${LEVEL_INFO[r.unlocked].name} complete</h3><p class="muted" style="margin-top:6px">Next up: ${workingLevel()}. Keep the streak going.</p></div>` : ""}
    ${r.weekWon ? `<div class="card"><h3>Weekly goal reached</h3><p class="muted" style="margin-top:6px">${weeklyTarget()} goal days this week. +100 XP.</p></div>` : ""}
    ${r.froze ? `<div class="card"><h3>Streak saved</h3><p class="muted" style="margin-top:6px">You missed a day, so your weekly streak freeze kept your streak alive.</p></div>` : ""}
    ${r.badges?.length ? `<div class="badges">${r.badges.map((b) => badgeHTML(b, true)).join("")}</div>` : ""}
    ${missed.length ? `<div style="text-align:left"><h3 style="margin-bottom:12px">Words to review</h3><ul class="list">${missed.map((m) => `<li><div class="row"><span class="word grow">${esc(m.kind === "usuk" ? `${m.us} / ${m.uk}` : m.word)}</span><button class="icon-btn" data-say="${esc(m.word)}" aria-label="Hear ${esc(m.word)}">${icon("speaker")}</button></div></li>`).join("")}</ul><p class="muted small" style="margin-top:8px">These come back in your next missions until you get them right.</p></div>` : ""}
    <div class="ex-actions"><button class="btn" data-go="home">Back to journey</button></div>
  </div>`);
  wireCommon();
}

function badgeHTML(b, earned) {
  return `<div class="badge ${earned ? "earned" : ""}">${icon(earned ? "medal" : "lock")}<div><div class="title">${esc(b.title)}</div><div class="sub">${esc(b.about)}</div></div></div>`;
}

function renderPlanSetup() {
  const placed = S.placement?.level;
  const info = LEVEL_INFO[placed];
  const targets = LEVELS.slice(Math.max(0, LEVELS.indexOf(workingLevel())));
  const plan = buildPlan();
  page(`${view.fromPlacement ? brand("brand-bare") : ""}<div class="stack-lg" style="max-width:600px;margin:0 auto">
    ${view.fromPlacement ? `<div class="stack">
      <p class="muted">Placement result</p>
      <div style="display:flex;align-items:center;gap:16px"><div class="big-num">${esc(placed)}</div>
        <div><h2>${info ? info.name : "Starting out"}</h2><p class="muted small">${S.placement.correct} of ${S.placement.total} correct</p></div></div>
      <p class="lede">${info ? `Your spelling is around ${placed}. That roughly matches IELTS ${info.ielts} and TOEFL ${info.toefl} (1–6 scale) for written accuracy.` : "We'll start from the basics and move fast."}</p>
    </div>` : `<h1>Your plan</h1>`}
    <div class="stack"><h3>Your goal</h3>
      <div class="seg" role="group" aria-label="Target level">${targets.map((l) => `<button data-target="${l}" aria-pressed="${S.target === l}">${l} · ${LEVEL_INFO[l].name}</button>`).join("")}</div></div>
    <div class="stack"><h3>Daily practice</h3>
      <div class="seg" role="group" aria-label="Minutes per day">${[5, 10, 15, 20].map((m) => `<button data-min="${m}" aria-pressed="${S.minutes === m}">${m} min</button>`).join("")}</div></div>
    <div class="card raised"><div class="section-title" style="margin-top:0"><h3>Timeline</h3><p>About ${Math.ceil(plan.totalDays / 7)} weeks</p></div>
      <ol class="timeline">${plan.rows.map((row, i) => `<li><span class="lvl-badge ${i === 0 ? "now" : ""}">${row.level}</span>
        <div><div class="title" style="font-weight:600">${LEVEL_INFO[row.level].name}</div><div class="muted small">${levelKeys(row.level).length} words · checkpoint at the end</div></div>
        <span class="muted small">by ${fmtDate(row.by)}</span></li>`).join("")}</ol></div>
    <button class="btn block" data-act="done">${view.fromPlacement ? "Start my journey" : "Save plan"}</button>
  </div>`, { tabs: !view.fromPlacement });
  $app.querySelectorAll("[data-target]").forEach((b) => b.onclick = () => { S.target = b.dataset.target; save(); renderPlanSetup(); });
  $app.querySelectorAll("[data-min]").forEach((b) => b.onclick = () => { S.minutes = +b.dataset.min; save(); renderPlanSetup(); });
  $app.querySelector('[data-act="done"]').onclick = () => { S.plan = { setOn: today(), target: S.target, minutes: S.minutes, days: plan.totalDays }; save(); go("home"); };
  wireCommon();
}

function greeting() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; }

function renderHome() {
  const goal = dailyGoal(), xpToday = S.daily.date === today() ? S.daily.xp : 0;
  const ratio = Math.min(1, xpToday / goal), C = 2 * Math.PI * 30;
  const wl = workingLevel();
  const levelNodes = LEVELS.map((l) => {
    const keys = levelKeys(l), mastered = keys.filter(isMastered).length, seen = keys.filter((k) => S.words[k]).length;
    const state = S.passed[l] ? "done" : l === wl ? "current" : "locked";
    return `<div class="node ${state}"><div class="node-dot">${state === "done" ? icon("check") : l}</div>
      <div class="node-body"><div><div class="title">${l} · ${LEVEL_INFO[l].name}</div>
        <div class="sub">${state === "locked" ? "Pass the checkpoint before it to unlock" : `${mastered} of ${keys.length} mastered · ${seen} seen`}</div></div>
        ${state !== "locked" ? `<div class="node-actions"><button class="btn ghost small" data-practice="${l}">Practice</button>${state === "current" ? `<button class="btn small" data-check="${l}">Checkpoint</button>` : ""}</div>` : ""}
      </div></div>`;
  }).join("");
  const mixMastered = CONFUSABLES.filter((_, i) => isMastered("c:" + i)).length;
  const usukNodes = USUK_RULES.map((r) => {
    const m = r.pairs.filter(([us]) => isMastered("u:" + us)).length;
    return `<div class="node ${m === r.pairs.length ? "done" : "current"}"><div class="node-dot" style="${m === r.pairs.length ? "" : "background:var(--cobalt-tint);color:var(--cobalt)"}">${m === r.pairs.length ? icon("check") : `${m}/${r.pairs.length}`}</div>
      <div class="node-body"><div><div class="title">${esc(r.title)}</div><div class="sub">${esc(r.pairs.slice(0, 2).map((p) => p.join(" / ")).join(", "))}</div></div>
      <div class="node-actions"><button class="btn ghost small" data-rule="${r.id}">Open</button></div></div></div>`;
  }).join("");
  page(`<div class="stack-lg">
    <div class="stack"><h1>${greeting()}, ${esc(S.name)}</h1></div>
    <section class="mission" aria-label="Today's mission">
      <div class="stack"><h2>Today's mission</h2><p>${xpToday >= goal ? "Daily goal reached. Extra practice still counts." : `${goal - xpToday} XP to your daily goal. About ${S.minutes} minutes.`}</p>
      </div>
      <svg class="ring" viewBox="0 0 76 76" role="img" aria-label="${Math.round(ratio * 100)}% of daily goal"><circle class="track" cx="38" cy="38" r="30"/><circle class="fill" cx="38" cy="38" r="30" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - ratio)}"/><text x="38" y="44" text-anchor="middle">${Math.round(ratio * 100)}%</text></svg>
      <div class="mission-week stack">${weekDots(true)}
        <p class="small">${weekProgress()} of ${weeklyTarget()} goal days this week${(S.freezes || 0) > 0 ? ". One streak freeze ready." : ""}</p>
        <div><button class="btn" data-act="mission">${xpToday ? "Keep going" : "Start"}</button></div></div>
    </section>

    <section class="chapter"><div class="chapter-head"><div><h2>Spelling path</h2><p>American spelling, level by level. Pass each checkpoint with 80%.</p></div></div>
      <div class="path">${levelNodes}</div></section>

    <section class="chapter"><div class="chapter-head"><div><h2>Spelling rules</h2><p>Learn the rule once, spell hundreds of words right.</p></div></div>
      <div class="path">${RULES.map((r) => { const ks = ruleKeys(r.id), m = ks.filter(isMastered).length, done = m === ks.length;
        return `<div class="node ${done ? "done" : "current"}"><div class="node-dot" style="${done ? "" : "background:var(--cobalt-tint);color:var(--cobalt)"}">${done ? icon("check") : `${m}/${ks.length}`}</div>
        <div class="node-body"><div><div class="title">${esc(r.title)}</div><div class="sub">${esc(r.examples.slice(0, 3).map((x) => x[0]).join(", "))}</div></div>
        <div class="node-actions"><button class="btn ghost small" data-lesson="${r.id}">Learn</button></div></div></div>`; }).join("")}</div></section>

    <section class="chapter"><div class="chapter-head"><div><h2>Classic mix-ups</h2><p>The mistakes people notice: their, there, they're and friends.</p></div></div>
      <div class="path"><div class="node current"><div class="node-dot" style="background:var(--gold);color:var(--gold-ink);box-shadow:0 5px 0 var(--gold-edge)">${icon("alert")}</div>
        <div class="node-body"><div><div class="title">${mixMastered} of ${CONFUSABLES.length} mastered</div><div class="sub">Choose the right word in context</div></div>
        <div class="node-actions"><button class="btn ghost small" data-act="mix">Practice</button></div></div></div></div></section>

    <section class="chapter"><div class="chapter-head"><div class="flags">${flag("us")}${flag("uk")}</div><div><h2>US and UK spelling</h2><p>Know both. Write American by default.</p></div></div>
      <div class="path">${usukNodes}</div></section>

    <section class="chapter"><div class="chapter-head"><div><h2>Coming next</h2><p>New chapters unlock in future updates.</p></div></div>
      <div class="path">${FUTURE_CHAPTERS.map((c) => `<div class="node locked"><div class="node-dot">${icon("lock")}</div><div class="node-body"><div><div class="title">${esc(c.title)}</div><div class="sub">${esc(c.about)}</div></div><span class="tag">${c.version}</span></div></div>`).join("")}</div></section>
  </div>`);
  wireCommon();
}

function levelSession(l, checkpoint = false) {
  const keys = levelKeys(l);
  if (checkpoint) return { kind: "checkpoint", level: l, title: `${l} checkpoint`, items: wordItems(pick(keys, 12), ["dictate", "choose", "fill", "dictate"]) };
  const weak = keys.filter((k) => !isMastered(k));
  return { kind: "practice", title: `${l} practice`, items: wordItems(pick(weak.length >= 6 ? weak : keys, 10)) };
}

function renderUsukRule() {
  const r = USUK_RULES.find((x) => x.id === view.rule);
  page(`<div class="stack-lg" style="max-width:600px;margin:0 auto">
    <button class="btn quiet" data-go="home" style="padding-left:0">${icon("back")} Journey</button>
    <div class="stack"><h1>${esc(r.title)}</h1><p class="lede">${esc(r.tip)}</p></div>
    <div class="duo">
      <div class="card">${landmark("us")}<span class="side">${flag("us")} American</span></div>
      <div class="card">${landmark("uk")}<span class="side">${flag("uk")} British</span></div>
    </div>
    <ul class="list">${r.pairs.map(([us, uk]) => `<li><div class="row">
      <button class="grow row" style="padding:0;min-height:0" data-say="${esc(us)}" data-lang="en-US"><span class="word">${esc(us)}</span></button>
      <button class="grow row" style="padding:0;min-height:0;justify-content:flex-end" data-say="${esc(uk)}" data-lang="en-GB"><span class="word muted">${esc(uk)}</span></button>
      ${isMastered("u:" + us) ? `<span style="color:var(--mint)">${icon("check")}</span>` : ""}</div></li>`).join("")}</ul>
    <p class="muted small">Tap a word to hear it in an American or British voice.</p>
    <div class="grid-2"><button class="btn ghost" data-act="flash">Flashcards</button><button class="btn" data-act="quiz">Quiz me</button></div>
  </div>`);
  $app.querySelector('[data-act="quiz"]').onclick = () => startRun({ kind: "usuk", title: r.title, items: usukItems(shuffle(r.pairs.map(([us]) => "u:" + us)).concat(shuffle(r.pairs.map(([us]) => "u:" + us)).slice(0, 3))) });
  $app.querySelector('[data-act="flash"]').onclick = () => startFlash(r.pairs.map(([us]) => "u:" + us), r.title);
  wireCommon();
}

function renderLesson() {
  const r = RULES.find((x) => x.id === view.rule);
  const ks = ruleKeys(r.id), m = ks.filter(isMastered).length;
  page(`<div class="stack-lg" style="max-width:600px;margin:0 auto">
    <button class="btn quiet" data-go="home" style="padding-left:0">${icon("back")} Journey</button>
    <div class="stack"><span class="tag">${r.level} · ${m} of ${ks.length} mastered</span><h1>${esc(r.title)}</h1><p class="lede">${esc(r.rule)}</p></div>
    <section><h3 style="margin-bottom:12px">Examples</h3>
      <ul class="list">${r.examples.map(([a, b]) => `<li><div class="row"><span class="word grow">${esc(a)}</span><span class="muted">${esc(b)}</span></div></li>`).join("")}</ul></section>
    <section class="card"><h3 style="margin-bottom:10px">Watch out</h3><ul style="margin:0;padding-left:20px;line-height:1.7">${r.exceptions.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>
    <button class="btn block" data-act="practice">Practice this rule</button>
  </div>`);
  $app.querySelector('[data-act="practice"]').onclick = () => startRun({ kind: "rule", title: r.title, items: shuffle(ks).map((k) => makeItem(CATALOG[k], "rule")) });
  wireCommon();
}

// ----- flashcards (self-graded) -----
function startFlash(keys, title) { view = { name: "flash", keys: shuffle(keys), i: 0, title, got: 0, back: view.name === "usuk" ? { name: "usuk", rule: view.rule } : { name: view.name } }; renderFlash(); }
function renderFlash() {
  const v = view, k = v.keys[v.i];
  if (!k) { markDay(v.got, v.keys.length); checkWeek(); checkBadges().forEach((b) => setTimeout(() => toast(`Badge earned: ${b.title}`), 600)); save(); toast(`Flashcards done: ${v.got} of ${v.keys.length} known.`); view = v.back; return render(); }
  const e = CATALOG[k], isUsuk = e.kind === "usuk";
  const front = isUsuk ? `<span class="side">${flag("us")} American</span><div class="flash-word">${esc(e.us)}</div><span class="muted small">Tap to see the British spelling</span>`
    : `<button class="speak-main" data-say="${esc(e.word)}" aria-label="Play word">${icon("speaker")}</button><span class="muted">Spell it in your head, then tap the card</span>`;
  const back = isUsuk ? `<span class="side">${flag("uk")} British</span><div class="flash-word">${esc(e.uk)}</div>` : `${wordTiles(e.word, "ok")}${e.def ? `<p class="muted">${esc(e.def)}</p>` : ""}`;
  page(`<div class="ex">
    <div class="ex-top"><button class="icon-btn" data-act="quit" aria-label="Close">${icon("close")}</button>
      <div class="bar"><span style="width:${Math.round((v.i / v.keys.length) * 100)}%"></span></div><span class="muted small">${v.i + 1}/${v.keys.length}</span></div>
    <div class="ex-kind">${esc(v.title)} · Flashcards</div>
    <div class="flash"><div class="flash-card" id="card" role="button" tabindex="0" aria-label="Flip card"><div class="flash-face">${front}</div><div class="flash-face back">${back}</div></div></div>
    <div class="ex-actions" id="grade" hidden><button class="btn ghost" data-g="0">Still learning</button><button class="btn" data-g="1">I knew it</button></div>
  </div>`, { tabs: false });
  const card = $app.querySelector("#card");
  const flip = (e) => { if (e?.target.closest("[data-say]")) return; card.classList.add("flipped"); $app.querySelector("#grade").hidden = false; if (isUsuk) say(CATALOG[k].uk, { lang: "en-GB" }); };
  card.onclick = flip; card.onkeydown = (ev) => { if (ev.key === " " || ev.key === "Enter") { ev.preventDefault(); flip(); } };
  $app.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => { const ok = b.dataset.g === "1"; record(k, ok); addXP(ok ? 4 : 1); if (ok) v.got++; v.i++; renderFlash(); });
  $app.querySelector('[data-act="quit"]').onclick = () => { save(); view = v.back; render(); };
  wireCommon();
  if (!isUsuk) setTimeout(() => say(e.word), 250);
}

function renderPractice() {
  const wl = workingLevel();
  const modes = [
    ["speaker", "Dictation", "Hear a word, type it", () => startRun({ kind: "practice", title: "Dictation", items: wordItems(practiceKeys(10), ["dictate"]) })],
    ["eye", "Look, cover, write", "The classic memory method", () => startRun({ kind: "practice", title: "Look, cover, write", items: wordItems(practiceKeys(8), ["cover"]) })],
    ["list", "Pick the spelling", "Spot the correct one", () => startRun({ kind: "practice", title: "Quiz", items: wordItems(practiceKeys(10), ["choose"]) })],
    ["puzzle", "Fill the gaps", "Find the missing letters", () => startRun({ kind: "practice", title: "Fill the gaps", items: wordItems(practiceKeys(10), ["fill"]) })],
    ["ruler", "Spelling rules", "Apply the rules you learned", () => startRun({ kind: "rule", title: "Spelling rules", items: pick(Object.keys(CATALOG).filter((k) => k.startsWith("r:")), 10).map((k) => makeItem(CATALOG[k], "rule")) })],
    ["alert", "Classic mix-ups", "their, there, they're…", () => startRun({ kind: "mix", title: "Mix-ups", items: confuseItems(10) })],
    ["globe", "US ⇄ UK", "Flashcards for both spellings", () => startFlash(pick(Object.keys(CATALOG).filter((k) => k.startsWith("u:")), 12), "US and UK")],
  ];
  page(`<div class="stack-lg">
    <div class="stack"><h1>Practice</h1><p class="lede">Free practice at ${wl}, with your weakest words mixed in.</p></div>
    <div class="grid-3">${modes.map(([ic, t, s], i) => `<button class="mode" data-mode="${i}">${icon(ic)}<span class="title">${t}</span><span class="sub">${s}</span></button>`).join("")}</div>
  </div>`);
  $app.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => modes[+b.dataset.mode][3]());
  wireCommon();
}
function practiceKeys(n) {
  const weak = weakest(20).map((x) => x.key).filter((k) => CATALOG[k].kind === "word");
  const lvl = levelKeys(workingLevel()).filter((k) => !isMastered(k));
  const pool = [...new Set([...pick(weak, Math.ceil(n / 3)), ...shuffle(lvl)])];
  return (pool.length >= n ? pool : [...pool, ...pick(levelKeys(workingLevel()), n)]).slice(0, n);
}

function weakest(n = 15) {
  return Object.entries(S.words).filter(([k, st]) => CATALOG[k] && st.w > 0 && st.b < MASTERED_BOX)
    .map(([k, st]) => ({ key: k, st, score: st.w / st.s + st.w * 0.1 }))
    .sort((a, b) => b.score - a.score).slice(0, n);
}
const label = (e) => e.kind === "usuk" ? `${e.us} / ${e.uk}` : e.kind === "confuse" ? e.o.join(" / ") : e.word;

function renderWords() {
  const weak = weakest(20);
  const learned = Object.entries(S.words).filter(([k]) => CATALOG[k] && isMastered(k)).sort((a, b) => b[1].l - a[1].l);
  const row = (k, st, extra = "") => { const e = CATALOG[k]; return `<li><div class="row"><div class="grow"><div class="word">${esc(label(e))}</div>
    <div class="sub">${e.kind === "word" ? e.level : e.kind === "usuk" ? "US / UK" : e.kind === "rule" ? "Spelling rule" : "Mix-up"} · ${st.c} of ${st.s} correct</div></div>${extra}
    ${e.kind === "word" || e.kind === "usuk" || e.kind === "rule" ? `<button class="icon-btn" data-say="${esc(e.word)}" aria-label="Hear ${esc(e.word)}">${icon("speaker")}</button>` : ""}</div></li>`; };
  page(`<div class="stack-lg">
    <div class="stack"><h1>Your words</h1><p class="lede">${learned.length} mastered · ${weak.length} need work</p></div>
    <section><div class="section-title"><h2>Weakest words</h2>${weak.length ? `<button class="btn small" data-act="drill">Drill these</button>` : ""}</div>
      ${weak.length ? `<ul class="list">${weak.map((x) => row(x.key, x.st, `<div style="width:64px" class="bar"><span style="width:${Math.round((x.st.c / x.st.s) * 100)}%;background:var(--coral)"></span></div>`)).join("")}</ul>`
        : `<div class="card empty">No weak words yet. Words you miss will appear here so you can drill them.</div>`}</section>
    <section><div class="section-title"><h2>Mastered</h2><p>Correct four times in a row, spaced over days</p></div>
      ${learned.length ? `<ul class="list">${learned.slice(0, 60).map(([k, st]) => row(k, st)).join("")}</ul>` : `<div class="card empty">Words move here after you get them right four times in a row on different days.</div>`}</section>
  </div>`);
  $app.querySelector('[data-act="drill"]')?.addEventListener("click", () => {
    const keys = weak.map((x) => x.key).slice(0, 10);
    startRun({ kind: "practice", title: "Weak words", items: keys.map((k, i) => { const e = CATALOG[k]; return makeItem(e, e.kind === "word" ? (i % 2 ? "dictate" : "cover") : typeFor(e)); }) });
  });
  wireCommon();
}

function renderProgress() {
  const placed = placedLevel();
  const all = Object.entries(S.words).filter(([k]) => CATALOG[k]);
  const mastered = all.filter(([k]) => isMastered(k)).length;
  const tot = all.reduce((a, [, s]) => [a[0] + s.c, a[1] + s.s], [0, 0]);
  const acc = tot[1] ? Math.round((tot[0] / tot[1]) * 100) : 0;
  const days = [...Array(14)].map((_, i) => { const d = ymd(addDays(i - 13)); return { d, xp: S.history[d]?.xp || 0 }; });
  const max = Math.max(dailyGoal(), ...days.map((x) => x.xp));
  const plan = buildPlan();
  const tgt = S.target || "C1";
  const startDay = S.plan?.setOn;
  page(`<div class="stack-lg">
    <div class="stack"><h1>Progress</h1><p class="lede">You're at ${placed || "Pre-A1"}, working toward ${tgt}. ${plan.rows.length ? `At ${S.minutes} minutes a day, you reach ${tgt} around ${fmtDate(addDays(plan.totalDays))}.` : "Goal reached. Set a new one."}</p></div>
    <div class="grid-2">
      <div class="metric"><div class="value">${mastered}</div><div class="label">Words mastered</div></div>
      <div class="metric"><div class="value">${acc}%</div><div class="label">Accuracy, all time</div></div>
      <div class="metric"><div class="value">${streakNow()}</div><div class="label">Day streak · best ${S.streak.best}</div></div>
      <div class="metric"><div class="value">${S.xp}</div><div class="label">Total XP</div></div>
    </div>
    <section class="card raised"><div class="section-title" style="margin-top:0"><h3>Last 14 days</h3><p>XP per day</p></div>
      <svg class="chart" viewBox="0 0 420 140" role="img" aria-label="XP per day for the last 14 days">
        <line x1="0" x2="420" y1="${120 - (dailyGoal() / max) * 100}" y2="${120 - (dailyGoal() / max) * 100}" stroke="var(--gold)" stroke-dasharray="4 4"/>
        ${days.map((x, i) => { const h = Math.max(3, (x.xp / max) * 100); return `<rect class="${x.xp ? "b" : "z"}" x="${i * 30 + 4}" y="${120 - h}" width="22" height="${h}" rx="5"><title>${x.d}: ${x.xp} XP</title></rect>`; }).join("")}
        <text x="0" y="138">${fmtDate(parseDay(days[0].d))}</text><text x="420" y="138" text-anchor="end">Today</text>
      </svg><p class="muted small">Dashed line: your daily goal (${dailyGoal()} XP)</p></section>
    <section><div class="section-title"><h2>This week</h2><p>${weekProgress()} of ${weeklyTarget()} goal days</p></div>
      <div class="card">${weekDots()}<div class="seg" style="margin-top:14px" role="group" aria-label="Weekly goal">${[3, 4, 5, 6, 7].map((n) => `<button data-wk="${n}" aria-pressed="${weeklyTarget() === n}">${n} days</button>`).join("")}</div>
      <p class="muted small" style="margin-top:10px">You get one streak freeze each week. It saves your streak if you miss a single day.</p></div></section>
    <section><div class="section-title"><h2>Badges</h2><p>${Object.keys(S.badges || {}).length} of ${BADGES.length}</p></div>
      <div class="badges">${BADGES.map((b) => badgeHTML(b, !!S.badges?.[b.id])).join("")}</div></section>
    <section><div class="section-title"><h2>Levels</h2><p>Words mastered per level</p></div>
      <ul class="list">${LEVELS.map((l) => { const k = levelKeys(l), m = k.filter(isMastered).length; return `<li><div class="row"><span class="lvl-badge ${S.passed[l] ? "done" : l === workingLevel() ? "now" : ""}">${l}</span><div class="grow"><div class="title">${LEVEL_INFO[l].name}</div><div class="bar ${S.passed[l] ? "mint" : ""}" style="margin-top:8px"><span style="width:${Math.round((m / k.length) * 100)}%"></span></div></div><span class="muted small">${m}/${k.length}</span></div></li>`; }).join("")}</ul></section>
    <section class="card raised"><div class="section-title" style="margin-top:0"><h3>How levels compare</h3><p>Approximate</p></div>
      <table class="equiv"><thead><tr><th>CEFR</th><th>Level</th><th>IELTS</th><th>TOEFL (1–6)</th></tr></thead><tbody>
      ${LEVELS.map((l) => `<tr class="${l === placed ? "you" : ""}"><td>${l}</td><td>${LEVEL_INFO[l].name}</td><td>${LEVEL_INFO[l].ielts}</td><td>${LEVEL_INFO[l].toefl}</td></tr>`).join("")}</tbody></table>
      <p class="muted small" style="margin-top:12px">Your level here measures spelling accuracy, aligned to CEFR word bands. It is a practice guide, not an official IELTS or TOEFL score.</p></section>
    <section><div class="section-title"><h2>Plan</h2><button class="btn ghost small" data-go="plan">Edit plan</button></div>
      <div class="card"><p>Goal ${tgt} · ${S.minutes} min a day${startDay ? ` · started ${fmtDate(parseDay(startDay))}` : ""}</p></div></section>
    <button class="btn ghost block" data-go="account">Account and settings</button>
  </div>`);
  $app.querySelectorAll("[data-wk]").forEach((b) => b.onclick = () => { S.weeklyTarget = +b.dataset.wk; save(); render(); });
  wireCommon();
}

function renderAccount() {
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const ios = /iPhone|iPad/.test(navigator.userAgent);
  page(`<div class="stack-lg" style="max-width:600px;margin:0 auto">
    <div class="stack"><h1>Account</h1></div>
    <section class="stack"><h3>Your name</h3>
      <form class="name-form" id="name-form"><label class="sr-only" for="acc-name">Your name</label>
        <input class="input" id="acc-name" maxlength="40" autocomplete="given-name" value="${esc(S.name)}" required>
        <button class="btn small" type="submit">Save</button></form></section>
    <section class="card code-card">
      <h3>Use ${APP_NAME} on another device</h3>
      ${AUTH ? `<div class="code-big" aria-label="Sync code ${esc(AUTH.syncCode.split("").join(" "))}">${esc(AUTH.syncCode)}</div>
        <p class="muted small">On the new device, open ${APP_NAME} and tap <strong>Sign in with a code</strong>. Keep this code private.</p>
        <div class="grid-2" style="margin-top:14px"><button class="btn ghost" data-act="copy">Copy code</button><button class="btn ghost" data-act="newcode">New code</button></div>`
      : `<p class="muted" style="margin:8px 0 14px">Not backed up yet. Connect to the internet to get your code.</p><button class="btn" data-act="sync">Back up now</button>`}
    </section>
    <ul class="list">
      <li><div class="row"><div class="grow"><div class="title">Dictation voice</div><div class="sub">Accent used for spelling words</div></div>
        <div class="seg"><button data-voice="en-US" aria-pressed="${S.voice !== "en-GB"}">US</button><button data-voice="en-GB" aria-pressed="${S.voice === "en-GB"}">UK</button></div></div></li>
      <li><div class="row"><div class="grow"><div class="title">Natural voice</div><div class="sub">Clear human-like voice when online. Off uses your device voice.</div></div>
        <div class="seg"><button data-nat="1" aria-pressed="${S.naturalVoice !== false}">On</button><button data-nat="0" aria-pressed="${S.naturalVoice === false}">Off</button></div></div></li>
      <li><div class="row"><div class="grow"><div class="title">Offline mode</div><div class="sub" id="offline-status" aria-live="polite">${esc(offlineText())}</div></div>
        <div class="seg"><button data-off="1" aria-pressed="${OFF.on}">On</button><button data-off="0" aria-pressed="${!OFF.on}">Off</button></div></div></li>
      ${standalone ? "" : `<li><div class="row"><div class="grow"><div class="title">Install ${APP_NAME}</div><div class="sub">${ios ? "In Safari, tap Share, then Add to Home Screen." : "Add it to your home screen. It works offline too."}</div></div>${ios ? "" : `<button class="btn ghost small" data-act="install">Install</button>`}</div></li>`}
      <li><div class="row"><div class="grow"><div class="title">Retake placement test</div><div class="sub">Your word history stays</div></div><button class="btn ghost small" data-act="retake">Retake</button></div></li>
      <li><div class="row"><div class="grow"><div class="title">Sign out</div><div class="sub">Sign in again anytime with your code</div></div><button class="btn ghost small" data-act="signout">Sign out</button></div></li>
    </ul>
    <p class="muted small">${APP_NAME} v${VERSION}</p>
  </div>`);
  const on = (a, f) => $app.querySelector(`[data-act="${a}"]`)?.addEventListener("click", f);
  $app.querySelector("#name-form").addEventListener("submit", (e) => { e.preventDefault(); const n = $app.querySelector("#acc-name").value.trim().slice(0, 40); if (n) { S.name = n; save(); toast("Name saved"); render(); } });
  on("copy", () => { if (!navigator.clipboard) return toast(`Your code: ${AUTH.syncCode}`); navigator.clipboard.writeText(AUTH.syncCode).then(() => toast("Code copied"), () => toast(`Your code: ${AUTH.syncCode}`)); });
  on("newcode", async () => {
    if (!confirm("Make a new code? Your old code stops working for new sign-ins.")) return;
    try { const r = await api("/api/sync-code", { method: "POST" }); if (!r.ok) return toast(r.data.error || "Couldn't make a new code. Try again.");
      AUTH.syncCode = r.data.syncCode; store.set(AUTH_KEY, AUTH); toast("New code ready"); render();
    } catch { toast("You're offline. Connect to make a new code."); }
  });
  on("sync", async () => { await ensureAccount(); render(); });
  on("install", async () => { if (installEvent) { installEvent.prompt(); installEvent = null; } else toast("Use your browser menu: Install app or Add to Home Screen."); });
  on("retake", () => { if (confirm("Retake the placement test? Your level will be set again.")) { S.placement = null; S.passed = {}; save(); go("placement-intro"); } });
  on("signout", async () => {
    if (!confirm(AUTH ? `Sign out? Write down your code first: ${AUTH.syncCode}` : "Sign out? This progress is not backed up and will be lost.")) return;
    clearTimeout(pushTimer);
    if (AUTH && !(await pushCloud()) && !(await pushCloud())) {
      return toast("Couldn't back up your latest progress. Connect to the internet, then sign out.");
    }
    store.del(STORE_KEY); store.del(AUTH_KEY); S = null; AUTH = null; render();
  });
  $app.querySelectorAll("[data-off]").forEach((b) => b.onclick = () => {
    OFF.on = b.dataset.off === "1"; store.set(OFFLINE_KEY, OFF); render();
    if (OFF.on) { saveOffline(); if (!navigator.onLine) toast("Connect to the internet once to save the voice."); }
  });
  $app.querySelectorAll("[data-nat]").forEach((b) => b.onclick = () => { S.naturalVoice = b.dataset.nat === "1"; save(); render(); saveOffline(); say("This is your dictation voice.", { lang: S.voice }); });
  $app.querySelectorAll("[data-voice]").forEach((b) => b.onclick = () => { S.voice = b.dataset.voice; save(); render(); saveOffline(); say("This is your dictation voice.", { lang: S.voice }); });
  wireCommon();
}

function wireCommon() {
  $app.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));
  $app.querySelectorAll("[data-say]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); say(b.dataset.say, { lang: b.dataset.lang || S?.voice || "en-US" }); }));
  $app.querySelector('[data-act="mission"]')?.addEventListener("click", () => startRun(buildMission()));
  $app.querySelector('[data-act="mix"]')?.addEventListener("click", () => startRun({ kind: "mix", title: "Mix-ups", items: confuseItems(10) }));
  $app.querySelectorAll("[data-practice]").forEach((b) => b.addEventListener("click", () => startRun(levelSession(b.dataset.practice))));
  $app.querySelectorAll("[data-check]").forEach((b) => b.addEventListener("click", () => startRun(levelSession(b.dataset.check, true))));
  $app.querySelectorAll("[data-lesson]").forEach((b) => b.addEventListener("click", () => go("lesson", { rule: b.dataset.lesson })));
  $app.querySelectorAll("[data-rule]").forEach((b) => b.addEventListener("click", () => go("usuk", { rule: b.dataset.rule })));
}

// ---------------- boot ----------------
S = store.get(STORE_KEY);
AUTH = store.get(AUTH_KEY);
if (S && S.daily?.date !== today()) S.daily = { date: today(), xp: 0 };
if (S) { refreshWeek(); if (checkBadges().length) store.set(STORE_KEY, S); }
render();
if (S) { pullCloud(); if (!AUTH) ensureAccount(); saveOffline(); }
window.addEventListener("online", async () => {
  if (!S) return;
  await ensureAccount();
  toast((await pushCloud()) ? "Back online. Progress synced." : "Back online.");
  saveOffline();
});
window.addEventListener("offline", () => toast(OFF.on ? "You're offline. Offline mode is on: keep practicing, progress syncs later." : "You're offline. Keep practicing; progress syncs when you reconnect."));
if ("serviceWorker" in navigator && location.protocol === "https:" || location.hostname === "localhost") {
  navigator.serviceWorker?.register("/sw.js").catch(() => {});
}
let installEvent = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvent = e; });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && S) pushCloud(); });
