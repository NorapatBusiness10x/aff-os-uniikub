import { useState, useEffect, useRef } from "react";
import { db } from "./gas.js";
import { Card, Btn, Tag, Inp, Spin, EmptyState, STATUS_OPTIONS, CLIP_TYPES, DAYS, HOOK_FORMULAS } from "./ui.jsx";

// ============================================================
// ทีม อยู่นี่ครับ คอมพานี — AFF OS v2
// Powered by Google Sheets + Gemini AI
// ============================================================

const GEMINI_KEY_STORAGE = "affos_gemini_key";
const TABS = [
  { id: "dashboard", label: "📊 Dashboard" },
  { id: "products",  label: "📦 สินค้า" },
  { id: "calendar",  label: "📅 Calendar" },
  { id: "tracker",   label: "🎬 Tracker" },
  { id: "scripts",   label: "✍️ Scripts" },
  { id: "settings",  label: "⚙️ Settings" },
];

// ---- Calendar generator ----
function generateCalendar(products, clipsPerDay, teamMembers) {
  const hero = products.find(p => p.is_hero === true || p.is_hero === "TRUE") || products[0];
  const others = products.filter(p => p.id !== hero?.id);
  return DAYS.map((day, di) => {
    const heroN = Math.round(clipsPerDay * 0.6);
    const otherN = clipsPerDay - heroN;
    const clips = [];
    let si = 0;
    for (let i = 0; i < Math.max(heroN, otherN); i++) {
      if (i < heroN) clips.push({
        day, product_id: hero?.id || "", product_name: hero?.name || "",
        clip_role: "hero",
        assignee: teamMembers[si % Math.max(teamMembers.length, 1)]?.name || "-",
        clip_type: si % 5 === 4 ? "identity" : si % 3 === 0 ? "voiceover" : "live_talk",
        status: "draft", views: 0, orders: 0, commission_thb: 0, note: "",
        week_start: new Date().toISOString().split("T")[0],
      }), si++;
      if (i < otherN) {
        const p = others[i % Math.max(others.length, 1)] || hero;
        clips.push({
          day, product_id: p?.id || "", product_name: p?.name || "",
          clip_role: "support",
          assignee: teamMembers[si % Math.max(teamMembers.length, 1)]?.name || "-",
          clip_type: "live_talk",
          status: "draft", views: 0, orders: 0, commission_thb: 0, note: "",
          week_start: new Date().toISOString().split("T")[0],
        }), si++;
      }
    }
    return { day, clips };
  });
}

