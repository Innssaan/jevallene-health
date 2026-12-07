// Sample data. shortcut: static seed, replace with Supabase tables (foods, exercises, ...) when backend lands.

export type FoodCat = "Pokok" | "Lauk hewani" | "Lauk nabati" | "Sayur" | "Buah" | "Menu jadi" | "Snack" | "Minuman" | "Suplemen";
export interface Food { id: string; name: string; portion: string; kcal: number; p: number; c: number; f: number; cat: FoodCat; tags?: string[] }

// Per-portion values approximated from TKPI (Tabel Komposisi Pangan Indonesia) and USDA.
// "hewani" marks meat/fish/seafood so a vegetarian filter can hide it.
export const FOODS: Food[] = [
  { id: "nasi-putih", name: "Nasi putih", portion: "150 g", kcal: 195, p: 4, c: 43, f: 0.4, cat: "Pokok" },
  { id: "nasi-merah", name: "Nasi merah", portion: "150 g", kcal: 165, p: 4, c: 35, f: 1.2, cat: "Pokok" },
  { id: "kentang", name: "Kentang rebus", portion: "200 g", kcal: 174, p: 4, c: 40, f: 0.2, cat: "Pokok" },
  { id: "ubi-rebus", name: "Ubi jalar rebus", portion: "150 g", kcal: 135, p: 2.4, c: 31, f: 0.2, cat: "Pokok" },
  { id: "jagung-rebus", name: "Jagung rebus", portion: "1 tongkol", kcal: 120, p: 4, c: 27, f: 1.5, cat: "Pokok" },
  { id: "lontong", name: "Lontong", portion: "100 g", kcal: 140, p: 2.4, c: 31, f: 0.3, cat: "Pokok" },
  { id: "roti-gandum", name: "Roti gandum", portion: "2 lembar", kcal: 140, p: 7, c: 24, f: 2, cat: "Pokok", tags: ["gluten"] },
  { id: "oatmeal", name: "Oatmeal + pisang", portion: "1 mangkuk", kcal: 290, p: 9, c: 54, f: 5, cat: "Pokok", tags: ["gluten"] },
  { id: "mie-instan", name: "Mie instan rebus", portion: "1 bungkus", kcal: 380, p: 8, c: 52, f: 15, cat: "Pokok", tags: ["gluten"] },

  { id: "dada-ayam", name: "Dada ayam bakar", portion: "150 g", kcal: 248, p: 46, c: 0, f: 5.4, cat: "Lauk hewani", tags: ["hewani"] },
  { id: "ayam-goreng", name: "Ayam goreng paha", portion: "1 potong", kcal: 290, p: 24, c: 6, f: 19, cat: "Lauk hewani", tags: ["hewani"] },
  { id: "rendang", name: "Rendang sapi", portion: "1 potong 80 g", kcal: 195, p: 18, c: 4, f: 12, cat: "Lauk hewani", tags: ["hewani"] },
  { id: "sate-ayam", name: "Sate ayam + bumbu kacang", portion: "10 tusuk", kcal: 400, p: 30, c: 18, f: 24, cat: "Lauk hewani", tags: ["hewani", "kacang", "kedelai"] },
  { id: "pepes-ikan", name: "Pepes ikan kembung", portion: "1 bungkus", kcal: 210, p: 28, c: 3, f: 9, cat: "Lauk hewani", tags: ["ikan", "hewani"] },
  { id: "nila-bakar", name: "Nila bakar", portion: "1 ekor sedang", kcal: 230, p: 36, c: 2, f: 8, cat: "Lauk hewani", tags: ["ikan", "hewani"] },
  { id: "tuna-kaleng", name: "Tuna kaleng dalam air", portion: "100 g", kcal: 116, p: 26, c: 0, f: 1, cat: "Lauk hewani", tags: ["ikan", "hewani"] },
  { id: "udang", name: "Udang rebus", portion: "100 g", kcal: 99, p: 24, c: 0.2, f: 0.3, cat: "Lauk hewani", tags: ["udang", "hewani"] },
  { id: "telur-rebus", name: "Telur rebus", portion: "1 butir", kcal: 77, p: 6.3, c: 0.6, f: 5.3, cat: "Lauk hewani", tags: ["telur"] },
  { id: "telur-dadar", name: "Telur dadar", portion: "1 butir", kcal: 120, p: 7, c: 1, f: 10, cat: "Lauk hewani", tags: ["telur"] },

  { id: "tempe-goreng", name: "Tempe goreng", portion: "100 g", kcal: 225, p: 18, c: 9, f: 15, cat: "Lauk nabati", tags: ["kedelai"] },
  { id: "tempe-bacem", name: "Tempe bacem", portion: "100 g", kcal: 190, p: 16, c: 14, f: 8, cat: "Lauk nabati", tags: ["kedelai"] },
  { id: "tempe-kukus", name: "Tempe kukus", portion: "100 g", kcal: 160, p: 19, c: 9, f: 8, cat: "Lauk nabati", tags: ["kedelai"] },
  { id: "tahu-kukus", name: "Tahu kukus", portion: "100 g", kcal: 80, p: 9, c: 2, f: 4.8, cat: "Lauk nabati", tags: ["kedelai"] },
  { id: "tahu-goreng", name: "Tahu goreng", portion: "100 g", kcal: 115, p: 9, c: 3, f: 8, cat: "Lauk nabati", tags: ["kedelai"] },
  { id: "edamame", name: "Edamame rebus", portion: "100 g", kcal: 120, p: 11, c: 9, f: 5, cat: "Lauk nabati", tags: ["kedelai"] },

  { id: "sayur-asem", name: "Sayur asem", portion: "1 mangkuk", kcal: 90, p: 3, c: 16, f: 1.5, cat: "Sayur", tags: ["sayur"] },
  { id: "buncis", name: "Tumis buncis", portion: "1 piring kecil", kcal: 85, p: 2.5, c: 9, f: 4.5, cat: "Sayur", tags: ["sayur"] },
  { id: "bayam-bening", name: "Sayur bening bayam", portion: "1 mangkuk", kcal: 45, p: 3, c: 7, f: 0.5, cat: "Sayur", tags: ["sayur"] },
  { id: "kangkung", name: "Tumis kangkung", portion: "1 piring kecil", kcal: 95, p: 3, c: 8, f: 6, cat: "Sayur", tags: ["sayur"] },
  { id: "capcay", name: "Capcay sayur", portion: "1 piring", kcal: 160, p: 8, c: 14, f: 8, cat: "Sayur", tags: ["sayur"] },
  { id: "brokoli", name: "Brokoli kukus", portion: "100 g", kcal: 35, p: 2.8, c: 7, f: 0.4, cat: "Sayur", tags: ["sayur"] },
  { id: "lalapan", name: "Lalapan timun, kol, kemangi", portion: "1 porsi", kcal: 20, p: 1, c: 4, f: 0.1, cat: "Sayur", tags: ["sayur"] },
  { id: "sop-ayam", name: "Sop ayam sayur", portion: "1 mangkuk", kcal: 150, p: 14, c: 10, f: 6, cat: "Sayur", tags: ["sayur", "hewani"] },

  { id: "pisang", name: "Pisang ambon", portion: "1 buah", kcal: 105, p: 1.3, c: 27, f: 0.4, cat: "Buah", tags: ["buah"] },
  { id: "pepaya", name: "Pepaya", portion: "1 potong 150 g", kcal: 65, p: 0.7, c: 16, f: 0.4, cat: "Buah", tags: ["buah"] },
  { id: "jambu-biji", name: "Jambu biji", portion: "1 buah", kcal: 68, p: 2.6, c: 14, f: 1, cat: "Buah", tags: ["buah"] },
  { id: "apel", name: "Apel", portion: "1 buah sedang", kcal: 95, p: 0.5, c: 25, f: 0.3, cat: "Buah", tags: ["buah"] },
  { id: "jeruk", name: "Jeruk manis", portion: "1 buah", kcal: 62, p: 1.2, c: 15, f: 0.2, cat: "Buah", tags: ["buah"] },
  { id: "semangka", name: "Semangka", portion: "200 g", kcal: 60, p: 1.2, c: 15, f: 0.3, cat: "Buah", tags: ["buah"] },
  { id: "mangga", name: "Mangga harum manis", portion: "1 buah sedang", kcal: 135, p: 1.1, c: 35, f: 0.6, cat: "Buah", tags: ["buah"] },
  { id: "alpukat", name: "Alpukat", portion: "½ buah", kcal: 160, p: 2, c: 9, f: 15, cat: "Buah", tags: ["buah"] },

  { id: "gado-gado", name: "Gado-gado", portion: "1 porsi", kcal: 380, p: 16, c: 32, f: 21, cat: "Menu jadi", tags: ["sayur", "kacang", "telur", "kedelai"] },
  { id: "pecel", name: "Pecel sayur", portion: "1 porsi", kcal: 270, p: 10, c: 25, f: 15, cat: "Menu jadi", tags: ["sayur", "kacang"] },
  { id: "ketoprak", name: "Ketoprak", portion: "1 porsi", kcal: 450, p: 16, c: 55, f: 18, cat: "Menu jadi", tags: ["kacang", "kedelai", "telur"] },
  { id: "nasi-goreng", name: "Nasi goreng telur", portion: "1 piring", kcal: 520, p: 14, c: 68, f: 20, cat: "Menu jadi", tags: ["telur", "kedelai"] },
  { id: "soto-ayam", name: "Soto ayam + nasi", portion: "1 mangkuk", kcal: 380, p: 22, c: 45, f: 12, cat: "Menu jadi", tags: ["hewani", "telur"] },
  { id: "bakso", name: "Bakso sapi", portion: "1 mangkuk", kcal: 380, p: 20, c: 40, f: 15, cat: "Menu jadi", tags: ["hewani", "gluten"] },
  { id: "mie-ayam", name: "Mie ayam", portion: "1 mangkuk", kcal: 480, p: 20, c: 62, f: 16, cat: "Menu jadi", tags: ["hewani", "gluten", "kedelai"] },
  { id: "bubur-ayam", name: "Bubur ayam", portion: "1 mangkuk", kcal: 370, p: 17, c: 50, f: 11, cat: "Menu jadi", tags: ["hewani", "kedelai", "gluten"] },
  { id: "nasi-padang", name: "Nasi padang rendang", portion: "1 bungkus", kcal: 750, p: 28, c: 85, f: 32, cat: "Menu jadi", tags: ["hewani", "sayur"] },
  { id: "ayam-geprek", name: "Ayam geprek + nasi", portion: "1 porsi", kcal: 680, p: 32, c: 72, f: 28, cat: "Menu jadi", tags: ["hewani", "gluten"] },

  { id: "almond", name: "Almond", portion: "15 g", kcal: 87, p: 3.2, c: 3.2, f: 7.5, cat: "Snack", tags: ["kacang"] },
  { id: "kacang-rebus", name: "Kacang tanah rebus", portion: "50 g", kcal: 160, p: 7, c: 5, f: 12, cat: "Snack", tags: ["kacang"] },
  { id: "yogurt", name: "Yogurt plain", portion: "150 g", kcal: 95, p: 8, c: 7, f: 3.5, cat: "Snack", tags: ["laktosa"] },
  { id: "keju", name: "Keju cheddar", portion: "1 lembar 20 g", kcal: 80, p: 5, c: 0.3, f: 6.6, cat: "Snack", tags: ["laktosa"] },
  { id: "pisang-goreng", name: "Pisang goreng", portion: "1 buah", kcal: 150, p: 1.5, c: 22, f: 7, cat: "Snack", tags: ["gluten"] },
  { id: "bakwan", name: "Bakwan sayur", portion: "1 buah", kcal: 135, p: 2.5, c: 14, f: 8, cat: "Snack", tags: ["gluten", "sayur"] },
  { id: "protein-bar", name: "Protein bar", portion: "1 batang 60 g", kcal: 200, p: 20, c: 22, f: 7, cat: "Snack", tags: ["laktosa"] },

  { id: "susu", name: "Susu rendah lemak", portion: "250 ml", kcal: 105, p: 8.5, c: 12, f: 2.5, cat: "Minuman", tags: ["laktosa"] },
  { id: "kopi-susu", name: "Es kopi susu gula aren", portion: "1 gelas 250 ml", kcal: 180, p: 4, c: 30, f: 5, cat: "Minuman", tags: ["laktosa"] },
  { id: "teh-manis", name: "Es teh manis", portion: "1 gelas", kcal: 90, p: 0, c: 23, f: 0, cat: "Minuman" },
  { id: "jus-alpukat", name: "Jus alpukat", portion: "1 gelas", kcal: 280, p: 3, c: 30, f: 17, cat: "Minuman", tags: ["laktosa", "buah"] },
  { id: "air-kelapa", name: "Air kelapa", portion: "250 ml", kcal: 46, p: 1.7, c: 9, f: 0.5, cat: "Minuman" },

  { id: "whey", name: "Whey protein", portion: "1 scoop 30 g", kcal: 120, p: 24, c: 3, f: 1.5, cat: "Suplemen", tags: ["laktosa"] },
];
export const FOOD_CATS: FoodCat[] = ["Pokok", "Lauk hewani", "Lauk nabati", "Sayur", "Buah", "Menu jadi", "Snack", "Minuman", "Suplemen"];

