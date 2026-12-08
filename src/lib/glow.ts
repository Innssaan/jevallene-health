/** Glow-up knowledge: skincare routine rules, colour palettes, capsule wardrobe, scent families. Ingredient-based, never brand-based. */

export type SkinType = "normal" | "kering" | "berminyak" | "kombinasi" | "sensitif";
export type Concern = "jerawat" | "kusam" | "noda" | "pori" | "penuaan" | "kemerahan";
export type Undertone = "warm" | "cool" | "neutral";
export type StyleId = "kasual" | "smart" | "street" | "minimal" | "sporty";

export interface Glow {
  setup: boolean;
  skin: SkinType;
  concerns: Concern[];
  undertone: Undertone;
  style: StyleId;
}

export type StepId = "pembersih" | "toner" | "serum" | "pelembap" | "sunscreen" | "retinoid" | "eksfoliasi" | "lainnya";
export interface Product { id: string; name: string; brand: string; step: StepId; opened?: string; pao?: number /* months usable after opening */ }
export type Family = "fresh" | "aquatic" | "floral" | "woody" | "amber" | "gourmand";
export interface Perfume { id: string; name: string; brand: string; family: Family; conc: "EDC" | "EDT" | "EDP" | "Parfum" | "Body mist" }
export type Cat = "atasan" | "bawahan" | "luaran" | "sepatu" | "aksesori";
export interface Item { id: string; name: string; cat: Cat; color: string }

export const GLOW0: Glow = { setup: false, skin: "normal", concerns: [], undertone: "neutral", style: "kasual" };

export const SKIN: { v: SkinType; l: string; d: string }[] = [
  { v: "normal", l: "Normal", d: "jarang bermasalah" },
  { v: "kering", l: "Kering", d: "terasa ketarik, bisa mengelupas" },
  { v: "berminyak", l: "Berminyak", d: "mengilap seluruh wajah" },
  { v: "kombinasi", l: "Kombinasi", d: "T-zone berminyak, pipi normal" },
  { v: "sensitif", l: "Sensitif", d: "mudah perih atau merah" },
];
export const CONCERNS: { v: Concern; l: string }[] = [
  { v: "jerawat", l: "Jerawat" },
  { v: "kusam", l: "Kusam" },
  { v: "noda", l: "Bekas / noda gelap" },
  { v: "pori", l: "Pori besar" },
  { v: "penuaan", l: "Garis halus" },
  { v: "kemerahan", l: "Kemerahan" },
];
export const UNDERTONES: { v: Undertone; l: string; d: string }[] = [
  { v: "warm", l: "Hangat", d: "urat kehijauan, cocok perhiasan emas" },
  { v: "cool", l: "Dingin", d: "urat kebiruan/ungu, cocok perak" },
  { v: "neutral", l: "Netral", d: "campuran, emas dan perak sama cocok" },
];
export const STYLES: { v: StyleId; l: string; d: string }[] = [
  { v: "kasual", l: "Kasual", d: "kaos, jeans, sneakers" },
  { v: "smart", l: "Smart casual", d: "kemeja, chino, loafers" },
  { v: "street", l: "Streetwear", d: "oversized, hoodie, cargo" },
  { v: "minimal", l: "Minimalis", d: "warna netral, potongan bersih" },
  { v: "sporty", l: "Sporty", d: "athleisure, nyaman gerak" },
];

/* ---------- skincare ---------- */

export interface RStep { step: StepId; title: string; what: string; why?: string }