// ---- Gemini call ----
async function callGemini(prompt, apiKey) {
  if (!apiKey?.trim()) throw new Error("ใส่ Gemini API Key ก่อนนะครับ (Settings)");
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey.trim()}`,
    { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.8, maxOutputTokens: 1024 } }) }
  );
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  const text = d.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  try { return JSON.parse(text.replace(/```json|```/g, "").trim()); }
  catch { return { hook: "ลอง Generate ใหม่นะครับ", script: text, hashtags: [], filming_tips: [], cta: "" }; }
}

// ============================================================
// DASHBOARD
// ============================================================
function Dashboard({ clips, products }) {
  const total = clips.length;
  const posted = clips.filter(c => ["posted","in_queue","learning","delivery"].includes(c.status)).length;
  const delivery = clips.filter(c => c.status === "delivery").length;
  const totalOrders = clips.reduce((s, c) => s + (Number(c.orders) || 0), 0);
  const totalComm = clips.reduce((s, c) => s + (Number(c.commission_thb) || 0), 0);
  const target = 1000000;
  const pct = Math.min((totalComm / target) * 100, 100).toFixed(1);

  const byMember = {};
  clips.forEach(c => {
    if (!c.assignee) return;
    if (!byMember[c.assignee]) byMember[c.assignee] = { clips: 0, orders: 0, comm: 0 };
    byMember[c.assignee].clips++;
    byMember[c.assignee].orders += Number(c.orders || 0);
    byMember[c.assignee].comm += Number(c.commission_thb || 0);
  });

  const topClips = [...clips]
    .filter(c => Number(c.commission_thb) > 0)
    .sort((a, b) => Number(b.commission_thb) - Number(a.commission_thb))
    .slice(0, 5);

  return (
    <div className="fade-in">
      {/* KPI */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12, marginBottom: 20 }}>
        {[
          { l: "คลิปทั้งหมด", v: total,                    c: "#94A3B8", i: "🎬" },
          { l: "โพสต์แล้ว",   v: posted,                   c: "#16A34A", i: "✅" },
          { l: "🔥 Delivery",  v: delivery,                 c: "#DC2626", i: "🔥" },
          { l: "Orders รวม",   v: totalOrders,              c: "#E85D24", i: "📦" },
          { l: "ค่าคอม (฿)",   v: totalComm.toLocaleString(), c: "#C49B1E", i: "💰" },
        ].map(k => (
          <Card key={k.l} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 22, marginBottom: 4 }}>{k.i}</div>
            <div style={{ fontSize: 24, fontWeight: 900, color: k.c }}>{k.v}</div>
            <div style={{ fontSize: 11, color: "#64748B", marginTop: 4 }}>{k.l}</div>
          </Card>
        ))}
      </div>

      {/* Progress bar */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>💸 Progress → 1,000,000 บาท/เดือน</div>
          <div style={{ fontWeight: 900, color: "#C49B1E", fontSize: 18 }}>฿{totalComm.toLocaleString()}</div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 999, height: 14, overflow: "hidden" }}>
          <div style={{ background: "linear-gradient(90deg,#C0392B,#F59E0B)", height: "100%", width: `${pct}%`, borderRadius: 999, transition: "width 0.6s" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#64748B", marginTop: 6 }}>
          <span>{pct}% ของเป้า</span><span>เป้า: ฿1,000,000</span>
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Team leaderboard */}
        <Card>
          <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 14 }}>🏆 ผลงานทีม</div>
          {Object.entries(byMember).sort((a, b) => b[1].comm - a[1].comm).map(([name, d]) => (
            <div key={name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{name}</div>
                <div style={{ fontSize: 11, color: "#64748B" }}>{d.clips} คลิป · {d.orders} orders</div>
              </div>
              <div style={{ fontWeight: 900, color: "#C49B1E" }}>฿{d.comm.toLocaleString()}</div>
            </div>
          ))}
          {Object.keys(byMember).length === 0 && <EmptyState icon="👥" text="ใส่ค่าคอมใน Tracker เพื่อดูผลงานทีม" />}
        </Card>

        {/* Top clips */}
        <Card>
          <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 14 }}>🔥 คลิปทำเงินสูงสุด</div>
          {topClips.map((c, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>#{i + 1} {c.product_name}</div>
                <div style={{ fontSize: 11, color: "#64748B" }}>{c.day} · {c.assignee} · {c.views || 0} views</div>
              </div>
              <div style={{ fontWeight: 900, color: "#C49B1E" }}>฿{Number(c.commission_thb).toLocaleString()}</div>
            </div>
          ))}
          {topClips.length === 0 && <EmptyState icon="🎬" text="ยังไม่มีคลิปที่มีค่าคอม" />}
        </Card>
      </div>
    </div>
  );
}

// ============================================================
// PRODUCTS
// ============================================================
function Products({ products, setProducts }) {
  const empty = { name: "", price: "", key_feature: "", features: "", target: "", problem: "", category: "", campaign: "", is_hero: false };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const add = async () => {
    if (!form.name.trim()) return alert("ใส่ชื่อสินค้าด้วยนะครับ!");
    setSaving(true);
    try {
      const result = await db.insert("products", { ...form, week_start: new Date().toISOString().split("T")[0] });
      setProducts(p => [result, ...p]);
      setForm(empty);
    } catch (e) { alert("Error: " + e.message); }
    setSaving(false);
  };

  const setHero = async (id) => {
    // อัปเดต local state ก่อน
    setProducts(p => p.map(x => ({ ...x, is_hero: x.id === id })));
    // อัปเดต DB ทีละตัว
    try {
      await Promise.all(products.map(p => db.update("products", p.id, { is_hero: p.id === id })));
    } catch (e) { alert("Error: " + e.message); }
  };

  const remove = async (id) => {
    if (!window.confirm("ลบสินค้านี้?")) return;
    setProducts(p => p.filter(x => x.id !== id));
    try { await db.delete("products", id); }
    catch (e) { alert("Error: " + e.message); }
  };

  return (
    <div className="fade-in" style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 20 }}>
      <Card>
        <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 16, color: "#E85D24" }}>+ เพิ่มสินค้า</div>
        <Inp label="ชื่อสินค้า *" value={form.name} onChange={v => setForm(p => ({ ...p, name: v }))} placeholder="เช่น เซรั่มหน้าใส Strawberry" />
        <Inp label="ราคา" value={form.price} onChange={v => setForm(p => ({ ...p, price: v }))} placeholder="เช่น 299 บาท (ปกติ 599)" />
        <Inp label="จุดเด่นหลัก (1 ข้อ)" value={form.key_feature} onChange={v => setForm(p => ({ ...p, key_feature: v }))} placeholder="เช่น ลดรอยสิวใน 7 วัน" />
        <Inp label="จุดเด่นเพิ่มเติม" value={form.features} onChange={v => setForm(p => ({ ...p, features: v }))} placeholder="คั่นด้วยจุลภาค" as="textarea" rows={2} />
        <Inp label="กลุ่มเป้าหมาย" value={form.target} onChange={v => setForm(p => ({ ...p, target: v }))} placeholder="เช่น สาวออฟฟิศ 22-35 ปี" />
        <Inp label="ปัญหาที่แก้ได้" value={form.problem} onChange={v => setForm(p => ({ ...p, problem: v }))} placeholder="เช่น สิวอุดตัน หน้ามัน" />
        <Inp label="หมวดหมู่" value={form.category} onChange={v => setForm(p => ({ ...p, category: v }))} placeholder="เช่น บิวตี้, ของใช้ในบ้าน" />
        <Inp label="แคมเปญ" value={form.campaign} onChange={v => setForm(p => ({ ...p, campaign: v }))} placeholder="เช่น Flash Sale, 5.5" />
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 14 }}>
          <input type="checkbox" id="hero" checked={form.is_hero} onChange={e => setForm(p => ({ ...p, is_hero: e.target.checked }))} />
          <label htmlFor="hero" style={{ color: "#C49B1E", fontWeight: 700, fontSize: 13 }}>⭐ Hero Product (60% ของคลิป)</label>
        </div>
        <Btn onClick={add} disabled={saving}>{saving ? <><Spin /> บันทึก...</> : "+ เพิ่มสินค้า"}</Btn>
      </Card>

      <div>
        <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 14, color: "#64748B" }}>คิวสินค้า ({products.length})</div>
        {products.length === 0 && <EmptyState icon="📦" text="ยังไม่มีสินค้า — เพิ่มสินค้าแรกได้เลยครับ" />}
        {products.map((p, i) => (
          <Card key={p.id || i} style={{ marginBottom: 10, borderColor: (p.is_hero === true || p.is_hero === "TRUE") ? "#E85D2440" : "rgba(255,255,255,0.09)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                  <span style={{ fontWeight: 800, fontSize: 14 }}>#{i + 1} {p.name}</span>
                  {(p.is_hero === true || p.is_hero === "TRUE") && <Tag color="#E85D24">⭐ HERO</Tag>}
                  {p.category && <Tag color="#7C5CBF">{p.category}</Tag>}
                </div>
                {p.price && <div style={{ color: "#1A8F6A", fontSize: 12, fontWeight: 700 }}>฿ {p.price}</div>}
                {p.key_feature && <div style={{ color: "#94A3B8", fontSize: 12 }}>✅ {p.key_feature}</div>}
                {p.target && <div style={{ color: "#64748B", fontSize: 11 }}>👥 {p.target}</div>}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {!(p.is_hero === true || p.is_hero === "TRUE") && (
                  <Btn variant="ghost" onClick={() => setHero(p.id)} style={{ fontSize: 11, padding: "5px 10px" }}>⭐ Hero</Btn>
                )}
                <Btn variant="danger" onClick={() => remove(p.id)} style={{ fontSize: 11, padding: "5px 10px" }}>✕</Btn>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// CALENDAR
// ============================================================
function CalendarTab({ products, teamMembers, clips, setClips }) {
  const [clipsPerDay, setClipsPerDay] = useState(5);
  const [calendar, setCalendar] = useState([]);
  const [saving, setSaving] = useState(false);

  const generate = () => {
    if (!products.length) return alert("เพิ่มสินค้าก่อนนะครับ!");
    setCalendar(generateCalendar(products, clipsPerDay, teamMembers));
  };

  const exportToDB = async () => {
    setSaving(true);
    const rows = calendar.flatMap(d => d.clips);
    try {
      const result = await db.insertMany("clips", rows);
      setClips(p => [...result, ...p]);
      alert(`✅ Export ${result.length} คลิปไป Google Sheets แล้วครับ!`);
      setCalendar([]);
    } catch (e) { alert("Error: " + e.message); }
    setSaving(false);
  };

  const hero = products.find(p => p.is_hero === true || p.is_hero === "TRUE");
  const heroN = Math.round(clipsPerDay * 0.6);

  return (
    <div className="fade-in">
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 16, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 11, color: "#94A3B8", fontWeight: 700, marginBottom: 6 }}>คลิปต่อวัน</div>
            <div style={{ display: "flex", gap: 8 }}>
              {[3, 5, 7, 10].map(n => (
                <Btn key={n} variant={clipsPerDay === n ? "primary" : "ghost"} onClick={() => setClipsPerDay(n)} style={{ padding: "7px 14px" }}>{n}</Btn>
              ))}
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: "#94A3B8", fontWeight: 700, marginBottom: 6 }}>สัดส่วน (สลับฟันปลา)</div>
            <div style={{ display: "flex", gap: 8 }}>
              <Tag color="#E85D24">Hero: {heroN} คลิป {hero ? `(${hero.name})` : "(ยังไม่ได้เลือก)"}</Tag>
              <Tag color="#7C5CBF">Support: {clipsPerDay - heroN} คลิป</Tag>
            </div>
          </div>
          <Btn onClick={generate} style={{ flexShrink: 0 }}>⚡ Generate</Btn>
          {calendar.length > 0 && (
            <Btn variant="success" onClick={exportToDB} disabled={saving} style={{ flexShrink: 0 }}>
              {saving ? <><Spin /> บันทึก...</> : "📊 Save → Google Sheets"}
            </Btn>
          )}
        </div>
      </Card>

      {calendar.length === 0 && <EmptyState icon="📅" text="กด Generate เพื่อสร้างตาราง 7 วัน" />}
      {calendar.map((d, di) => (
        <Card key={di} style={{ marginBottom: 12 }}>
          <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 12 }}>📅 {d.day} ({d.clips.length} คลิป)</div>
          {d.clips.map((c, ci) => {
            const t = CLIP_TYPES.find(x => x.id === c.clip_type) || CLIP_TYPES[0];
            return (
              <div key={ci} style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 12px", borderRadius: 8, marginBottom: 6, background: c.clip_role === "hero" ? "rgba(232,93,36,0.07)" : "rgba(255,255,255,0.02)", border: `1px solid ${c.clip_role === "hero" ? "#E85D2428" : "rgba(255,255,255,0.05)"}` }}>
                <span style={{ color: "#475569", fontSize: 11, fontWeight: 700, minWidth: 22 }}>#{ci + 1}</span>
                <Tag color={c.clip_role === "hero" ? "#E85D24" : "#7C5CBF"}>{c.clip_role === "hero" ? "HERO" : "SUPPORT"}</Tag>
                <span style={{ fontWeight: 700, fontSize: 13, flex: 1 }}>{c.product_name}</span>
                <Tag color={t.color}>{t.label}</Tag>
                <span style={{ fontSize: 12, color: "#64748B", minWidth: 80, textAlign: "right" }}>👤 {c.assignee}</span>
              </div>
            );
          })}
        </Card>
      ))}
    </div>
  );
}

// ============================================================
// TRACKER
// ============================================================
function Tracker({ clips, setClips }) {
  const [filter, setFilter] = useState("all");
  const saveTimer = useRef({});

  const update = (id, field, value) => {
    setClips(p => p.map(c => c.id === id ? { ...c, [field]: value } : c));
    // debounce save ไป Google Sheets
    clearTimeout(saveTimer.current[id]);
    saveTimer.current[id] = setTimeout(async () => {
      try { await db.update("clips", id, { [field]: value }); }
      catch (e) { console.error("Save error:", e); }
    }, 1000);
  };

  const del = async (id) => {
    if (!window.confirm("ลบคลิปนี้?")) return;
    setClips(p => p.filter(c => c.id !== id));
    try { await db.delete("clips", id); }
    catch (e) { alert("Error: " + e.message); }
  };

  const filtered = filter === "all" ? clips : clips.filter(c => c.status === filter);
  const totalComm = clips.reduce((s, c) => s + (Number(c.commission_thb) || 0), 0);
  const totalOrders = clips.reduce((s, c) => s + (Number(c.orders) || 0), 0);
  const statusCounts = STATUS_OPTIONS.reduce((a, s) => ({ ...a, [s.id]: clips.filter(c => c.status === s.id).length }), {});

  const inpStyle = { background: "transparent", border: "none", color: "#F1F5F9", fontFamily: "inherit", fontSize: 12, outline: "none" };

  return (
    <div className="fade-in">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 16 }}>
        {[
          { l: "คลิปทั้งหมด", v: clips.length,              c: "#94A3B8" },
          { l: "🔥 Delivery",  v: statusCounts.delivery || 0, c: "#DC2626" },
          { l: "Orders รวม",   v: totalOrders,               c: "#E85D24" },
          { l: "💰 ค่าคอม (฿)", v: totalComm.toLocaleString(), c: "#C49B1E" },
        ].map(s => (
          <Card key={s.l} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: s.c }}>{s.v}</div>
            <div style={{ fontSize: 11, color: "#64748B", marginTop: 4 }}>{s.l}</div>
          </Card>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
        <Btn variant={filter === "all" ? "primary" : "ghost"} onClick={() => setFilter("all")} style={{ fontSize: 11, padding: "6px 11px" }}>ทั้งหมด ({clips.length})</Btn>
        {STATUS_OPTIONS.map(s => (
          <Btn key={s.id} variant={filter === s.id ? "secondary" : "ghost"} onClick={() => setFilter(s.id)} style={{ fontSize: 11, padding: "6px 11px" }}>
            {s.label} {statusCounts[s.id] > 0 ? `(${statusCounts[s.id]})` : ""}
          </Btn>
        ))}
      </div>

      {filtered.length === 0 && <EmptyState icon="🎬" text="ยังไม่มีคลิป — Generate จาก Calendar ก่อนนะครับ" />}

      {filtered.length > 0 && (
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ background: "rgba(255,255,255,0.04)", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                  {["#","สินค้า","วัน","ผู้รับผิดชอบ","ประเภท","Status","Views","Orders","💰 ค่าคอม","Note",""].map(h => (
                    <th key={h} style={{ padding: "10px 12px", textAlign: "left", color: "#64748B", fontWeight: 700, fontSize: 10, whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, i) => {
                  const si = STATUS_OPTIONS.find(s => s.id === c.status) || STATUS_OPTIONS[0];
                  const ti = CLIP_TYPES.find(t => t.id === c.clip_type) || CLIP_TYPES[0];
                  return (
                    <tr key={c.id || i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)" }}>
                      <td style={{ padding: "8px 12px", color: "#475569", fontWeight: 700 }}>{i + 1}</td>
                      <td style={{ padding: "8px 12px" }}>
                        <div style={{ fontWeight: 700, color: "#F1F5F9" }}>{c.product_name}</div>
                        {(c.clip_role === "hero") && <span style={{ fontSize: 10, color: "#E85D24", fontWeight: 700 }}>⭐HERO</span>}
                      </td>
                      <td style={{ padding: "8px 12px", color: "#94A3B8", whiteSpace: "nowrap" }}>{c.day}</td>
                      <td style={{ padding: "8px 12px" }}>
                        <input value={c.assignee || ""} onChange={e => update(c.id, "assignee", e.target.value)} style={{ ...inpStyle, width: 72 }} />
                      </td>
                      <td style={{ padding: "8px 12px" }}><Tag color={ti.color} style={{ fontSize: 10 }}>{ti.label.split(" ")[0]}</Tag></td>
                      <td style={{ padding: "8px 12px" }}>
                        <select value={c.status} onChange={e => update(c.id, "status", e.target.value)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: 6, padding: "3px 7px", color: si.color, fontFamily: "inherit", fontSize: 11, cursor: "pointer" }}>
                          {STATUS_OPTIONS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: "8px 12px" }}>
                        <input value={c.views || ""} onChange={e => update(c.id, "views", e.target.value)} placeholder="0" style={{ ...inpStyle, width: 55, textAlign: "right", color: "#94A3B8" }} />
                      </td>
                      <td style={{ padding: "8px 12px" }}>
                        <input value={c.orders || ""} onChange={e => update(c.id, "orders", e.target.value)} placeholder="0" style={{ ...inpStyle, width: 45, textAlign: "right", color: "#1A8F6A", fontWeight: 700 }} />
                      </td>
                      <td style={{ padding: "8px 12px" }}>
                        <input value={c.commission_thb || ""} onChange={e => update(c.id, "commission_thb", e.target.value)} placeholder="0" style={{ ...inpStyle, width: 72, textAlign: "right", color: "#C49B1E", fontWeight: 900, fontSize: 13 }} />
                      </td>
                      <td style={{ padding: "8px 12px" }}>
                        <input value={c.note || ""} onChange={e => update(c.id, "note", e.target.value)} placeholder="โน้ต..." style={{ ...inpStyle, width: 110, color: "#64748B" }} />
                      </td>
                      <td style={{ padding: "8px 12px" }}>
                        <button onClick={() => del(c.id)} style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: 15 }}>✕</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// SCRIPTS (Gemini)
// ============================================================
function Scripts({ products, channelCI, geminiKey }) {
  const [sel, setSel] = useState("");
  const [clipType, setClipType] = useState("live_talk");
  const [hookIdx, setHookIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [saved, setSaved] = useState([]);

  const product = products.find(p => String(p.id) === String(sel));

  const gen = async () => {
    if (!product) return alert("เลือกสินค้าก่อนนะครับ!");
    setLoading(true); setResult(null);
    const hook = HOOK_FORMULAS[hookIdx % HOOK_FORMULAS.length]
      .replace("[ปัญหา]", product.problem || "ปัญหาที่พบบ่อย")
      .replace("[สินค้า]", product.name)
      .replace("[กลุ่มเป้าหมาย]", product.target || "ทุกคน")
      .replace("[ปัญหาที่ซ่อนอยู่]", product.problem || "ปัญหา")
      .replace("[ทำสิ่งเดิม]", "ใช้ของเดิม");

    const prompt = `คุณเป็น Content Creator ผู้เชี่ยวชาญ TikTok AFF Marketing ไทย
