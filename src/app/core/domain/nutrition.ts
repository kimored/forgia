import type { Food, FoodTag, MealOption, Nutrition, Portion, Unit } from '../models/plan';

/**
 * Valori nutrizionali indicativi (tabelle CREA / etichette tipiche), per 100 g o 100 ml;
 * per gli alimenti a pezzi (unità "pz") i valori sono per pezzo.
 * Servono a confrontare i pasti tra loro, non a sostituire il nutrizionista.
 */
/** kcal, proteine (p), carboidrati (c), grassi (f) in grammi. */
export type Macros = Nutrition;

export const ZERO: Macros = { kcal: 0, p: 0, c: 0, f: 0 };

interface DbFood {
  id: string;
  name: string;
  unit?: Unit;
  n: [kcal: number, p: number, c: number, f: number];
  tags?: FoodTag[];
  /** Altri nomi per riconoscere un alimento di un piano importato. */
  aliases?: string[];
}

/** Alimenti noti: quelli del piano di esempio e altri comuni per costruire pasti. */
const DB: DbFood[] = [
  // Colazione e spuntini
  {
    id: 'latte',
    name: 'Latte parzialmente scremato',
    unit: 'ml',
    n: [46, 3.3, 4.9, 1.6],
    tags: ['latticini'],
    aliases: ['latte'],
  },
  {
    id: 'latte-vegetale',
    name: 'Bevanda di soia',
    unit: 'ml',
    n: [40, 3.3, 2.5, 1.8],
    aliases: ['soia', 'latte di soia'],
  },
  { id: 'muesli', name: 'Muesli', n: [400, 10, 63, 11], tags: ['cereali'], aliases: ['muesli'] },
  {
    id: 'fiocchi-avena',
    name: "Fiocchi d'avena",
    n: [372, 13, 60, 7],
    tags: ['cereali'],
    aliases: ['avena'],
  },
  { id: 'cornflakes', name: 'Corn flakes', n: [378, 7, 84, 0.9], tags: ['cereali'] },
  {
    id: 'fette-biscottate',
    name: 'Fette biscottate',
    n: [395, 11, 72, 6],
    tags: ['cereali'],
    aliases: ['fette biscottate'],
  },
  { id: 'biscotti', name: 'Biscotti secchi', n: [440, 7, 75, 12], aliases: ['biscotti'] },
  {
    id: 'marmellata',
    name: 'Marmellata',
    n: [222, 0.5, 55, 0],
    aliases: ['marmellata', 'confettura'],
  },
  { id: 'miele', name: 'Miele', n: [304, 0.6, 80, 0] },
  { id: 'crema-nocciole', name: 'Crema spalmabile alle nocciole', n: [540, 6, 57, 31] },
  {
    id: 'yogurt-greco',
    name: 'Yogurt greco 0%',
    n: [57, 10, 4, 0.2],
    tags: ['latticini'],
    aliases: ['yogurt greco'],
  },
  {
    id: 'yogurt-bianco',
    name: 'Yogurt bianco intero',
    n: [66, 3.8, 4.3, 3.9],
    tags: ['latticini'],
    aliases: ['yogurt'],
  },
  { id: 'skyr', name: 'Skyr', n: [63, 11, 4, 0.2], tags: ['latticini'] },
  {
    id: 'fiocchi-latte',
    name: 'Fiocchi di latte',
    n: [98, 11, 3.4, 4.3],
    tags: ['latticini'],
    aliases: ['cottage'],
  },
  { id: 'ricotta', name: 'Ricotta vaccina', n: [146, 8.8, 3.5, 11], tags: ['latticini'] },
  { id: 'banana', name: 'Banana', n: [89, 1.1, 23, 0.3], tags: ['frutta'], aliases: ['banana'] },
  { id: 'mela', name: 'Mela', n: [52, 0.3, 14, 0.2], tags: ['frutta'] },
  {
    id: 'frutta',
    name: 'Frutta di stagione',
    n: [50, 0.6, 12, 0.2],
    tags: ['frutta'],
    aliases: ['frutta'],
  },
  { id: 'frutti-bosco', name: 'Frutti di bosco', n: [45, 1, 9, 0.5], tags: ['frutta'] },
  { id: 'mandorle', name: 'Mandorle', n: [603, 22, 4.6, 55], aliases: ['mandorle'] },
  { id: 'noci', name: 'Noci', n: [689, 14, 5, 68], aliases: ['noci'] },
  { id: 'nocciole', name: 'Nocciole', n: [655, 14, 6, 64], aliases: ['nocciole'] },
  {
    id: 'frutta-secca-mista',
    name: 'Frutta secca mista',
    n: [620, 18, 10, 55],
    aliases: ['frutta secca'],
  },
  { id: 'cioccolato-fondente', name: 'Cioccolato fondente 70%', n: [580, 8, 34, 42] },
  { id: 'barretta-proteica', name: 'Barretta proteica', n: [360, 33, 35, 10] },
  {
    id: 'proteine',
    name: 'Proteine in polvere (whey isolate)',
    n: [370, 85, 4, 1.5],
    aliases: ['proteine', 'whey'],
  },
  { id: 'creatina', name: 'Creatina monoidrato', n: [0, 0, 0, 0], aliases: ['creatina'] },
  { id: 'acqua', name: 'Acqua', unit: 'ml', n: [0, 0, 0, 0], aliases: ['acqua'] },
  // Pane e cereali
  { id: 'pane', name: 'Pane', n: [265, 8.5, 53, 1.5], tags: ['cereali'], aliases: ['pane'] },
  { id: 'pane-integrale', name: 'Pane integrale', n: [224, 7.5, 41, 1.3], tags: ['cereali'] },
  { id: 'piadina', name: 'Piadina', n: [310, 8, 50, 9], tags: ['cereali'] },
  {
    id: 'pasta',
    name: 'Pasta di semola (cruda)',
    n: [353, 12, 72, 1.5],
    tags: ['cereali'],
    aliases: ['pasta', 'spaghetti', 'penne'],
  },
  {
    id: 'pasta-integrale',
    name: 'Pasta integrale (cruda)',
    n: [337, 13, 66, 2.5],
    tags: ['cereali'],
  },
  {
    id: 'riso',
    name: 'Riso (crudo)',
    n: [332, 6.7, 80, 0.4],
    tags: ['cereali'],
    aliases: ['riso'],
  },
  { id: 'riso-basmati', name: 'Riso basmati (crudo)', n: [350, 7.5, 78, 0.6], tags: ['cereali'] },
  { id: 'farro', name: 'Farro (crudo)', n: [335, 15, 67, 2.5], tags: ['cereali'] },
  { id: 'cous-cous', name: 'Cous cous (crudo)', n: [360, 12.5, 72, 1.5], tags: ['cereali'] },
  { id: 'gnocchi', name: 'Gnocchi di patate', n: [150, 4, 33, 0.3], tags: ['cereali'] },
  {
    id: 'tortellini',
    name: 'Tortellini freschi',
    n: [300, 12, 45, 8],
    tags: ['cereali'],
    aliases: ['tortellini'],
  },
  {
    id: 'tagliolini',
    name: "Tagliolini all'uovo",
    n: [366, 13, 70, 3],
    tags: ['cereali'],
    aliases: ['tagliolini'],
  },
  {
    id: 'pastina',
    name: 'Pastina',
    n: [353, 12, 72, 1.5],
    tags: ['cereali'],
    aliases: ['pastina'],
  },
  { id: 'patate', name: 'Patate', n: [77, 2, 17, 0.1], aliases: ['patate'] },
  { id: 'patate-dolci', name: 'Patate dolci', n: [86, 1.6, 20, 0.1] },
  // Condimenti
  {
    id: 'brodo',
    name: 'Brodo di carne',
    unit: 'ml',
    n: [5, 0.6, 0.2, 0.2],
    tags: ['brodo'],
    aliases: ['brodo'],
  },
  {
    id: 'passata',
    name: 'Passata di pomodoro',
    n: [24, 1.3, 4, 0.2],
    aliases: ['passata', 'pomodoro'],
  },
  { id: 'olio', name: "Olio extravergine d'oliva", n: [899, 0, 0, 99.9], aliases: ['olio'] },
  {
    id: 'parmigiano',
    name: 'Parmigiano',
    n: [392, 33, 0, 28],
    tags: ['latticini'],
    aliases: ['parmigiano', 'grana'],
  },
  { id: 'pesto', name: 'Pesto', n: [500, 5, 5, 50] },
  // Proteine animali
  {
    id: 'uova',
    name: 'Uovo (1 pezzo)',
    unit: 'pz',
    n: [72, 6.3, 0.4, 5],
    tags: ['uova'],
    aliases: ['uova', 'uovo'],
  },
  { id: 'albume', name: "Albume d'uovo", n: [52, 11, 0.7, 0.2] },
  {
    id: 'affettato',
    name: 'Affettato magro',
    n: [170, 26, 0.5, 7],
    tags: ['affettato'],
    aliases: ['affettato', 'prosciutto', 'bresaola', 'fesa'],
  },
  { id: 'bresaola', name: 'Bresaola', n: [151, 32, 0.4, 2.6], tags: ['affettato'] },
  { id: 'prosciutto-cotto', name: 'Prosciutto cotto', n: [215, 20, 1, 15], tags: ['affettato'] },
  {
    id: 'tonno',
    name: 'Tonno al naturale',
    n: [103, 25, 0, 0.5],
    tags: ['pesce'],
    aliases: ['tonno'],
  },
  { id: 'sgombro', name: 'Sgombro al naturale', n: [170, 21, 0, 9.5], tags: ['pesce'] },
  { id: 'gamberi', name: 'Gamberi', n: [71, 13.6, 2.9, 0.6], tags: ['pesce'] },
  { id: 'pancetta', name: 'Pancetta', n: [458, 15, 0, 44], aliases: ['pancetta'] },
  {
    id: 'macinato',
    name: 'Macinato magro di manzo',
    n: [175, 20, 0, 10.5],
    tags: ['carne-rossa'],
    aliases: ['macinato'],
  },
  { id: 'petto-pollo', name: 'Petto di pollo', n: [100, 23, 0, 0.8], aliases: ['pollo'] },
  { id: 'petto-tacchino', name: 'Petto di tacchino', n: [107, 24, 0, 1.2], aliases: ['tacchino'] },
  {
    id: 'cotoletta-pollo',
    name: 'Cotoletta di pollo',
    n: [220, 16, 15, 11],
    aliases: ['cotoletta'],
  },
  {
    id: 'hamburger-manzo',
    name: 'Hamburger di manzo',
    n: [200, 19, 0, 13.5],
    tags: ['carne-rossa'],
    aliases: ['hamburger'],
  },
  {
    id: 'fettina-vitello',
    name: 'Fettina di vitello',
    n: [107, 21, 0, 2.5],
    tags: ['carne-rossa'],
    aliases: ['vitello'],
  },
  {
    id: 'salsiccia',
    name: 'Salsiccia',
    n: [304, 15.4, 0.6, 26.7],
    tags: ['carne-rossa', 'salsiccia'],
    aliases: ['salsiccia', 'salsicce'],
  },
  {
    id: 'lesso-manzo',
    name: 'Lesso di manzo',
    n: [210, 28, 0, 11],
    tags: ['carne-rossa'],
    aliases: ['lesso'],
  },
  { id: 'lesso-pollo', name: 'Lesso di pollo', n: [160, 25, 0, 6.5] },
  { id: 'arrosto-maiale', name: 'Lonza di maiale', n: [146, 22, 0, 6] },
  {
    id: 'orata',
    name: 'Orata o spigola',
    n: [121, 20, 1, 4],
    tags: ['pesce'],
    aliases: ['orata', 'spigola', 'branzino'],
  },
  { id: 'salmone', name: 'Salmone', n: [185, 18.4, 1, 12], tags: ['pesce'], aliases: ['salmone'] },
  {
    id: 'merluzzo',
    name: 'Merluzzo',
    n: [71, 17, 0, 0.3],
    tags: ['pesce'],
    aliases: ['merluzzo', 'nasello'],
  },
  { id: 'mozzarella', name: 'Mozzarella', n: [253, 18.7, 0.7, 19.5], tags: ['latticini'] },
  { id: 'mozzarella-light', name: 'Mozzarella light', n: [163, 20, 1, 9], tags: ['latticini'] },
  { id: 'feta', name: 'Feta', n: [250, 15.6, 1.5, 20], tags: ['latticini'] },
  // Legumi e proteine vegetali
  {
    id: 'lenticchie',
    name: 'Lenticchie in scatola (sgocciolate)',
    n: [91, 7, 13, 0.5],
    tags: ['legume'],
    aliases: ['lenticchie'],
  },
  {
    id: 'fagioli',
    name: 'Fagioli in scatola (sgocciolati)',
    n: [92, 6.5, 13, 0.5],
    tags: ['legume'],
    aliases: ['fagioli'],
  },
  {
    id: 'ceci',
    name: 'Ceci in scatola (sgocciolati)',
    n: [120, 7, 16, 2.4],
    tags: ['legume'],
    aliases: ['ceci'],
  },
  { id: 'edamame', name: 'Edamame', n: [121, 12, 9, 5], tags: ['legume'] },
  {
    id: 'lupini',
    name: 'Lupini (vongole lupino, sgusciate)',
    n: [72, 10, 2.2, 2.5],
    tags: ['pesce'],
    aliases: ['lupini'],
  },
  { id: 'tofu', name: 'Tofu', n: [145, 15, 2, 9] },
  { id: 'hummus', name: 'Hummus', n: [250, 7, 14, 18], tags: ['legume'] },
  // Verdure
  {
    id: 'insalata',
    name: 'Insalata',
    n: [15, 1.4, 2.2, 0.2],
    tags: ['verdura'],
    aliases: ['insalata', 'lattuga'],
  },
  { id: 'carote', name: 'Carote', n: [41, 0.9, 7.6, 0.2], tags: ['verdura'], aliases: ['carote'] },
  {
    id: 'spinaci',
    name: 'Spinaci',
    n: [23, 2.9, 1.1, 0.4],
    tags: ['verdura'],
    aliases: ['spinaci'],
  },
  {
    id: 'verza',
    name: 'Verza',
    n: [27, 2, 4, 0.1],
    tags: ['cavolo', 'verdura'],
    aliases: ['verza', 'cavolo'],
  },
  {
    id: 'friarielli',
    name: 'Friarielli',
    n: [22, 2.8, 2, 0.4],
    tags: ['verdura'],
    aliases: ['friarielli', 'cime di rapa'],
  },
  {
    id: 'minestrone',
    name: 'Minestrone di verdure',
    n: [40, 1.8, 6, 0.8],
    tags: ['verdura'],
    aliases: ['minestrone'],
  },
  { id: 'broccoli', name: 'Broccoli', n: [34, 2.8, 4, 0.4], tags: ['verdura', 'cavolo'] },
  { id: 'pomodori', name: 'Pomodori', n: [18, 0.9, 3, 0.2], tags: ['verdura'] },
  { id: 'peperoni', name: 'Peperoni', n: [26, 0.9, 4.2, 0.3], tags: ['verdura'] },
  { id: 'funghi', name: 'Funghi champignon', n: [22, 3, 1, 0.3], tags: ['verdura'] },
  { id: 'finocchi', name: 'Finocchi', n: [31, 1.2, 7, 0.2], tags: ['verdura'], aliases: ['finocchi', 'finocchio'] },
  { id: 'bieta', name: 'Bieta', n: [19, 1.8, 3.7, 0.2], tags: ['verdura'], aliases: ['bieta', 'bietola'] },
  { id: 'scarola', name: 'Scarola', n: [17, 1.3, 3.4, 0.2], tags: ['verdura'], aliases: ['scarola', 'indivia'] },
  { id: 'polpo', name: 'Polpo', n: [82, 15, 2.2, 1], tags: ['pesce'], aliases: ['polpo'] },
  { id: 'seppia', name: 'Seppie', n: [79, 16, 0.8, 0.7], tags: ['pesce'], aliases: ['seppia', 'seppie'] },
  { id: 'hamburger-pollo', name: 'Hamburger di pollo o tacchino', n: [140, 19, 2, 6], aliases: ['hamburger di pollo', 'hamburger di tacchino'] },
  { id: 'budino-proteico', name: 'Budino proteico (1 vasetto)', unit: 'pz', n: [160, 20, 15, 3], aliases: ['budino proteico'] },
  { id: 'tisana-finocchio', name: 'Tisana al finocchio', unit: 'pz', n: [2, 0, 0, 0] },
  { id: 'fagiolini', name: 'Fagiolini', n: [31, 1.8, 4.5, 0.1], tags: ['verdura'] },
];

