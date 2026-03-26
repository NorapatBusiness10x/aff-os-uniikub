# AFF OS — ทีม อยู่นี่ครับ คอมพานี
## วิธี Deploy บน Vercel (ทำครั้งเดียว)

### ขั้นตอนที่ 1 — เตรียมโปรเจค
```bash
# วางโฟลเดอร์ aff-os ไว้ที่ G:\My Drive\PAJARA\ หรือที่ไหนก็ได้
# เปิด Claude Code แล้ว cd เข้าโฟลเดอร์

cd "G:\My Drive\PAJARA\aff-os"
npm install
npm run dev
```
เปิด http://localhost:5173 ดูก่อนว่าใช้ได้ ✅

### ขั้นตอนที่ 2 — Push ขึ้น GitHub
```bash
git init
git add .
git commit -m "AFF OS v1 — อยู่นี่ครับ"
```
- ไป github.com → New Repository → ชื่อ `aff-os-uniikub`
- Copy คำสั่ง push ที่ GitHub ให้มา รันใน terminal

### ขั้นตอนที่ 3 — Deploy บน Vercel (ฟรี)
1. ไป vercel.com → Sign in ด้วย GitHub
2. New Project → Import `aff-os-uniikub`
3. Framework: Vite (auto-detect)
4. กด Deploy
5. ได้ URL เช่น `https://aff-os-uniikub.vercel.app`

### ขั้นตอนที่ 4 — แชร์ให้ทีม
- แชร์ URL ให้ทีมเข้าใช้ได้เลย
- ข้อมูลเก็บใน Google Sheets ของพัท
- ใส่ Gemini Key ใน Tab Settings

---
## ไฟล์สำคัญ
- `src/gas.js` — Google Sheets API URL (เปลี่ยน URL ได้ที่นี่)
- `src/App.jsx` — Main App
- `src/ui.jsx` — UI Components
