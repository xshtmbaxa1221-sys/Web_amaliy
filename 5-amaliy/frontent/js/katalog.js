// js/katalog.js — ma'lumotlar endi o'z REST API'dan keladi
const API = "http://localhost:3000/api/joylar";

const konteyner = document.querySelector("#konteyner");
const soni = document.querySelector("#soni");
const boshXabar = document.querySelector("#bosh-xabar");
const qidiruv = document.querySelector("#qidiruv");
const kategoriya = document.querySelector("#kategoriya");
const saralash = document.querySelector("#saralash");
const holat = document.querySelector("#holat");
const qoshForma = document.querySelector("#qosh-forma");
const qoshXabar = document.querySelector("#qosh-xabar");
const qoshTugma = document.querySelector("#qosh-tugma");

let joylar = []; // serverdan kelgan ro'yxat

/* ---- Serverdan o'qish ---- */
async function yukla() {
  holat.textContent = "Yuklanmoqda...";
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error("Server xatosi (kod " + res.status + ")");
    joylar = await res.json();
    holat.textContent = "";
  } catch (xato) {
    joylar = [];
    holat.textContent = xato instanceof TypeError
      ? "Server bilan aloqa yo'q. backend papkasida «node server.js» ni ishga tushiring."
      : "Xatolik: " + xato.message;
  }
  statistikaniChiqar();
  turkumlarniYangila();
  yangila();
}

/* ---- Statistika (reduce, find, map) ---- */
function statistikaniChiqar() {
  const blok = document.querySelector("#statistika");
  if (joylar.length === 0) {
    blok.replaceChildren();
    return;
  }
  const jami = joylar.length;
  const ortacha = joylar.reduce((s, m) => s + m.narx, 0) / jami;
  const maxNarx = joylar.reduce((a, m) => Math.max(a, m.narx), 0);
  const engQimmat = joylar.find(m => m.narx === maxNarx);
  const qatorlar = [
    ["Jami joylar", jami],
    ["O'rtacha narx", narxMatni(Math.round(ortacha))],
    ["Eng qimmat", engQimmat.nomi]
  ];
  blok.replaceChildren(...qatorlar.map(([nom, qiymat]) => {
    const d = document.createElement("div");
    const b = document.createElement("strong");
    b.textContent = qiymat;
    const s = document.createElement("span");
    s.textContent = nom;
    d.append(b, s);
    return d;
  }));
}

function turkumlarniYangila() {
  const tanlangan = kategoriya.value;
  const hammasi = kategoriya.options[0];
  const variantlar = [...new Set(joylar.map(m => m.kategoriya))].map(k => {
    const o = document.createElement("option");
    o.value = k;
    o.textContent = k;
    return o;
  });
  kategoriya.replaceChildren(hammasi, ...variantlar);
  kategoriya.value = variantlar.some(o => o.value === tanlangan) ? tanlangan : "hammasi";
}

/* ---- Kartalar ---- */
function rasmYoq(nom) {
  const joy = document.createElement("div");
  joy.className = "rasm-yoq";
  joy.textContent = nom.charAt(0);
  return joy;
}

function tugmaYarat(amal, matn) {
  const t = document.createElement("button");
  t.type = "button";
  t.dataset.amal = amal;
  t.textContent = matn;
  return t;
}

function sevimliTugmaMatni(tugma, id) {
  const tanlangan = sevimlimi(id);
  tugma.textContent = tanlangan ? "Sevimlidan olib tashlash" : "Sevimliga qo'shish";
  tugma.setAttribute("aria-pressed", tanlangan);
}

function kartaYarat(m) {
  const karta = document.createElement("article");
  karta.className = "karta";
  karta.dataset.id = m.id;

  let rasm;
  if (m.rasm) {
    rasm = document.createElement("img");
    rasm.src = m.rasm;
    rasm.alt = m.nomi;
    rasm.loading = "lazy";
  } else {
    rasm = rasmYoq(m.nomi);
  }

  const h3 = document.createElement("h3");
  h3.textContent = m.nomi;
  const kat = document.createElement("p");
  kat.className = "kat";
  kat.textContent = m.kategoriya + (m.mavjud ? "" : " · hozir mavjud emas");
  const narx = document.createElement("p");
  narx.className = "narx";
  narx.textContent = narxMatni(m.narx);

  const sev = tugmaYarat("sevimli", "");
  sevimliTugmaMatni(sev, m.id);
  const tugmalar = document.createElement("div");
  tugmalar.className = "tugmalar";
  tugmalar.append(tugmaYarat("batafsil", "Batafsil"), sev, tugmaYarat("ochirish", "O'chirish"));

  karta.append(rasm, h3, kat, narx, tugmalar);
  return karta;
}

