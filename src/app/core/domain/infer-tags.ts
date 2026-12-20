import type { FoodTag } from '../models/plan';

/**
 * Riconosce le categorie del piano (carne rossa, pesce, legumi…) da un testo libero: il nome
 * di un pasto o di un alimento aggiunto dall'utente. Semplici parole chiave: gratis, offline.
 */
const RULES: { tag: FoodTag; words: string[]; unless?: string[] }[] = [
  {
    tag: 'carne-rossa',
    words: [
      'salsicc', 'manzo', 'vitell', 'scottona', 'bistecc', 'tagliata', 'hamburger', 'burger', 'maiale',
      'lonza', 'porchetta', 'kebab', 'ragu', 'macinat', 'polpett', 'spezzatino', 'cotechino', 'agnello',
      'fiorentina', 'costin', 'pulled pork', 'brasato', 'bollito', 'lesso di manzo', 'cheeseburger',
    ],
    unless: ['burger di pollo', 'hamburger di pollo', 'hamburger di tacchino', 'burger di tacchino', 'burger veg', 'vegetal', 'di pesce', 'di salmone', 'di tonno'],
  },
  { tag: 'salsiccia', words: ['salsicc'] },
  {
    tag: 'pesce',
    words: [
      'pesce', 'tonno', 'salmone', 'merluzzo', 'orata', 'spigola', 'branzino', 'gamber', 'polpo', 'seppi',
      'calamar', 'cozze', 'vongol', 'sushi', 'sashimi', 'nigiri', 'uramaki', 'hosomaki', 'temaki', 'poke',
      'sgombro', 'acciugh', 'alici', 'frutti di mare', 'baccal', 'pesce spada', 'lupini', 'trota', 'nasello',
    ],
  },
  { tag: 'legume', words: ['fagiol', 'ceci', 'lenticch', 'fave', 'hummus', 'falafel', 'edamame', 'legum', 'cicerchi'] },
  { tag: 'uova', words: ['uovo', 'uova', 'frittata', 'omelette', 'carbonara', 'occhio di bue'] },
  {
    tag: 'affettato',
    words: ['prosciutto', 'salame', 'mortadella', 'speck', 'bresaola', 'affettat', 'coppa', 'salumi', 'pancetta', 'guanciale', 'nduja'],
  },
  { tag: 'cavolo', words: ['verza', 'cavol', 'broccol', 'cime di rapa', 'friariell', 'cavolfior', 'crauti'] },
  {
    tag: 'pomodoro',
    words: ['pomodor', 'sugo', 'passata', 'ragu', 'amatriciana', 'marinara', 'arrabbiata', 'pizza', 'parmigiana', 'lasagn', 'sorrentina', 'salsa rossa'],
    unless: ['pizza bianca', 'pomodorini', 'pomodori freschi'],
  },
];

export function normText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function inferTags(text: string): FoodTag[] {
  const t = normText(text);
  if (!t) return [];
  const out: FoodTag[] = [];
  for (const r of RULES) {
    if (!r.words.some((w) => t.includes(w))) continue;
    // "hamburger di pollo" non è carne rossa; "salsa e salsicce" sì.
    const blockers = (r.unless ?? []).filter((u) => t.includes(u));
    if (blockers.length && !r.words.some((w) => t.replace(new RegExp(blockers.join('|'), 'g'), ' ').includes(w))) continue;
    out.push(r.tag);
  }
  return out;
}