const CLEANSER: Record<SkinType, string> = {
  normal: "Pembersih gel lembut, pH seimbang",
  kering: "Pembersih krim / milk cleanser tanpa SLS",
  berminyak: "Pembersih gel berbusa ringan (boleh salicylic acid 0,5–2%)",
  kombinasi: "Pembersih gel lembut",
  sensitif: "Pembersih tanpa pewangi, rendah busa",
};
const MOIST: Record<SkinType, string> = {
  normal: "Pelembap lotion dengan ceramide",
  kering: "Krim kaya ceramide, shea, squalane",
  berminyak: "Gel moisturizer ringan, non-komedogenik",
  kombinasi: "Gel-krim ringan, tebalkan di area kering",
  sensitif: "Krim tanpa pewangi: ceramide, panthenol, centella",
};
const SPF: Record<SkinType, string> = {
  normal: "Sunscreen SPF 30–50, PA+++",
  kering: "Sunscreen krim SPF 30–50",
  berminyak: "Sunscreen gel/fluid matte SPF 30–50",
  kombinasi: "Sunscreen fluid SPF 30–50",
  sensitif: "Sunscreen mineral (zinc oxide) SPF 30–50",
};
/** Serum ingredient by concern, first match wins for AM; PM gets the calming/repair one. */
const SERUM_AM: Partial<Record<Concern, string>> = {
  kusam: "Vitamin C (ascorbic acid 10–15% atau turunannya)",
  noda: "Vitamin C atau niacinamide 4–5%",
  jerawat: "Niacinamide 4–5%",
  pori: "Niacinamide 4–5%",
  penuaan: "Vitamin C + peptide",
  kemerahan: "Centella / azelaic acid 10%",
};

const exfoliant = (g: Glow) =>
  g.skin === "sensitif" ? "PHA (gluconolactone), sangat lembut" : g.skin === "berminyak" || g.concerns.includes("jerawat") || g.concerns.includes("pori") ? "BHA (salicylic acid 2%)" : "AHA (lactic / glycolic 5–8%)";

/** Night actives per weekday (0 = Mon): retinoid and exfoliant never share a night; the rest are repair nights. */
export function nightPlan(g: Glow): ("retinoid" | "eksfoliasi" | "pulih")[] {
  const wantsRetinoid = g.concerns.some((c) => c === "penuaan" || c === "noda" || c === "jerawat") || g.concerns.length === 0;
  const plan: ("retinoid" | "eksfoliasi" | "pulih")[] = Array(7).fill("pulih");
  if (g.skin === "sensitif") {
    if (wantsRetinoid) plan[0] = "retinoid";
    plan[4] = "eksfoliasi";
  } else {
    if (wantsRetinoid) [0, 2, 5].forEach((i) => (plan[i] = "retinoid"));
    [1, 4].forEach((i) => (plan[i] = "eksfoliasi"));
  }
  return plan;
}

export function routine(g: Glow, weekday: number): { am: RStep[]; pm: RStep[]; night: ReturnType<typeof nightPlan>[number] } {
  const serum = g.concerns.map((c) => SERUM_AM[c]).find(Boolean) ?? "Hydrating serum: hyaluronic acid / glycerin";
  const night = nightPlan(g)[weekday];
  const am: RStep[] = [
    { step: "pembersih", title: "Pembersih", what: g.skin === "kering" || g.skin === "sensitif" ? "Cukup bilas air, atau pembersih lembut" : CLEANSER[g.skin] },
    { step: "serum", title: "Serum", what: serum },
    { step: "pelembap", title: "Pelembap", what: MOIST[g.skin] },
    { step: "sunscreen", title: "Sunscreen", what: SPF[g.skin], why: "Langkah paling penting. 2 ruas jari untuk wajah + leher, ulang tiap 2–3 jam di luar." },
  ];
  const pm: RStep[] = [
    { step: "pembersih", title: "Double cleanse", what: `Micellar / cleansing balm, lalu ${CLEANSER[g.skin].toLowerCase()}`, why: "Wajib kalau pakai sunscreen atau makeup." },
    night === "retinoid"
      ? { step: "retinoid", title: "Retinoid", what: g.skin === "sensitif" ? "Retinal / retinol 0,1% metode sandwich (pelembap–retinol–pelembap)" : "Retinol 0,2–0,5% sebesar biji jagung", why: "Mulai pelan, wajib sunscreen besok paginya." }
      : night === "eksfoliasi"
        ? { step: "eksfoliasi", title: "Eksfoliasi", what: exfoliant(g), why: "Jangan di malam yang sama dengan retinoid." }
        : { step: "serum", title: "Malam pemulihan", what: g.concerns.includes("kemerahan") || g.skin === "sensitif" ? "Centella / panthenol" : "Niacinamide atau hydrating serum" },
    { step: "pelembap", title: "Pelembap", what: MOIST[g.skin] },
  ];
  return { am, pm, night };
}

