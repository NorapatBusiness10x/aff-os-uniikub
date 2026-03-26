// ============================================================
// Google Apps Script API Client
// ใส่ Web App URL ของคุณด้านล่าง
// ============================================================

const GAS_URL = "https://script.google.com/macros/s/AKfycbyNTWPR-4TPb3mUdBr0yTfjCpxKd1Rx3Agc-FxgiCbcxet0-Ii0LsUwO6OpTXDNDjYTsA/exec";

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
  // อ่าน sheet ทั้งหมด
  read: (sheet) => gasGet("read", sheet),

  // สถิติ dashboard
  stats: () => gasGet("stats"),

  // เพิ่ม 1 แถว
  insert: (sheet, data) => gasPost({ action: "insert", sheet, data }),

  // เพิ่มหลายแถว
  insertMany: (sheet, rows) => gasPost({ action: "insertMany", sheet, rows }),

  // อัปเดต
  update: (sheet, id, data) => gasPost({ action: "update", sheet, id, data }),

  // ลบ
  delete: (sheet, id) => gasPost({ action: "delete", sheet, id }),
};
