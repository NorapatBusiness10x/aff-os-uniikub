// ============================================================
// Google Apps Script API Client
// ใส่ Web App URL ของคุณด้านล่าง
// ============================================================

const GAS_URL = "https://script.google.com/macros/s/AKfycbyNTWPR-4TPb3mUdBr0yTfjCpxKd1Rx3Agc-FxgiCbcxet0-Ii0LsUwO6OpTXDNDjYTsA/exec";

// ---- Cache helpers (sessionStorage) ----
const CACHE_TTL = 5 * 60 * 1000; // 5 นาที

function cacheGet(key) {
  try {
    const raw = sessionStorage.getItem("affos_" + key);
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw);
    if (Date.now() - ts > CACHE_TTL) return null;
    return data;
  } catch { return null; }
}

function cacheSet(key, data) {
  try { sessionStorage.setItem("affos_" + key, JSON.stringify({ data, ts: Date.now() })); }
  catch {}
}

export function cacheClear(key) {
  try { sessionStorage.removeItem("affos_" + (key || "")); }
  catch {}
}

// GET — อ่านข้อมูล
export async function gasGet(action, sheet) {
  const url = `${GAS_URL}?action=${action}${sheet ? "&sheet=" + sheet : ""}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "GAS Error");
  return data.data;
}

// POST — เขียนข้อมูล
export async function gasPost(body) {
  const res = await fetch(GAS_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain" }, // Apps Script ต้องการ text/plain
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "GAS Error");
  return data.data;
}

// ---- Shortcut helpers ----

export const db = {
  // อ่าน sheet ทั้งหมด (พร้อม cache)
  read: async (sheet) => {
    const cached = cacheGet("sheet_" + sheet);
    if (cached) {
      // fetch ใน background เพื่ออัปเดต cache
      gasGet("read", sheet).then(d => cacheSet("sheet_" + sheet, d)).catch(() => {});
      return cached;
    }
    const data = await gasGet("read", sheet);
    cacheSet("sheet_" + sheet, data);
    return data;
  },

  // สถิติ dashboard
  stats: () => gasGet("stats"),

  // เพิ่ม 1 แถว
  insert: async (sheet, data) => { cacheClear("sheet_" + sheet); return gasPost({ action: "insert", sheet, data }); },

  // เพิ่มหลายแถว
  insertMany: async (sheet, rows) => { cacheClear("sheet_" + sheet); return gasPost({ action: "insertMany", sheet, rows }); },

  // อัปเดต
  update: async (sheet, id, data) => { cacheClear("sheet_" + sheet); return gasPost({ action: "update", sheet, id, data }); },

  // ลบ
  delete: async (sheet, id) => { cacheClear("sheet_" + sheet); return gasPost({ action: "delete", sheet, id }); },
};