const byId = new Map(DB.map((d) => [d.id, d]));
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z ]/g, ' ')
    .trim();

const asMacros = (n: DbFood['n']): Macros => ({ kcal: n[0], p: n[1], c: n[2], f: n[3] });

/** Alimenti della banca dati interna, come Food del piano (per i pasti creati dall'utente). */
export const FOOD_DB: Food[] = DB.map((d) => ({
  id: d.id,
  name: d.name,
  unit: d.unit ?? 'g',
  tags: d.tags,
  nutrition: asMacros(d.n),
}));

/** Valori di un alimento: quelli del piano, poi la banca dati per id, poi per nome. */
export function nutritionOf(food: Food | undefined): Macros | null {
  if (!food) return null;
  if (food.nutrition) return food.nutrition;
  const hit = byId.get(food.id);
  if (hit) return asMacros(hit.n);
  const name = norm(food.name);
  for (const d of DB) {
    if ((d.aliases ?? []).some((a) => name.includes(norm(a)))) return asMacros(d.n);
  }
  return null;
}

/** Valori di una porzione (0 = "quanto basta": non conta). */
export function portionMacros(food: Food | undefined, qty: number): Macros {
  const n = nutritionOf(food);
  if (!n || !food || qty <= 0) return ZERO;
  const k = food.unit === 'pz' ? qty : qty / 100;
  return { kcal: n.kcal * k, p: n.p * k, c: n.c * k, f: n.f * k, sugar: (n.sugar ?? 0) * k };
}