/** Tags a user can mark as allergy (blocked) or dislike (hidden). */
export const ALLERGENS = [
  { tag: "udang", label: "Udang" },
  { tag: "ikan", label: "Ikan" },
  { tag: "kacang", label: "Kacang" },
  { tag: "kedelai", label: "Kedelai" },
  { tag: "telur", label: "Telur" },
  { tag: "laktosa", label: "Laktosa" },
  { tag: "gluten", label: "Gluten" },
];
export const DISLIKES = [
  { tag: "sayur", label: "Sayur" },
  { tag: "ikan", label: "Ikan" },
  { tag: "telur", label: "Telur" },
  { tag: "hewani", label: "Daging & ikan" },
];

export const RECIPES = [
  { n: "Ayam Bakar Madu", m: 25, k: 410, p: 44, tags: ["hewani", "kedelai", "gluten"], steps: "Marinasi dada ayam dengan madu, bawang putih, kecap. Bakar 6 menit tiap sisi." },
  { n: "Gado-gado Saus Ringan", m: 20, k: 380, p: 21, tags: ["sayur", "kacang", "telur", "kedelai"], steps: "Kukus sayur, tahu, telur. Saus kacang encerkan dengan air jeruk." },
  { n: "Overnight Oat Pisang", m: 5, k: 330, p: 18, tags: ["laktosa", "gluten"], steps: "Oat, susu rendah lemak, whey setengah scoop, pisang. Simpan di kulkas semalam." },
  { n: "Pepes Tahu Jamur", m: 35, k: 220, p: 17, tags: ["sayur", "kedelai"], steps: "Tahu dihaluskan dengan jamur dan bumbu kuning, bungkus daun pisang, kukus." },
  { n: "Nasi Ayam Hainan", m: 40, k: 520, p: 38, tags: ["hewani"], steps: "Rebus ayam dengan jahe, masak nasi dengan kaldunya. Sajikan dengan sambal jahe." },
  { n: "Smoothie Pepaya Pisang", m: 5, k: 210, p: 4, tags: ["buah"], steps: "Blender pepaya, pisang, es batu, dan sedikit air. Sumber serat bila jarang makan sayur." },
  { n: "Tumis Tempe Kecap Pedas", m: 15, k: 310, p: 22, tags: ["kedelai", "gluten"], steps: "Tempe potong dadu, tumis dengan bawang, cabai, sedikit kecap. Minyak cukup 1 sdt." },
  { n: "Omelet Putih Telur Bayam", m: 10, k: 180, p: 24, tags: ["telur", "sayur"], steps: "Kocok 4 putih telur + 1 kuning, masukkan bayam cincang, masak di teflon tanpa minyak." },
  { n: "Nila Bakar Sambal Matah", m: 30, k: 290, p: 37, tags: ["ikan", "hewani"], steps: "Lumuri nila dengan jeruk nipis dan garam, bakar. Sambal matah: bawang merah, serai, cabai, minyak kelapa." },
  { n: "Tuna Rice Bowl", m: 10, k: 450, p: 34, tags: ["ikan", "hewani", "telur", "kedelai"], steps: "Nasi, tuna kaleng tiriskan, telur rebus, timun, sedikit mayo dan kecap asin." },
  { n: "Ubi Panggang Kayu Manis", m: 30, k: 180, p: 3, tags: [] as string[], steps: "Ubi jalar potong, taburi kayu manis, panggang 200°C 25 menit. Karbo sebelum latihan." },
  { n: "Edamame Garam Laut", m: 8, k: 125, p: 11, tags: ["kedelai"], steps: "Rebus edamame beku 5 menit, tiriskan, taburi garam laut. Snack tinggi protein nabati." },
];