export const CONFLICTS: [string, string, string][] = [
  ["Retinoid", "AHA / BHA", "Pakai di malam berbeda, kulit bisa iritasi."],
  ["Retinoid", "Benzoyl peroxide", "Pisahkan pagi dan malam."],
  ["Vitamin C", "AHA / BHA", "Vitamin C pagi, asam eksfoliasi malam."],
  ["Eksfoliasi", "Scrub fisik", "Pilih salah satu, maksimal 2×/minggu."],
];

export const STEP_LABEL: Record<StepId, string> = { pembersih: "Pembersih", toner: "Toner", serum: "Serum", pelembap: "Pelembap", sunscreen: "Sunscreen", retinoid: "Retinoid", eksfoliasi: "Eksfoliasi", lainnya: "Lainnya" };

/** ISO day the product should be finished by, from opened date + months after opening. */
export function expiry(p: Product): string | null {
  if (!p.opened || !p.pao) return null;
  const [y, m, d] = p.opened.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + p.pao, d)); // UTC so the local timezone never shifts the day
  return t.toISOString().slice(0, 10);
}

/* ---------- style ---------- */

export const PALETTE: Record<Undertone, { good: [string, string][]; avoid: string }> = {
  warm: { good: [["Olive", "#6b7a3a"], ["Terracotta", "#c0623b"], ["Mustard", "#d2a13a"], ["Krem", "#efe3c8"], ["Cokelat", "#7a4a2a"], ["Coral", "#ec7b61"]], avoid: "Biru es, abu dingin, putih terang" },
  cool: { good: [["Navy", "#1f2d55"], ["Emerald", "#1f7a5c"], ["Biru es", "#a9c8e8"], ["Lavender", "#a79bd0"], ["Abu", "#8a8f98"], ["Burgundy", "#7a1f35"]], avoid: "Oranye, kuning mustard, cokelat keemasan" },
  neutral: { good: [["Teal", "#1f7f86"], ["Dusty pink", "#d49aa0"], ["Off-white", "#f2efe8"], ["Charcoal", "#3a3d42"], ["Sage", "#9bae8f"], ["Jade", "#3e9e7c"]], avoid: "Neon yang sangat terang" },
};

export const CAPSULE: Record<StyleId, string[]> = {
  kasual: ["Kaos putih polos", "Kaos hitam polos", "Jeans biru lurus", "Chino krem", "Kemeja flanel", "Jaket denim", "Sneakers putih", "Hoodie abu"],
  smart: ["Kemeja oxford putih", "Kemeja biru muda", "Polo navy", "Chino krem", "Celana bahan abu", "Blazer navy tanpa lapisan", "Loafers cokelat", "Ikat pinggang kulit"],
  street: ["Kaos oversized", "Hoodie heavyweight", "Cargo pants", "Celana jogger", "Jaket coach / varsity", "Sneakers chunky", "Topi baseball", "Tas selempang"],
  minimal: ["Kaos putih", "Kaos hitam", "Kemeja linen", "Celana hitam lurus", "Jeans gelap", "Coat / overshirt netral", "Sneakers putih minimal", "Jam tangan simpel"],
  sporty: ["Kaos dry-fit", "Celana training", "Shorts olahraga", "Track jacket", "Running shoes", "Kaos kaki olahraga", "Windbreaker", "Tas gym"],
};

export const CATS: { v: Cat; l: string }[] = [
  { v: "atasan", l: "Atasan" },
  { v: "bawahan", l: "Bawahan" },
  { v: "luaran", l: "Luaran" },
  { v: "sepatu", l: "Sepatu" },
  { v: "aksesori", l: "Aksesori" },
];

/* ---------- scent ---------- */

export type Occasion = "kampus" | "kantor" | "santai" | "kencan" | "olahraga";
export const OCCASIONS: { v: Occasion; l: string }[] = [
  { v: "kampus", l: "Kampus / sekolah" },
  { v: "kantor", l: "Kantor" },
  { v: "santai", l: "Santai" },
  { v: "kencan", l: "Kencan / acara" },
  { v: "olahraga", l: "Habis olahraga" },
];

