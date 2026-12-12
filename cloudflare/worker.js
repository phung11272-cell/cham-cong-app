const MAX_BODY_BYTES = 8 * 1024 * 1024;
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Sync-Code, If-Match",
  "Access-Control-Max-Age": "86400"
};

function response(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
  });
}
function vietnamNow() {
  return new Date().toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
}
async function hashCode(code) {
  const bytes = new TextEncoder().encode(code.trim().toUpperCase());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function validCode(code) {
  return typeof code === "string" && /^[A-Z0-9-]{8,24}$/.test(code.trim().toUpperCase());
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    const url = new URL(request.url);
    if (url.pathname === "/api/status" && request.method === "GET") {
      return response({ ok: true, service: "ChamCong Cloud Sync", version: 1, time: vietnamNow() });
    }
    if (url.pathname !== "/api/sync") return response({ error: "Not found" }, 404);
    if (!env.DB) return response({ error: "D1 binding DB chưa được cấu hình." }, 503);
    const code = request.headers.get("X-Sync-Code") || "";
    if (!validCode(code)) return response({ error: "Mã đồng bộ phải gồm 8–24 ký tự A-Z, 0-9 hoặc dấu gạch ngang." }, 400);
    const key = await hashCode(code);
    if (request.method === "GET") {
      const row = await env.DB.prepare("SELECT revision, payload, updated_at FROM sync_state WHERE code_hash = ?").bind(key).first();
      if (!row) return response({ exists: false, revision: 0 });
      let state;
      try { state = JSON.parse(row.payload); } catch { return response({ error: "Dữ liệu đồng bộ trên máy chủ không hợp lệ." }, 500); }
      return response({ exists: true, revision: row.revision, updatedAt: row.updated_at, state });
    }
    if (request.method === "PUT") {
      const length = Number(request.headers.get("Content-Length") || 0);
      if (length > MAX_BODY_BYTES) return response({ error: "Dữ liệu vượt quá giới hạn 8 MB." }, 413);
      const raw = await request.text();
      if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return response({ error: "Dữ liệu vượt quá giới hạn 8 MB." }, 413);
      let body;
      try { body = JSON.parse(raw); } catch { return response({ error: "JSON không hợp lệ." }, 400); }
      if (!body || typeof body.state !== "object" || body.state === null) return response({ error: "Thiếu state." }, 400);
      const expected = Number(body.expectedRevision);
      if (!Number.isInteger(expected) || expected < 0) return response({ error: "Thiếu expectedRevision hợp lệ." }, 400);
      const current = await env.DB.prepare("SELECT revision FROM sync_state WHERE code_hash = ?").bind(key).first();
      const actual = current ? Number(current.revision) : 0;
      if (actual !== expected) return response({ error: "SYNC_CONFLICT", revision: actual, message: "Dữ liệu trên máy chủ đã thay đổi. Hãy tải dữ liệu mới nhất trước khi ghi." }, 409);
      const next = actual + 1;
      const payload = JSON.stringify(body.state);
      const now = new Date().toISOString();
      await env.DB.prepare(`INSERT INTO sync_state (code_hash, revision, payload, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(code_hash) DO UPDATE SET revision = excluded.revision, payload = excluded.payload, updated_at = excluded.updated_at`)
        .bind(key, next, payload, now).run();
      return response({ ok: true, revision: next, updatedAt: now });
    }
    return response({ error: "Method not allowed" }, 405);
  },
  async scheduled(controller, env, ctx) {
    // Cron scaffold: scheduled ingestion from Jabil sources is intentionally not enabled yet.
    // Power BI and HCMHR require an approved export/API and an authorized service identity.
    if (!env.DB) return;
    await env.DB.prepare("INSERT INTO sync_runs (scheduled_at, status, detail) VALUES (?, ?, ?)")
      .bind(new Date(controller.scheduledTime).toISOString(), "waiting_for_source_access",
        "Cron đã chạy; chưa thể tự lấy dữ liệu Power BI/HCMHR cho đến khi có API/export được phê duyệt.")
      .run();
  }
};