ช่อง: ${channelCI.name || "อยู่นี่ครับ"} | Tone: ${channelCI.tone || "เป็นกันเอง ตลก สไตล์ออฟฟิศ"}
ตัวตน: ${channelCI.persona || "ทีมออฟฟิศคัดของดี ไม่อวย คัดจริง"}

สร้างสคริปต์คลิป${clipType === "voiceover" ? "พากย์เสียง" : "พูดสด"} 15-30 วิ:
สินค้า: ${product.name} | ราคา: ${product.price || "ราคาพิเศษ"}
จุดเด่น: ${product.key_feature || ""} | กลุ่มเป้าหมาย: ${product.target || ""} | ปัญหา: ${product.problem || ""}
Hook แนว: "${hook}"

ตอบ JSON เท่านั้น ห้าม backtick:
{"hook":"ประโยคหยุดคนดู max 15 คำ","script":"[HOOK] xxx\\n[PROBLEM] xxx\\n[SOLUTION] xxx\\n[CTA] xxx","voiceover_version":"สคริปต์สั้นสำหรับพากย์","filming_tips":["tip1","tip2","tip3"],"hashtags":["#tag1","#tag2","#tag3","#tag4","#tag5"],"cta":"ประโยค CTA"}`;

    try { const r = await callGemini(prompt, geminiKey); setResult(r); }
    catch (e) { alert(e.message); }
    setLoading(false);
  };

  return (
    <div className="fade-in" style={{ display: "grid", gridTemplateColumns: "310px 1fr", gap: 20 }}>
      <div>
        <Card style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 14, color: "#E85D24" }}>⚙️ ตั้งค่า Script</div>

          <div style={{ fontSize: 11, color: "#94A3B8", fontWeight: 700, marginBottom: 6 }}>เลือกสินค้า</div>
          <select value={sel} onChange={e => setSel(e.target.value)} style={{ width: "100%", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.11)", borderRadius: 9, padding: "9px 13px", color: "#F1F5F9", fontSize: 14, marginBottom: 14, cursor: "pointer" }}>
            <option value="">-- เลือกสินค้า --</option>
            {products.map(p => <option key={p.id} value={p.id}>{(p.is_hero === true || p.is_hero === "TRUE") ? "⭐ " : ""}{p.name}</option>)}
          </select>

          <div style={{ fontSize: 11, color: "#94A3B8", fontWeight: 700, marginBottom: 6 }}>รูปแบบ</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 14 }}>
            {[{ id: "live_talk", l: "🎤 พูดสดบอกโปร" }, { id: "voiceover", l: "🎙️ พากย์เสียง" }].map(t => (
              <Btn key={t.id} variant={clipType === t.id ? "primary" : "secondary"} onClick={() => setClipType(t.id)} style={{ textAlign: "left", fontSize: 12 }}>{t.l}</Btn>
            ))}
          </div>

          <div style={{ fontSize: 11, color: "#94A3B8", fontWeight: 700, marginBottom: 6 }}>Hook Formula</div>
          {HOOK_FORMULAS.map((h, i) => (
            <div key={i} onClick={() => setHookIdx(i)} style={{ background: hookIdx === i ? "rgba(232,93,36,0.1)" : "rgba(255,255,255,0.02)", border: `1px solid ${hookIdx === i ? "#E85D2435" : "rgba(255,255,255,0.05)"}`, borderRadius: 7, padding: "7px 10px", cursor: "pointer", fontSize: 11, color: hookIdx === i ? "#E85D24" : "#64748B", marginBottom: 6 }}>
              {h.substring(0, 60)}...
            </div>
          ))}
          <Btn onClick={gen} disabled={loading} style={{ width: "100%", marginTop: 6 }}>
            {loading ? <><Spin /> Generate...</> : "✨ Generate Script"}
          </Btn>

          {!geminiKey && (
            <div style={{ marginTop: 10, fontSize: 11, color: "#EF4444", background: "rgba(239,68,68,0.08)", border: "1px solid #EF444433", borderRadius: 8, padding: "8px 10px" }}>
              ⚠️ ยังไม่มี Gemini Key — ไปใส่ใน Settings ก่อนนะครับ
            </div>
          )}
        </Card>
      </div>

      <div>
        {!result && !loading && <EmptyState icon="✍️" text="เลือกสินค้าแล้วกด Generate Script" />}
        {loading && (
          <Card style={{ textAlign: "center", padding: 70 }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>⚡</div>
            <div style={{ color: "#E85D24", fontWeight: 700 }}>Gemini กำลังเขียน Script...</div>
          </Card>
        )}
        {result && (
          <Card style={{ borderColor: "#E85D2435" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontWeight: 800, fontSize: 15, color: "#E85D24" }}>🎬 {product?.name}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <Btn variant="success" onClick={() => { setSaved(p => [{ ...result, product: product?.name }, ...p]); alert("✅ บันทึกแล้ว!"); }} style={{ fontSize: 11 }}>💾 บันทึก</Btn>
                <Btn variant="secondary" onClick={gen} style={{ fontSize: 11 }}>🔄 ใหม่</Btn>
              </div>
            </div>

            <div style={{ background: "rgba(232,93,36,0.07)", border: "1px solid #E85D2428", borderRadius: 10, padding: 14, marginBottom: 14 }}>
              <div style={{ fontSize: 10, color: "#E85D24", fontWeight: 700, marginBottom: 5 }}>🪝 HOOK (3 วินาทีแรก)</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#F1F5F9", lineHeight: 1.4 }}>{result.hook}</div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 10, color: "#94A3B8", fontWeight: 700, marginBottom: 6 }}>📝 Script เต็ม</div>
              <pre style={{ fontFamily: "inherit", fontSize: 13, color: "#CBD5E1", whiteSpace: "pre-wrap", lineHeight: 1.7, margin: 0 }}>{result.script}</pre>
            </div>

            {result.voiceover_version && (
              <div style={{ background: "rgba(124,92,191,0.07)", border: "1px solid #7C5CBF28", borderRadius: 10, padding: 12, marginBottom: 14 }}>
                <div style={{ fontSize: 10, color: "#7C5CBF", fontWeight: 700, marginBottom: 5 }}>🎙️ เวอร์ชันพากย์เสียง</div>
                <div style={{ fontSize: 13, color: "#CBD5E1", lineHeight: 1.6 }}>{result.voiceover_version}</div>
              </div>
            )}

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 10, color: "#94A3B8", fontWeight: 700, marginBottom: 6 }}>📸 เทคนิคถ่าย</div>
              {(result.filming_tips || []).map((t, i) => (
                <div key={i} style={{ display: "flex", gap: 7, marginBottom: 5, fontSize: 13, color: "#CBD5E1" }}>
                  <span style={{ color: "#1A8F6A", fontWeight: 700 }}>{i + 1}.</span>{t}
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 10, color: "#94A3B8", fontWeight: 700, marginBottom: 6 }}>📣 CTA</div>
              <div style={{ fontSize: 14, color: "#C49B1E", fontWeight: 700 }}>{result.cta}</div>
            </div>

            <div>
              <div style={{ fontSize: 10, color: "#94A3B8", fontWeight: 700, marginBottom: 6 }}>🏷️ Hashtag (5 ตัว)</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                {(result.hashtags || []).map((h, i) => <Tag key={i} color="#1A8F6A">{h}</Tag>)}
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

// ============================================================
// SETTINGS
// ============================================================
function Settings({ geminiKey, setGeminiKey, channelCI, setChannelCI, teamMembers, setTeamMembers }) {
  const [key, setKey] = useState(geminiKey);
  const updCI = (f, v) => setChannelCI(p => ({ ...p, [f]: v }));
  const addMember = () => setTeamMembers(p => [...p, { id: Date.now(), name: "ชื่อ", role: "Creator", note: "" }]);
  const updM = (id, f, v) => setTeamMembers(p => p.map(m => m.id === id ? { ...m, [f]: v } : m));
  const delM = (id) => setTeamMembers(p => p.filter(m => m.id !== id));

  const saveKey = () => {
    setGeminiKey(key);
    localStorage.setItem(GEMINI_KEY_STORAGE, key);
    alert("✅ บันทึก Gemini Key แล้วครับ!");
  };

  const inpStyle = { width: "100%", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.11)", borderRadius: 9, padding: "9px 13px", color: "#F1F5F9", fontSize: 14, outline: "none" };

  return (
    <div className="fade-in" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
      <div>
        {/* Gemini */}
        <Card style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4, color: "#C49B1E" }}>✨ Gemini API Key</div>
          <div style={{ fontSize: 11, color: "#64748B", marginBottom: 12 }}>
            ฟรีที่ <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" style={{ color: "#C49B1E" }}>aistudio.google.com</a> → Get API Key
          </div>
          <Inp label="Gemini API Key" type="password" value={key} onChange={setKey} placeholder="AIzaSy..." />
          <Btn variant="warn" onClick={saveKey}>💾 บันทึก Key</Btn>
          {geminiKey && <span style={{ marginLeft: 10 }}><Tag color="#C49B1E">✅ มี Key แล้ว</Tag></span>}
        </Card>

        {/* Channel CI */}
        <Card>
          <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 14, color: "#C49B1E" }}>🎭 Channel Identity</div>
          <Inp label="ชื่อช่อง" value={channelCI.name} onChange={v => updCI("name", v)} placeholder="เช่น อยู่นี่ครับ" />
          <Inp label="Niche" value={channelCI.niche} onChange={v => updCI("niche", v)} placeholder="เช่น บิวตี้, ของใช้ทั่วไป" />
          <Inp label="Tone of Voice" value={channelCI.tone} onChange={v => updCI("tone", v)} placeholder="เช่น เป็นกันเอง ตลก สไตล์ออฟฟิศ" />
          <Inp label="Persona" value={channelCI.persona} onChange={v => updCI("persona", v)} placeholder="เช่น ทีมออฟฟิศคัดของดี ไม่อวย" as="textarea" rows={2} />
          <Inp label="Do NOT" value={channelCI.doNot} onChange={v => updCI("doNot", v)} placeholder="เช่น ห้ามอวยเกินจริง" as="textarea" rows={2} />
        </Card>
      </div>

      <div>
        {/* Team */}
        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#1A8F6A" }}>👥 ทีม ({teamMembers.length} คน)</div>
            <Btn variant="success" onClick={addMember} style={{ fontSize: 11, padding: "6px 12px" }}>+ เพิ่ม</Btn>
          </div>
          {teamMembers.map(m => (
            <div key={m.id} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 10, padding: 12, marginBottom: 8 }}>
              <div style={{ display: "flex", gap: 8, marginBottom: 7 }}>
                <input value={m.name} onChange={e => updM(m.id, "name", e.target.value)} style={{ ...inpStyle, flex: 1, fontWeight: 700, fontSize: 13 }} placeholder="ชื่อ" />
                <select value={m.role} onChange={e => updM(m.id, "role", e.target.value)} style={{ ...inpStyle, width: 110, cursor: "pointer" }}>
                  {["Creator","Cameraman","Editor","Ops","Analyst"].map(r => <option key={r}>{r}</option>)}
                </select>
                <button onClick={() => delM(m.id)} style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: 18 }}>✕</button>
              </div>
              <textarea value={m.note} onChange={e => updM(m.id, "note", e.target.value)} placeholder="ความถนัด / หมายเหตุ" rows={1} style={{ ...inpStyle, resize: "vertical", fontSize: 11, color: "#94A3B8" }} />
            </div>
          ))}
        </Card>

        {/* Rules */}
        <Card style={{ marginTop: 14 }}>
          <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 12, color: "#64748B" }}>📌 กฎ AFF ที่ต้องจำ</div>
          {[
            "🎯 Hero Product 60% ของคลิปต่อวัน",
            "🔀 ห้ามลงสินค้าตัวเดียวกันติดๆ กัน (สลับฟันปลา)",
            "⏱️ ความยาวคลิป 15-30 วินาที เท่านั้น",
            "🏷️ Hashtag สูงสุด 5 ตัว ห้ามใส่ที่ไม่เกี่ยวข้อง",
            "🔥 คลิปแมสให้ขยี้ทันที + ดึงสินค้าประเภทเดียวกัน",
            "👻 ปลุกผีคลิปเก่าทุกสิ้นเดือน (ตอบคอมเมนต์)",
          ].map((r, i) => (
            <div key={i} style={{ fontSize: 12, color: "#64748B", padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>{r}</div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [products, setProducts] = useState([]);
  const [clips, setClips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [geminiKey, setGeminiKey] = useState(() => localStorage.getItem(GEMINI_KEY_STORAGE) || "");
  const [teamMembers, setTeamMembers] = useState([
    { id: 1, name: "แนน", role: "Creator", note: "พูดสดเก่ง" },
    { id: 2, name: "มิ้ว", role: "Cameraman", note: "ถ่ายสวย" },
  ]);
  const [channelCI, setChannelCI] = useState({
    name: "อยู่นี่ครับ",
    niche: "บิวตี้ ของใช้ทั่วไป สินค้าออฟฟิศ",
    tone: "เป็นกันเอง ตลก สไตล์ออฟฟิศ ตรงประเด็น",
    persona: "ทีมออฟฟิศที่คัดของดี ไม่อวย คัดจริง ไม่ดีไม่เอามา",
    doNot: "ห้ามอวยเกินจริง ห้ามด่าคู่แข่ง",
  });

  // Load data from Google Sheets
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [p, c] = await Promise.all([db.read("products"), db.read("clips")]);
        setProducts(Array.isArray(p) ? p : []);
        setClips(Array.isArray(c) ? c : []);
      } catch (e) {
        console.error("Load error:", e);
      }
      setLoading(false);
    })();
  }, []);

  const totalComm = clips.reduce((s, c) => s + (Number(c.commission_thb) || 0), 0);
  const delivery = clips.filter(c => c.status === "delivery").length;

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* Header */}
      <div style={{ background: "rgba(192,57,43,0.08)", borderBottom: "1px solid rgba(255,255,255,0.07)", padding: "14px 28px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ background: "linear-gradient(135deg,#C0392B,#E74C3C)", borderRadius: "50%", width: 42, height: 42, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 900, color: "#F9C74F", letterSpacing: -0.5, border: "2px solid #F9C74F44", textAlign: "center", lineHeight: 1.1, flexShrink: 0 }}>UNii<br />KŪB</div>
          <div>
            <div style={{ fontWeight: 900, fontSize: 17, letterSpacing: -0.5 }}>ทีม อยู่นี่ครับ คอมพานี</div>
            <div style={{ fontSize: 10, color: "#64748B", fontWeight: 600 }}>@uniikub · AFF Team OS · ของดีคัดมาแล้ว ไม่อวย</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {loading && <Spin />}
          <Tag color="#1A8F6A">{products.length} สินค้า</Tag>
          <Tag color="#E85D24">{clips.length} คลิป</Tag>
          {delivery > 0 && <Tag color="#DC2626">🔥 {delivery} Delivery</Tag>}
          <Tag color="#C49B1E">฿{totalComm.toLocaleString()}</Tag>
          <Tag color="#1A8F6A">✅ Google Sheets</Tag>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid rgba(255,255,255,0.07)", padding: "0 28px", background: "rgba(0,0,0,0.15)" }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} style={{ background: "transparent", border: "none", borderBottom: activeTab === t.id ? "2px solid #C0392B" : "2px solid transparent", color: activeTab === t.id ? "#E74C3C" : "#64748B", fontFamily: "inherit", fontSize: 13, fontWeight: 700, padding: "13px 18px", cursor: "pointer", marginBottom: -1, transition: "all 0.15s" }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ padding: "24px 28px", maxWidth: 1380, margin: "0 auto" }}>
        {activeTab === "dashboard" && <Dashboard clips={clips} products={products} />}
        {activeTab === "products"  && <Products products={products} setProducts={setProducts} />}
        {activeTab === "calendar"  && <CalendarTab products={products} teamMembers={teamMembers} clips={clips} setClips={setClips} />}
        {activeTab === "tracker"   && <Tracker clips={clips} setClips={setClips} />}
        {activeTab === "scripts"   && <Scripts products={products} channelCI={channelCI} geminiKey={geminiKey} />}
        {activeTab === "settings"  && <Settings geminiKey={geminiKey} setGeminiKey={setGeminiKey} channelCI={channelCI} setChannelCI={setChannelCI} teamMembers={teamMembers} setTeamMembers={setTeamMembers} />}
      </div>
    </div>
  );
}