export type Meal = "sarapan" | "siang" | "snack" | "malam";
export interface FoodLog { uid: string; foodId: string; meal: Meal; time: string; date?: string }

export const SEED_LOG: FoodLog[] = [
  { uid: "l1", foodId: "oatmeal", meal: "sarapan", time: "07:02" },
  { uid: "l2", foodId: "telur-rebus", meal: "sarapan", time: "07:02" },
  { uid: "l3", foodId: "telur-rebus", meal: "sarapan", time: "07:02" },
  { uid: "l4", foodId: "nasi-putih", meal: "siang", time: "12:31" },
  { uid: "l5", foodId: "pepes-ikan", meal: "siang", time: "12:31" },
  { uid: "l6", foodId: "sayur-asem", meal: "siang", time: "12:31" },
  { uid: "l7", foodId: "yogurt", meal: "snack", time: "15:40" },
  { uid: "l8", foodId: "almond", meal: "snack", time: "15:40" },
  { uid: "l9", foodId: "whey", meal: "snack", time: "15:40" },
];

export const RECOMMENDED_DINNER = ["nasi-merah", "dada-ayam", "buncis"];
export const SUBSTITUTE: Record<string, string> = { "dada-ayam": "tempe-bacem", "nasi-merah": "kentang", udang: "pepes-ikan", buncis: "pepaya" };