function chiqar(royxat) {
  konteyner.replaceChildren(...royxat.map(kartaYarat));
  soni.textContent = royxat.length;
  boshXabar.hidden = royxat.length > 0 || holat.textContent !== "";
}

/* ---- Qidiruv + filtr + saralash ---- */
function yangila() {
  const so = qidiruv.value.trim().toLowerCase();
  const natija = joylar.filter(m =>
    m.nomi.toLowerCase().includes(so) &&
    (kategoriya.value === "hammasi" || m.kategoriya === kategoriya.value)
  );
  if (saralash.value === "narx-osish") natija.sort((a, b) => a.narx - b.narx);
  else if (saralash.value === "narx-kamayish") natija.sort((a, b) => b.narx - a.narx);
  else if (saralash.value === "nom") natija.sort((a, b) => a.nomi.localeCompare(b.nomi, "uz"));
  chiqar(natija);
}
qidiruv.addEventListener("input", yangila);
kategoriya.addEventListener("change", yangila);
saralash.addEventListener("change", yangila);

/* ---- O'chirish: DELETE ---- */
async function ochir(id) {
  const m = joylar.find(x => x.id === id);
  if (!confirm(`«${m.nomi}» o'chirilsinmi?`)) return;
  try {
    const res = await fetch(`${API}/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw new Error(j.xato || "Server xatosi (kod " + res.status + ")");
    }
    await yukla();
  } catch (xato) {
    holat.textContent = xato instanceof TypeError
      ? "Server bilan aloqa yo'q. O'chirib bo'lmadi."
      : "Xatolik: " + xato.message;
  }
}

/* ---- Event delegation: bitta tinglovchi ---- */
konteyner.addEventListener("click", e => {
  const tugma = e.target.closest("button[data-amal]");
  if (!tugma) return;
  const id = Number(tugma.closest(".karta").dataset.id);
  const amal = tugma.dataset.amal;
  if (amal === "batafsil") {
    modalOch(joylar.find(m => m.id === id));
  } else if (amal === "sevimli") {
    sevimliniAlmashtir(id);
    sevimliTugmaMatni(tugma, id);
  } else if (amal === "ochirish") {
    ochir(id);
  }
});
konteyner.addEventListener("error", e => {
  if (e.target.tagName !== "IMG") return;
  e.target.replaceWith(rasmYoq(e.target.alt));
}, true);

/* ---- Qo'shish: POST ---- */
qoshForma.addEventListener("submit", async e => {
  e.preventDefault();
  const f = qoshForma.elements;
  const yangi = {
    nomi: f.nomi.value,
    kategoriya: f.kategoriya.value,
    narx: f.narx.value === "" ? null : Number(f.narx.value),
    rasm: f.rasm.value,
    teglar: f.teglar.value.split(",").map(t => t.trim()).filter(t => t !== ""),
    tavsif: f.tavsif.value,
    mavjud: f.mavjud.checked
  };
  qoshTugma.disabled = true;
  qoshXabar.textContent = "Yuborilmoqda...";
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(yangi)
    });
    const javob = await res.json();
    if (!res.ok) {
      qoshXabar.textContent = "Xatolik: " + (javob.xato || "so'rov rad etildi"); // 400 — server xabari
      return;
    }
    qoshXabar.textContent = `«${javob.nomi}» qo'shildi.`;
    qoshForma.reset();
    f.mavjud.checked = true;
    await yukla();
  } catch (xato) {
    qoshXabar.textContent = "Server bilan aloqa yo'q. Qo'shib bo'lmadi.";
  } finally {
    qoshTugma.disabled = false;
  }
});

yukla();
