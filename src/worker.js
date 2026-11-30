// Parla API (Cloudflare Worker).
// Serves the app from /public (static assets) and a small JSON API backed by D1.
//
// Identity model (v0.1): no passwords.
//  - Creating a learner returns { id, secret, syncCode }.
//  - The app keeps id + secret on the device and sends them as "Authorization: Bearer id.secret".
//  - The short sync code lets the learner restore progress on another device.
//  Only a SHA-256 hash of the secret is stored.

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L
const MAX_STATE_BYTES = 512 * 1024;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }
    try {
      return await route(request, env, url);
    } catch (err) {
      return json({ error: "Something went wrong on the server. Try again." }, 500);
    }
  },
};

async function route(request, env, url) {
  const { pathname } = url;
  const method = request.method;

  if (pathname === "/api/health") return json({ ok: true });

  if (pathname === "/api/users" && method === "POST") {
    const body = await readJson(request);
    const name = cleanName(body?.name);
    if (!name) return json({ error: "Enter a name between 1 and 40 characters." }, 400);
    const id = crypto.randomUUID();
    const secret = randomHex(32);
    const now = Date.now();
    let syncCode;
    for (let i = 0; i < 5; i++) {
      syncCode = makeCode();
      const taken = await env.DB.prepare("SELECT 1 FROM users WHERE sync_code = ?").bind(syncCode).first();
      if (!taken) break;
    }
    await env.DB.prepare(
      "INSERT INTO users (id, name, sync_code, secret_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(id, name, syncCode, await sha256(secret), now, now).run();
    return json({ id, secret, syncCode, name });
  }

  if (pathname === "/api/restore" && method === "POST") {
    const body = await readJson(request);
    const code = String(body?.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length !== 8) return json({ error: "A sync code has 8 letters and numbers." }, 400);
    const formatted = code.slice(0, 4) + "-" + code.slice(4);
    const user = await env.DB.prepare("SELECT id, name, sync_code FROM users WHERE sync_code = ?").bind(formatted).first();
    if (!user) return json({ error: "No learner has that sync code. Check it and try again." }, 404);
    // Issue a fresh secret for this device. Known issue: this replaces the stored secret, so other signed-in devices are signed out.
    const secret = randomHex(32);
    await env.DB.prepare("UPDATE users SET secret_hash = ?, updated_at = ? WHERE id = ?")
      .bind(await sha256(secret), Date.now(), user.id).run();
    const row = await env.DB.prepare("SELECT state, updated_at FROM progress WHERE user_id = ?").bind(user.id).first();
    return json({
      id: user.id, secret, syncCode: user.sync_code, name: user.name,
      state: row ? JSON.parse(row.state) : null, updatedAt: row?.updated_at || 0,
    });
  }

  // v0.2.1: make a new sync code (the old one stops working for new sign-ins).
  if (pathname === "/api/sync-code" && method === "POST") {
    const user = await authenticate(request, env);
    if (!user) return json({ error: "This device is signed out. Sign in with your code first." }, 401);
    let syncCode;
    for (let i = 0; i < 5; i++) {
      syncCode = makeCode();
      const taken = await env.DB.prepare("SELECT 1 FROM users WHERE sync_code = ?").bind(syncCode).first();
      if (!taken) break;
    }
    await env.DB.prepare("UPDATE users SET sync_code = ?, updated_at = ? WHERE id = ?").bind(syncCode, Date.now(), user.id).run();
    return json({ syncCode });
  }

  if (pathname === "/api/progress") {
    const user = await authenticate(request, env);
    if (!user) return json({ error: "This device is signed out. Restore with your sync code." }, 401);

    if (method === "GET") {
      const row = await env.DB.prepare("SELECT state, updated_at FROM progress WHERE user_id = ?").bind(user.id).first();
      return json({ state: row ? JSON.parse(row.state) : null, updatedAt: row?.updated_at || 0, name: user.name });
    }

    if (method === "PUT") {
      const text = await request.text();
      if (text.length > MAX_STATE_BYTES) return json({ error: "Progress is too large to save." }, 413);
      let body;
      try { body = JSON.parse(text); } catch { return json({ error: "Invalid progress data." }, 400); }
      const updatedAt = Number(body?.updatedAt) || Date.now();
      const existing = await env.DB.prepare("SELECT updated_at FROM progress WHERE user_id = ?").bind(user.id).first();
      if (existing && existing.updated_at > updatedAt) {
        // A newer copy exists (another device). Tell the app to pull it.
        return json({ conflict: true, updatedAt: existing.updated_at }, 409);
      }
      const state = JSON.stringify(body.state ?? {});
      await env.DB.prepare(
        "INSERT INTO progress (user_id, state, updated_at) VALUES (?, ?, ?) " +
        "ON CONFLICT(user_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at, version = version + 1"
      ).bind(user.id, state, updatedAt).run();
      if (body.name) {
        const name = cleanName(body.name);
        if (name && name !== user.name) await env.DB.prepare("UPDATE users SET name = ?, updated_at = ? WHERE id = ?").bind(name, Date.now(), user.id).run();
      }
      return json({ ok: true, updatedAt });
    }
  }

  return json({ error: "Not found." }, 404);
}

async function authenticate(request, env) {
  const header = request.headers.get("Authorization") || "";
  const m = header.match(/^Bearer ([0-9a-f-]{36})\.([0-9a-f]{64})$/i);
  if (!m) return null;
  const user = await env.DB.prepare("SELECT id, name, secret_hash FROM users WHERE id = ?").bind(m[1]).first();
  if (!user) return null;
  return (await sha256(m[2])) === user.secret_hash ? user : null;
}

function cleanName(v) {
  const s = String(v ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40);
  return s.length ? s : null;
}

function makeCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let s = "";
  for (const b of bytes) s += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return s.slice(0, 4) + "-" + s.slice(4);
}

function randomHex(n) {
  return [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}