export interface Exercise { id: string; name: string; group: string; equip: string; level: string; has3d: boolean; primary: string; secondary: string[]; scheme: string; cues: string[] }

export const EXERCISES: Exercise[] = [
  { id: "bench", name: "Bench Press", group: "Dada", equip: "Barbell", level: "Menengah", has3d: true, primary: "Dada", secondary: ["Trisep", "Bahu depan"], scheme: "4×6–8", cues: ["Belikat ditarik & ditekan ke bangku", "Bar turun ke dada bawah, siku ±45°", "Kaki menapak, dorong lewat tumit"] },
  { id: "pushup", name: "Push-up", group: "Dada", equip: "Tanpa alat", level: "Pemula", has3d: true, primary: "Dada", secondary: ["Trisep", "Core"], scheme: "3×10–20", cues: ["Badan lurus dari kepala ke tumit", "Dada hampir menyentuh lantai", "Siku tidak melebar 90°"] },
  { id: "incline-db", name: "Incline Dumbbell Press", group: "Dada", equip: "Dumbbell", level: "Menengah", has3d: false, primary: "Dada atas", secondary: ["Bahu depan"], scheme: "3×8–12", cues: ["Bangku 30°, jangan terlalu tegak", "Turunkan sampai regangan di dada", "Dumbbell bertemu di atas dada atas"] },
  { id: "cable-fly", name: "Cable Fly", group: "Dada", equip: "Kabel", level: "Pemula", has3d: false, primary: "Dada", secondary: [], scheme: "3×12–15", cues: ["Siku sedikit menekuk dan terkunci", "Gerakan memeluk pohon", "Tahan 1 detik saat tangan bertemu"] },
  { id: "db-press", name: "Dumbbell Bench Press", group: "Dada", equip: "Dumbbell", level: "Pemula", has3d: false, primary: "Dada", secondary: ["Trisep"], scheme: "3×8–12", cues: ["Pergelangan lurus di atas siku", "Rentang gerak lebih dalam dari barbell", "Kontrol 2–3 detik saat turun"] },
  { id: "dips-chest", name: "Chest Dips", group: "Dada", equip: "Paralel bar", level: "Menengah", has3d: false, primary: "Dada bawah", secondary: ["Trisep"], scheme: "3×8–12", cues: ["Badan condong ke depan ±30°", "Turun sampai bahu sejajar siku", "Jangan biarkan bahu naik ke telinga"] },
  { id: "row", name: "Barbell Row", group: "Punggung", equip: "Barbell", level: "Menengah", has3d: false, primary: "Lats", secondary: ["Bisep", "Rhomboid"], scheme: "4×6–10", cues: ["Punggung netral, pinggul engsel ±45°", "Tarik bar ke pusar", "Jangan menyentak dengan pinggang"] },
  { id: "pulldown", name: "Lat Pulldown", group: "Punggung", equip: "Kabel", level: "Pemula", has3d: false, primary: "Lats", secondary: ["Bisep"], scheme: "3×10–12", cues: ["Dada membusung ke arah bar", "Tarik siku ke saku celana", "Naik pelan sampai lengan lurus"] },
  { id: "pullup", name: "Pull-up", group: "Punggung", equip: "Pull-up bar", level: "Menengah", has3d: false, primary: "Lats", secondary: ["Bisep", "Core"], scheme: "4×AMRAP", cues: ["Mulai dari lengan lurus penuh", "Dagu melewati bar", "Tanpa ayunan kaki"] },
  { id: "seated-row", name: "Seated Cable Row", group: "Punggung", equip: "Kabel", level: "Pemula", has3d: false, primary: "Punggung tengah", secondary: ["Bisep"], scheme: "3×10–12", cues: ["Duduk tegak, jangan condong ke belakang", "Tarik ke perut, peras belikat", "Lepas pelan sampai bahu maju"] },
  { id: "db-row", name: "One-arm Dumbbell Row", group: "Punggung", equip: "Dumbbell", level: "Pemula", has3d: false, primary: "Lats", secondary: ["Rhomboid"], scheme: "3×10 /sisi", cues: ["Tangan & lutut bertumpu di bangku", "Tarik dumbbell ke pinggul", "Bahu tidak berputar"] },
  { id: "deadlift", name: "Deadlift", group: "Punggung", equip: "Barbell", level: "Lanjutan", has3d: false, primary: "Punggung bawah", secondary: ["Glutes", "Hamstring"], scheme: "3×3–5", cues: ["Bar di atas tengah kaki", "Dorong lantai, bukan tarik bar", "Kunci pinggul & lutut bersamaan"] },
  { id: "facepull", name: "Face Pull", group: "Bahu", equip: "Kabel", level: "Pemula", has3d: false, primary: "Bahu belakang", secondary: ["Rotator cuff"], scheme: "3×15–20", cues: ["Tali setinggi wajah", "Tarik ke dahi, tangan terbuka ke samping", "Baik untuk kesehatan bahu"] },
  { id: "ohp", name: "Overhead Press", group: "Bahu", equip: "Barbell", level: "Menengah", has3d: false, primary: "Bahu", secondary: ["Trisep"], scheme: "4×5–8", cues: ["Glutes & perut dikencangkan", "Kepala mundur sedikit saat bar lewat", "Kunci di atas kepala, bar segaris telinga"] },
  { id: "db-shoulder", name: "Seated Dumbbell Press", group: "Bahu", equip: "Dumbbell", level: "Pemula", has3d: false, primary: "Bahu", secondary: ["Trisep"], scheme: "3×8–12", cues: ["Punggung menempel sandaran", "Dumbbell turun sejajar telinga", "Jangan mengunci siku keras"] },
  { id: "lateral", name: "Lateral Raise", group: "Bahu", equip: "Dumbbell", level: "Pemula", has3d: false, primary: "Bahu samping", secondary: [], scheme: "3×12–20", cues: ["Angkat sampai setinggi bahu", "Pimpin dengan siku, bukan tangan", "Beban ringan, tanpa ayunan"] },
  { id: "rear-delt", name: "Rear Delt Fly", group: "Bahu", equip: "Dumbbell", level: "Pemula", has3d: false, primary: "Bahu belakang", secondary: ["Rhomboid"], scheme: "3×15", cues: ["Badan membungkuk hampir sejajar lantai", "Lengan membuka ke samping", "Fokus bahu, bukan belikat"] },
  { id: "curl", name: "Dumbbell Curl", group: "Lengan", equip: "Dumbbell", level: "Pemula", has3d: false, primary: "Bisep", secondary: [], scheme: "3×10–12", cues: ["Siku diam di samping badan", "Putar telapak ke atas saat naik", "Turun pelan 3 detik"] },
  { id: "hammer", name: "Hammer Curl", group: "Lengan", equip: "Dumbbell", level: "Pemula", has3d: false, primary: "Brachialis", secondary: ["Lengan bawah"], scheme: "3×10–12", cues: ["Telapak saling berhadapan", "Tanpa ayunan badan", "Bagus untuk ketebalan lengan"] },
  { id: "pushdown", name: "Triceps Pushdown", group: "Lengan", equip: "Kabel", level: "Pemula", has3d: false, primary: "Trisep", secondary: [], scheme: "3×12–15", cues: ["Siku menempel di badan", "Kunci penuh di bawah", "Naik sampai lengan 90°"] },
  { id: "skull", name: "Skull Crusher", group: "Lengan", equip: "Barbell", level: "Menengah", has3d: false, primary: "Trisep", secondary: [], scheme: "3×8–12", cues: ["Turunkan bar ke dahi atau belakang kepala", "Lengan atas tetap tegak", "Pakai EZ bar bila pergelangan sakit"] },
  { id: "dips", name: "Dips", group: "Lengan", equip: "Paralel bar", level: "Menengah", has3d: false, primary: "Trisep", secondary: ["Dada"], scheme: "3×8–12", cues: ["Badan tegak untuk fokus trisep", "Turun sampai siku 90°", "Dorong sampai lengan lurus"] },
  { id: "squat", name: "Back Squat", group: "Kaki", equip: "Barbell", level: "Menengah", has3d: false, primary: "Quadriceps", secondary: ["Glutes", "Core"], scheme: "4×5–8", cues: ["Tarik napas & kencangkan perut sebelum turun", "Lutut searah jari kaki", "Turun sampai paha sejajar atau lebih"] },
  { id: "goblet", name: "Goblet Squat", group: "Kaki", equip: "Dumbbell", level: "Pemula", has3d: false, primary: "Quadriceps", secondary: ["Glutes"], scheme: "3×10–12", cues: ["Dumbbell di depan dada", "Siku masuk di antara lutut", "Dada tetap tegak"] },
  { id: "rdl", name: "Romanian Deadlift", group: "Kaki", equip: "Barbell", level: "Menengah", has3d: false, primary: "Hamstring", secondary: ["Glutes"], scheme: "3×8–10", cues: ["Lutut sedikit tekuk, terkunci", "Dorong pinggul ke belakang", "Bar meluncur dekat paha"] },
  { id: "leg-press", name: "Leg Press", group: "Kaki", equip: "Mesin", level: "Pemula", has3d: false, primary: "Quadriceps", secondary: ["Glutes"], scheme: "3×10–15", cues: ["Punggung bawah menempel sandaran", "Jangan kunci lutut di atas", "Turun sampai lutut 90°"] },
  { id: "lunge", name: "Walking Lunge", group: "Kaki", equip: "Dumbbell", level: "Pemula", has3d: false, primary: "Quadriceps", secondary: ["Glutes"], scheme: "3×10 /kaki", cues: ["Langkah cukup panjang", "Lutut belakang hampir menyentuh lantai", "Badan tegak"] },
  { id: "bulgarian", name: "Bulgarian Split Squat", group: "Kaki", equip: "Dumbbell", level: "Menengah", has3d: false, primary: "Quadriceps", secondary: ["Glutes"], scheme: "3×8 /kaki", cues: ["Kaki belakang di bangku", "Beban di kaki depan", "Turun lurus ke bawah"] },
  { id: "hip-thrust", name: "Hip Thrust", group: "Kaki", equip: "Barbell", level: "Menengah", has3d: false, primary: "Glutes", secondary: ["Hamstring"], scheme: "3×8–12", cues: ["Punggung atas di bangku", "Dagu menunduk, rusuk turun", "Peras glutes 1 detik di atas"] },
  { id: "leg-curl", name: "Lying Leg Curl", group: "Kaki", equip: "Mesin", level: "Pemula", has3d: false, primary: "Hamstring", secondary: [], scheme: "3×12", cues: ["Pinggul menempel bantalan", "Tarik tumit ke bokong", "Turun pelan"] },
  { id: "calf", name: "Standing Calf Raise", group: "Kaki", equip: "Mesin", level: "Pemula", has3d: false, primary: "Betis", secondary: [], scheme: "4×12–15", cues: ["Regangkan penuh di bawah", "Jeda 1 detik di atas", "Lutut lurus"] },
  { id: "plank", name: "Plank", group: "Core", equip: "Tanpa alat", level: "Pemula", has3d: false, primary: "Core", secondary: ["Bahu"], scheme: "3×30–60 dtk", cues: ["Siku di bawah bahu", "Peras glutes, perut ditarik", "Jangan biarkan pinggul turun"] },
  { id: "dead-bug", name: "Dead Bug", group: "Core", equip: "Tanpa alat", level: "Pemula", has3d: false, primary: "Core", secondary: [], scheme: "3×10 /sisi", cues: ["Punggung bawah menempel lantai", "Turunkan tangan & kaki berlawanan", "Napas keluar saat turun"] },
  { id: "hanging-raise", name: "Hanging Leg Raise", group: "Core", equip: "Pull-up bar", level: "Menengah", has3d: false, primary: "Perut bawah", secondary: ["Hip flexor"], scheme: "3×10–15", cues: ["Gantung tanpa ayunan", "Gulung panggul ke atas", "Turun terkontrol"] },
  { id: "russian", name: "Russian Twist", group: "Core", equip: "Tanpa alat", level: "Pemula", has3d: false, primary: "Oblique", secondary: [], scheme: "3×20", cues: ["Badan condong 45°", "Putar dari dada, bukan tangan", "Kaki boleh di lantai bila pemula"] },
  { id: "burpee", name: "Burpee", group: "Full Body", equip: "Tanpa alat", level: "Menengah", has3d: false, primary: "Full body", secondary: [], scheme: "4×10", cues: ["Dada menyentuh lantai", "Lompat dengan tangan di atas kepala", "Jaga ritme, bukan kecepatan"] },
  { id: "kb-swing", name: "Kettlebell Swing", group: "Full Body", equip: "Kettlebell", level: "Menengah", has3d: false, primary: "Glutes", secondary: ["Hamstring", "Core"], scheme: "4×15", cues: ["Gerakan engsel pinggul, bukan squat", "Lengan hanya pengait", "Kunci glutes di atas"] },
  { id: "thruster", name: "Dumbbell Thruster", group: "Full Body", equip: "Dumbbell", level: "Menengah", has3d: false, primary: "Full body", secondary: ["Bahu", "Quadriceps"], scheme: "3×10", cues: ["Squat penuh lalu dorong ke atas", "Satu gerakan mengalir", "Napas di atas"] },
  { id: "mountain", name: "Mountain Climber", group: "Full Body", equip: "Tanpa alat", level: "Pemula", has3d: false, primary: "Core", secondary: ["Bahu"], scheme: "3×30 dtk", cues: ["Posisi plank tinggi", "Lutut ke dada bergantian", "Pinggul tetap rendah"] },
];