export const FAMILIES: Record<Family, { l: string; notes: string; when: string; occ: Occasion[]; night: boolean }> = {
  fresh: { l: "Fresh / citrus", notes: "bergamot, lemon, grapefruit", when: "Siang, cuaca panas", occ: ["kampus", "kantor", "santai", "olahraga"], night: false },
  aquatic: { l: "Aquatic", notes: "marine, mint, cucumber", when: "Siang, habis olahraga", occ: ["olahraga", "santai", "kampus"], night: false },
  floral: { l: "Floral", notes: "melati, mawar, neroli", when: "Siang–sore, kantor", occ: ["kantor", "kencan", "kampus"], night: false },
  woody: { l: "Woody", notes: "cedar, sandalwood, vetiver", when: "Sore–malam, kantor", occ: ["kantor", "kencan", "santai"], night: true },
  amber: { l: "Amber / oriental", notes: "vanila, oud, rempah", when: "Malam, ruangan ber-AC", occ: ["kencan"], night: true },
  gourmand: { l: "Gourmand", notes: "kopi, karamel, tonka", when: "Malam, cuaca sejuk", occ: ["kencan", "santai"], night: true },
};

/** Best perfume from the user's own collection for an occasion and time of day; falls back to the family to look for. */
export function pickScent(list: Perfume[], occ: Occasion, night: boolean): { perfume?: Perfume; family: Family } {
  const rank = (f: Family) => (FAMILIES[f].occ.includes(occ) ? 2 : 0) + (FAMILIES[f].night === night ? 1 : 0);
  const best = [...list].sort((a, b) => rank(b.family) - rank(a.family))[0];
  if (best && rank(best.family) >= 2) return { perfume: best, family: best.family };
  const family = (Object.keys(FAMILIES) as Family[]).sort((a, b) => rank(b) - rank(a))[0];
  return { family };
}

export const SPRAYS: Record<Perfume["conc"], string> = { "Body mist": "4–6 semprot, ulang tiap 2 jam", EDC: "4–5 semprot", EDT: "3–4 semprot", EDP: "2–3 semprot", Parfum: "1–2 semprot" };

/** Category for a capsule item name, so "add to wardrobe" files it in the right place. */
export function guessCat(name: string): Cat {
  const n = name.toLowerCase();
  if (/sepatu|sneakers|loafers|shoes/.test(n)) return "sepatu";
  if (/topi|tas|jam|ikat|kaos kaki/.test(n)) return "aksesori";
  if (/jaket|blazer|hoodie|coat|overshirt|windbreaker|track jacket|flanel/.test(n)) return "luaran";
  if (/celana|jeans|chino|shorts|cargo|jogger/.test(n)) return "bawahan";
  return "atasan";
}

/* ---------- recurring care (replace, cut, mask) ---------- */

export interface CareItem { id: string; name: string; every: number /* days */; last?: string /* ISO day last done */ }

export const CARE_PRESETS: { name: string; every: number; tip: string }[] = [
  { name: "Ganti sikat gigi", every: 90, tip: "Tiap 3 bulan, atau lebih cepat kalau bulunya mekar / habis sakit" },
  { name: "Potong rambut", every: 28, tip: "Rambut pendek 3–4 minggu, panjang 6–8 minggu" },
  { name: "Maskeran", every: 7, tip: "Clay mask untuk berminyak, hydrating mask untuk kering, 1–2×/minggu" },
  { name: "Ganti sabun mandi / spons", every: 30, tip: "Spons dan loofah jadi sarang bakteri setelah ±1 bulan" },
  { name: "Ganti sarung bantal", every: 7, tip: "Minyak dan bakteri di sarung bantal memicu jerawat" },
  { name: "Cuci handuk", every: 4, tip: "Tiap 3–4 kali pakai, jemur sampai benar-benar kering" },
  { name: "Ganti pisau cukur", every: 21, tip: "Mata tumpul bikin iritasi dan rambut tumbuh ke dalam" },
  { name: "Cuci kuas / spons makeup", every: 7, tip: "Seminggu sekali dengan sabun lembut" },
  { name: "Potong kuku", every: 10, tip: "Kuku tangan ±10 hari, kaki ±3 minggu" },
];

const dayNum = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5;

/** Days until the item is due (negative = overdue); null when it was never done. */
export function dueIn(c: CareItem, today: string): number | null {
  if (!c.last) return null;
  return dayNum(c.last) + c.every - dayNum(today);
}
