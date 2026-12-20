const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const FAYL = path.join(__dirname, "data.json");
const PORT = 3000;

app.use(cors());            // boshqa manzildagi (masalan :5500) frontend'ga ruxsat
app.use(express.json());    // so'rov tanasidagi JSON'ni req.body ga aylantiradi

const oqi = () => JSON.parse(fs.readFileSync(FAYL, "utf8"));
const yoz = d => fs.writeFileSync(FAYL, JSON.stringify(d, null, 2));

// Kiritilgan ma'lumotni tekshiradi: xato matni yoki null qaytaradi
function tekshir(b) {
  if (!b || typeof b !== "object") return "So'rov tanasi bo'sh yoki noto'g'ri";
  if (typeof b.nomi !== "string" || b.nomi.trim() === "") return "nomi majburiy";
  if (typeof b.kategoriya !== "string" || b.kategoriya.trim() === "") return "kategoriya majburiy";
  if (typeof b.narx !== "number" || !(b.narx > 0)) return "narx musbat son bo'lishi kerak";
  if (b.mavjud !== undefined && typeof b.mavjud !== "boolean") return "mavjud true yoki false bo'lishi kerak";
  if (b.teglar !== undefined && !Array.isArray(b.teglar)) return "teglar massiv bo'lishi kerak";
  return null;
}
// Faqat ruxsat etilgan maydonlarni olamiz (req.body'ni to'g'ridan-to'g'ri saqlamaymiz)
const tozala = b => ({
  nomi: b.nomi.trim(),
  kategoriya: b.kategoriya.trim(),
  narx: b.narx,
  mavjud: b.mavjud ?? true,
  rasm: typeof b.rasm === "string" ? b.rasm.trim() : "",
  teglar: b.teglar ?? [],
  tavsif: typeof b.tavsif === "string" ? b.tavsif.trim() : ""
});

// 1. Ro'yxat + qidiruv: GET /api/joylar?q=minora
app.get("/api/joylar", (req, res) => {
  const q = (req.query.q || "").toString().trim().toLowerCase();
  const royxat = oqi().filter(m =>
    q === "" ||
    m.nomi.toLowerCase().includes(q) ||
    m.tavsif.toLowerCase().includes(q) ||
    m.teglar.some(t => t.toLowerCase().includes(q))
  );
  res.json(royxat);
});

// 2. Bitta element
app.get("/api/joylar/:id", (req, res) => {
  const m = oqi().find(x => x.id === Number(req.params.id));
  if (!m) return res.status(404).json({ xato: "Topilmadi" });
  res.json(m);
});

// 3. Yaratish
app.post("/api/joylar", (req, res) => {
  const xato = tekshir(req.body);
  if (xato) return res.status(400).json({ xato });
  const d = oqi();
  const yangi = { id: d.reduce((a, m) => Math.max(a, m.id), 0) + 1, ...tozala(req.body) };
  d.push(yangi);
  yoz(d);
  res.status(201).json(yangi);
});

// 4. To'liq yangilash
app.put("/api/joylar/:id", (req, res) => {
  const d = oqi();
  const i = d.findIndex(x => x.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ xato: "Topilmadi" });
  const xato = tekshir(req.body);
  if (xato) return res.status(400).json({ xato });
  d[i] = { id: d[i].id, ...tozala(req.body) };
  yoz(d);
  res.json(d[i]);
});

// 5. O'chirish
app.delete("/api/joylar/:id", (req, res) => {
  const d = oqi();
  const i = d.findIndex(x => x.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ xato: "Topilmadi" });
  const [ochirildi] = d.splice(i, 1);
  yoz(d);
  res.json(ochirildi);
});

// Noto'g'ri JSON yuborilsa 400 qaytaramiz
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ xato: "JSON noto'g'ri" });
  res.status(500).json({ xato: "Server xatosi" });
});

app.listen(PORT, () => console.log(`Server ishga tushdi: http://localhost:${PORT}`));