export function sumMacros(list: Macros[]): Macros {
  return list.reduce(
    (a, b) => ({
      kcal: a.kcal + b.kcal,
      p: a.p + b.p,
      c: a.c + b.c,
      f: a.f + b.f,
      sugar: (a.sugar ?? 0) + (b.sugar ?? 0),
    }),
    ZERO,
  );
}

export function portionsMacros(
  foods: (id: string) => Food | undefined,
  portions: readonly Portion[],
): Macros {
  return sumMacros(portions.map((p) => portionMacros(foods(p.food), p.qty)));
}

export function mealMacros(
  foods: (id: string) => Food | undefined,
  meal: MealOption | null | undefined,
): Macros {
  return meal ? portionsMacros(foods, meal.portions) : ZERO;
}

/**
 * Distanza tra due pasti per la sostituzione: conta soprattutto la differenza di proteine
 * e carboidrati, un po' le calorie. 0 = identici.
 */
export function macroDistance(
  a: Macros,
  b: Macros,
  focus: 'bilanciato' | 'proteine' | 'carboidrati' = 'bilanciato',
): number {
  const w =
    focus === 'proteine' ? [3, 0.6, 0.3] : focus === 'carboidrati' ? [0.6, 3, 0.3] : [2, 1.5, 0.6];
  const dp = Math.abs(a.p - b.p) / Math.max(10, b.p);
  const dc = Math.abs(a.c - b.c) / Math.max(15, b.c);
  const dk = Math.abs(a.kcal - b.kcal) / Math.max(150, b.kcal);
  return w[0] * dp + w[1] * dc + w[2] * dk;
}

