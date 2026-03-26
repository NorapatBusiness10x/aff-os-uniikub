// ============================================================
// Shared UI Components — AFF OS
// ============================================================

export function Card({ children, style = {} }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.04)",
      border: "1px solid rgba(255,255,255,0.09)",
      borderRadius: 14,
      padding: "18px 22px",
      ...style,
    }}>{children}</div>
  );
}

export function Btn({ children, onClick, variant = "primary", style = {}, disabled }) {
  const variants = {
    primary:   { background: "linear-gradient(135deg,#C0392B,#E74C3C)", color: "#fff", border: "none" },
    secondary: { background: "rgba(255,255,255,0.07)", color: "#CBD5E1", border: "1px solid rgba(255,255,255,0.11)" },
    success:   { background: "linear-gradient(135deg,#1A8F6A,#16A34A)", color: "#fff", border: "none" },
    ghost:     { background: "transparent", color: "#94A3B8", border: "1px solid rgba(255,255,255,0.08)" },
    warn:      { background: "linear-gradient(135deg,#D97706,#F59E0B)", color: "#fff", border: "none" },
    danger:    { background: "transparent", color: "#EF4444", border: "1px solid #EF444433" },
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        ...(variants[variant] || variants.primary),
        borderRadius: 9, padding: "9px 16px",
        fontSize: 13, fontWeight: 700,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        transition: "all 0.18s",
        ...style,
      }}
    >{children}</button>
  );
}

export function Tag({ color, children, style = {} }) {
  return (
    <span style={{
      background: color + "22", color,
      border: `1px solid ${color}44`,
      borderRadius: 6, padding: "2px 8px",
      fontSize: 11, fontWeight: 700,
      ...style,
    }}>{children}</span>
  );
}

export function Inp({ label, value, onChange, placeholder, type = "text", as, rows }) {
  const base = {
    width: "100%",
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.11)",
    borderRadius: 9, padding: "9px 13px",
    color: "#F1F5F9", fontSize: 14, outline: "none",
    resize: "vertical",
  };
  return (
    <div style={{ marginBottom: 12 }}>
      {label && <div style={{ fontSize: 11, color: "#94A3B8", fontWeight: 700, marginBottom: 5 }}>{label}</div>}
      {as === "textarea"
        ? <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows || 3} style={base} />
        : <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={base} />
      }
    </div>
  );
}

export function Spin() {
  return <span style={{ display: "inline-block", animation: "spin 0.8s linear infinite" }}>⏳</span>;
}

export function EmptyState({ icon = "📭", text }) {
  return (
    <div style={{ textAlign: "center", padding: "50px 20px", color: "#475569" }}>
      <div style={{ fontSize: 36, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 14 }}>{text}</div>
    </div>
  );
}

export const STATUS_OPTIONS = [
  { id: "draft",    label: "Draft",       color: "#6B7280" },
  { id: "filmed",   label: "Filmed",      color: "#2563EB" },
  { id: "posted",   label: "Posted",      color: "#16A34A" },
  { id: "in_queue", label: "In Queue",    color: "#D97706" },
  { id: "learning", label: "Learning",    color: "#7C3AED" },
  { id: "delivery", label: "🔥 Delivery", color: "#DC2626" },
];

export const CLIP_TYPES = [
  { id: "live_talk", label: "🎤 พูดสด",        color: "#E85D24" },
  { id: "voiceover", label: "🎙️ พากย์เสียง",   color: "#7C5CBF" },
  { id: "fun",       label: "🎉 สนุกสนาน",     color: "#1A8F6A" },
  { id: "identity",  label: "✨ สร้างตัวตน",   color: "#C49B1E" },
];

export const DAYS = ["จันทร์","อังคาร","พุธ","พฤหัส","ศุกร์","เสาร์","อาทิตย์"];

export const HOOK_FORMULAS = [
  "คุณเคยมีปัญหา[ปัญหา]ไหม? จนกระทั่งเจอ[สินค้า]",
  "หลายคนไม่รู้ว่า[ปัญหาที่ซ่อนอยู่] แต่เราแก้ได้ด้วย[สินค้า]",
  "ทำไม[กลุ่มเป้าหมาย]ถึงหันมาใช้[สินค้า]กันเยอะขึ้น?",
  "ถ้าคุณยัง[ทำสิ่งเดิม]อยู่ คุณกำลังเสียเงินโดยเปล่าประโยชน์",
];