export interface PlannedEx { exId: string; sets: number; reps: number; kg: number; prev: string }
export const TODAY_SESSION: { name: string; time: string; items: PlannedEx[] } = {
  name: "Upper A",
  time: "17:30",
  items: [
    { exId: "bench", sets: 4, reps: 8, kg: 70, prev: "67,5 × 8" },
    { exId: "row", sets: 4, reps: 8, kg: 60, prev: "57,5 × 8" },
    { exId: "ohp", sets: 3, reps: 10, kg: 40, prev: "40 × 9" },
    { exId: "pulldown", sets: 3, reps: 12, kg: 55, prev: "52,5 × 12" },
    { exId: "lateral", sets: 3, reps: 15, kg: 8, prev: "8 × 13" },
    { exId: "curl", sets: 3, reps: 12, kg: 12, prev: "12 × 10" },
  ],
};

export const WORKOUT_HISTORY = [
  { name: "Lower B", ago: 3, min: 58, volume: 6120, pr: "Squat 105 kg" },
  { name: "Upper B", ago: 4, min: 64, volume: 5880 },
  { name: "Lower A", ago: 6, min: 61, volume: 6300 },
  { name: "Upper A", ago: 7, min: 63, volume: 5720 },
];

// Loop around Monas park, Jakarta (~5.2 km)
export const ROUTE: [number, number][] = [
  [-6.1702, 106.824], [-6.1702, 106.828], [-6.1702, 106.832], [-6.1712, 106.8333], [-6.1745, 106.8333],
  [-6.1785, 106.8333], [-6.1825, 106.8333], [-6.1835, 106.832], [-6.1835, 106.828], [-6.1835, 106.824],
  [-6.1825, 106.8226], [-6.1785, 106.8226], [-6.1745, 106.8226], [-6.1712, 106.8226], [-6.1702, 106.824],
];