export const round = (n: number) => Math.round(n);

export function macrosLine(m: Macros): string {
  const sugar = m.sugar && m.sugar >= 1 ? ` (zuccheri ${round(m.sugar)})` : '';
  return `${round(m.kcal)} kcal · P ${round(m.p)} · C ${round(m.c)}${sugar} · G ${round(m.f)}`;
}

/** "+5 g prot." / "−12 g carb." rispetto a un riferimento (vuoto se differenza trascurabile). */
export function deltaLine(m: Macros, ref: Macros): string {
  const parts: string[] = [];
  const d = (v: number, label: string, min: number) => {
    const x = Math.round(v);
    if (Math.abs(x) >= min) parts.push(`${x > 0 ? '+' : '−'}${Math.abs(x)} ${label}`);
  };
  d(m.p - ref.p, 'P', 3);
  d(m.c - ref.c, 'C', 5);
  d(m.kcal - ref.kcal, 'kcal', 40);
  return parts.join(' · ');
}

// ---------- Proteine del giorno e shaker ----------

export interface DayMealLike {
  slot: string;
  free: boolean;
  portions: readonly Portion[];
  option: MealOption | null;
  log?: { status: string };
}

export interface ProteinSwap {
  slot: string;
  optionId: string;
  title: string;
  gain: number;
  kcal: number;
}