export const RUN_HISTORY = [
  { ago: 3, kind: "Tempo", km: 5.2, sec: 1716, elev: 42, src: "GPS", splits: [344, 334, 331, 322, 312, 73] },
  { ago: 6, kind: "Long run", km: 8.2, sec: 2936, elev: 61, src: "GPS" },
  { ago: 8, kind: "Treadmill", km: 5.0, sec: 1680, elev: 0, src: "Manual" },
  { ago: 10, kind: "Easy", km: 6.1, sec: 2257, elev: 38, src: "GPS" },
];

export const WEIGHT_90D = [76.0, 75.6, 75.3, 75.1, 74.8, 74.6, 74.2, 74.0, 73.7, 73.5, 73.2, 72.9, 72.4];
export const BODYFAT_90D = [21.5, 21.2, 21.0, 20.7, 20.5, 20.3, 20.0, 19.9, 19.8, 19.6, 19.3, 19.1, 18.9];
export const PACE_8W = [366, 361, 357, 352, 350, 346, 345, 342]; // sec per km

export type SchedKind = "W" | "R" | "M" | "V" | "X";
export interface SchedEvent { id: string; day: number; k: SchedKind; time: string; title: string; status: "done" | "planned" | "conflict"; repeat: string }
export const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
// day = 0 (Monday) … 6 (Sunday) of the current week
export const EVENTS: SchedEvent[] = [
  { id: "r1", day: 0, k: "R", time: "06:00", title: "Easy run 5 km", status: "done", repeat: "Mingguan" },
  { id: "v1", day: 0, k: "V", time: "20:00", title: "Mobility 15 menit", status: "done", repeat: "Harian" },
  { id: "m1", day: 1, k: "M", time: "07:00", title: "Sarapan", status: "done", repeat: "Harian" },
  { id: "m2", day: 1, k: "M", time: "12:30", title: "Makan siang", status: "done", repeat: "Harian" },
  { id: "w2", day: 1, k: "W", time: "17:30", title: "Upper A", status: "planned", repeat: "Sen & Kam" },
  { id: "m3", day: 1, k: "M", time: "19:30", title: "Makan malam", status: "planned", repeat: "Harian" },
  { id: "r2", day: 2, k: "R", time: "06:00", title: "Easy run 5 km", status: "planned", repeat: "Mingguan" },
  { id: "x1", day: 3, k: "X", time: "—", title: "Rest day", status: "planned", repeat: "Mingguan" },
  { id: "v2", day: 3, k: "V", time: "20:00", title: "Stretching 20 menit", status: "planned", repeat: "Mingguan" },
  { id: "w3", day: 4, k: "W", time: "17:30", title: "Lower A", status: "planned", repeat: "Mingguan" },
  { id: "r3", day: 4, k: "R", time: "18:45", title: "Interval 6×400 m", status: "conflict", repeat: "Mingguan" },
  { id: "w4", day: 5, k: "W", time: "08:00", title: "Upper B", status: "planned", repeat: "Mingguan" },
  { id: "r4", day: 6, k: "R", time: "06:00", title: "Long run 8 km", status: "planned", repeat: "Mingguan" },
];
export const KIND_COLOR: Record<SchedKind, string> = { W: "var(--accent)", R: "#f5a524", M: "#9ca3af", V: "#6ba6ff", X: "#5a5a5a" };