export interface ProteinAdvice {
  total: Macros;
  target: number;
  /** Proteine senza il pasto post-allenamento (shaker). */
  withoutPost: number;
  /** Il post-allenamento c'è oggi (giorno di palestra). */
  hasPost: boolean;
  /** Lo shaker serve per arrivare all'obiettivo. */
  shakeNeeded: boolean;
  /** Proposta per arrivare all'obiettivo cambiando un pasto ancora da fare. */
  swap: ProteinSwap | null;
}

/**
 * Bilancio proteico del giorno: dice se lo shaker serve davvero e, se mancano proteine
 * (es. allenamento spostato e niente shaker), propone il cambio di un pasto ancora da fare.
 */
export function proteinAdvice(
  foods: (id: string) => Food | undefined,
  meals: readonly DayMealLike[],
  target: number,
  postSlot: string | undefined,
  candidates: (slot: string) => MealOption[],
): ProteinAdvice {
  const eaten = meals.filter((m) => !m.free && m.log?.status !== 'skipped');
  const total = sumMacros(eaten.map((m) => portionsMacros(foods, m.portions)));
  const post = eaten.find((m) => m.slot === postSlot);
  const withoutPost = total.p - (post ? portionsMacros(foods, post.portions).p : 0);
  const missing = target - total.p;
  let swap: ProteinSwap | null = null;
  if (missing > 10) {
    for (const m of eaten) {
      if (m.log?.status === 'done' || m.slot === postSlot || !m.option) continue;
      const cur = portionsMacros(foods, m.portions);
      for (const o of candidates(m.slot)) {
        if (o.id === m.option.id) continue;
        const n = mealMacros(foods, o);
        const gain = n.p - cur.p;
        const dk = n.kcal - cur.kcal;
        if (gain < 8 || dk > 300) continue;
        // Meglio chi copre il deficit con meno calorie in più.
        const score = Math.min(gain, missing) - Math.max(0, dk) / 40;
        const best = swap ? Math.min(swap.gain, missing) - Math.max(0, swap.kcal) / 40 : -Infinity;
        if (score > best) swap = { slot: m.slot, optionId: o.id, title: o.title, gain, kcal: dk };
      }
    }
  }
  return {
    total,
    target,
    withoutPost,
    hasPost: !!post,
    shakeNeeded: !!post && withoutPost < target,
    swap,
  };
}
