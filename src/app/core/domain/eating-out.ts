import type { Food } from '../models/plan';

/**
 * Cibi "fuori casa" (panini, fast food, pizzeria, bar) in porzioni tipiche: chi mangia fuori
 * non conosce i grammi, sceglie gli ingredienti e l'app stima i valori.
 * Valori indicativi PER PORZIONE (unità "pz"): kcal, proteine, carboidrati, grassi, zuccheri.
 */
export type OutGroup =
  'base' | 'carne' | 'formaggi' | 'verdure' | 'extra' | 'salse' | 'contorni' | 'bevande' | 'dolci';

export const OUT_GROUPS: { id: OutGroup; label: string; hint?: string }[] = [
  { id: 'base', label: 'Pane / base', hint: 'Il pane del panino o la base' },
  { id: 'carne', label: 'Con… carne, pesce, proteine' },
  { id: 'formaggi', label: 'Formaggi' },
  { id: 'verdure', label: 'Verdure' },
  { id: 'extra', label: 'Extra' },
  { id: 'salse', label: 'Salse' },
  { id: 'contorni', label: 'Contorni e fritti' },
  { id: 'bevande', label: 'Da bere' },
  { id: 'dolci', label: 'Dolci e caffè' },
];

export interface OutItem {
  id: string;
  name: string;
  /** Porzione tipica, come si vede nel locale. */
  portion: string;
  group: OutGroup;
  n: [kcal: number, p: number, c: number, f: number, sugar: number];
}

const I = (
  group: OutGroup,
  id: string,
  name: string,
  portion: string,
  n: OutItem['n'],
): OutItem => ({
  id: `fuori-${id}`,
  name,
  portion,
  group,
  n,
});

export const OUT_ITEMS: OutItem[] = [
  // Pane / base
  I('base', 'bun-artigianale', 'Bun artigianale', '~80 g', [240, 8, 42, 4, 5]),
  I('base', 'bun-brioche', 'Bun brioche', '~85 g', [280, 8, 44, 8, 8]),
  I('base', 'bun-fastfood', 'Panino del fast food (con sesamo)', '~60 g', [170, 6, 30, 3, 4]),
  I('base', 'rosetta', 'Rosetta / michetta', '~70 g', [190, 6, 40, 1, 1]),
  I('base', 'ciabatta', 'Ciabatta', '~100 g', [270, 9, 52, 3, 1]),
  I('base', 'baguette', 'Baguette / filoncino', '~100 g', [270, 9, 54, 2, 2]),
  I('base', 'pane-casereccio', 'Pane casereccio (2 fette spesse)', '~100 g', [265, 9, 53, 2, 1]),
  I('base', 'focaccia', 'Focaccia', '~100 g', [300, 7, 40, 12, 1]),
  I('base', 'piadina', 'Piadina', '~100 g', [320, 8, 50, 10, 1]),
  I('base', 'pane-arabo', 'Pane arabo / pita (kebab)', '~90 g', [250, 8, 48, 2, 1]),
  I('base', 'wrap', 'Wrap / tortilla', '~70 g', [210, 6, 35, 5, 2]),
  I('base', 'tramezzino', 'Pane da tramezzino', '2 fette', [130, 4, 24, 2, 2]),
  I('base', 'toast', 'Pane da toast', '2 fette', [150, 5, 27, 2, 3]),
  I('base', 'pizza-margherita', 'Pizza margherita', 'intera', [800, 32, 105, 26, 6]),
  I('base', 'pizza-rossa', 'Pizza rossa / marinara', 'intera', [650, 18, 110, 14, 6]),
  I('base', 'pizza-bianca', 'Pizza bianca (con mozzarella)', 'intera', [780, 30, 98, 28, 2]),
  I('base', 'trancio-pizza', 'Trancio di pizza al taglio', '1 trancio', [300, 11, 40, 10, 2]),
  I('base', 'insalatona', 'Base insalatona (verdure miste)', '1 piatto', [40, 2, 6, 1, 3]),
  I('base', 'riso-poke', 'Riso (poke / bowl)', '~150 g cotto', [200, 4, 44, 1, 0]),
  // Carne, pesce, proteine
  I('carne', 'scottona', 'Hamburger di scottona', '~180 g', [450, 36, 0, 34, 0]),
  I('carne', 'hamburger', 'Hamburger di manzo', '~120 g', [290, 24, 0, 21, 0]),
  I('carne', 'hamburger-fastfood', 'Hamburger del fast food', '~90 g', [220, 18, 0, 16, 0]),
  I('carne', 'pollo-griglia', 'Pollo alla griglia', '~120 g', [160, 30, 0, 4, 0]),
  I('carne', 'pollo-fritto', 'Pollo fritto / crispy', '~120 g', [300, 22, 16, 16, 0]),
  I('carne', 'cotoletta', 'Cotoletta', '~120 g', [300, 18, 18, 17, 0]),
  I('carne', 'pulled-pork', 'Pulled pork', '~100 g', [220, 22, 6, 12, 5]),
  I('carne', 'porchetta', 'Porchetta', '~80 g', [230, 15, 0, 19, 0]),
  I('carne', 'salsiccia', 'Salsiccia', '~120 g', [360, 18, 1, 32, 0]),
  I('carne', 'kebab', 'Carne kebab', '~150 g', [330, 27, 3, 23, 0]),
  I('carne', 'wurstel', 'Würstel', '1 (~50 g)', [140, 6, 1, 12, 0]),
  I('carne', 'crudo', 'Prosciutto crudo', '~50 g', [130, 13, 0, 9, 0]),
  I('carne', 'cotto', 'Prosciutto cotto', '~50 g', [105, 10, 0, 7, 0]),
  I('carne', 'mortadella', 'Mortadella', '~50 g', [160, 8, 0, 14, 0]),
  I('carne', 'salame', 'Salame', '~40 g', [160, 9, 0, 14, 0]),
  I('carne', 'salame-piccante', 'Salame piccante / spianata', '~40 g', [170, 9, 0, 15, 0]),
  I('carne', 'speck', 'Speck', '~40 g', [120, 11, 0, 8, 0]),
  I('carne', 'bresaola', 'Bresaola', '~50 g', [75, 16, 0, 1, 0]),
  I('carne', 'tacchino', 'Fesa di tacchino', '~50 g', [55, 11, 0, 1, 0]),
  I('carne', 'tonno', 'Tonno', '~60 g', [115, 15, 0, 6, 0]),
  I('carne', 'salmone', 'Salmone (affumicato o crudo)', '~60 g', [110, 12, 0, 7, 0]),
  I('carne', 'gamberi', 'Gamberi', '~80 g', [70, 15, 1, 1, 0]),
  I('carne', 'uovo', 'Uovo (sodo o all’occhio)', '1', [90, 6, 0, 7, 0]),
  I('carne', 'falafel', 'Falafel', '4 pezzi', [330, 13, 32, 18, 0]),
  I('carne', 'burger-veg', 'Burger vegetale', '~110 g', [250, 18, 8, 16, 1]),
  // Formaggi
  I('formaggi', 'cheddar', 'Cheddar', '1 fetta', [80, 5, 0, 7, 0]),
  I('formaggi', 'sottiletta', 'Sottiletta / formaggio fuso', '1 fetta', [55, 3, 1, 4, 1]),
  I('formaggi', 'mozzarella', 'Mozzarella / fiordilatte', '~60 g', [150, 11, 1, 12, 0]),
  I('formaggi', 'provola', 'Provola / scamorza', '~40 g', [140, 10, 0, 11, 0]),
  I('formaggi', 'emmental', 'Emmental / formaggio a fette', '~25 g', [95, 7, 0, 7, 0]),
  I('formaggi', 'gorgonzola', 'Gorgonzola', '~30 g', [105, 6, 0, 9, 0]),
  I('formaggi', 'burrata', 'Burrata / stracciatella', '~60 g', [170, 8, 1, 15, 0]),
  I('formaggi', 'brie', 'Brie', '~30 g', [100, 6, 0, 8, 0]),
  I('formaggi', 'parmigiano', 'Scaglie di grana', '~15 g', [60, 5, 0, 4, 0]),
  I('formaggi', 'feta', 'Feta', '~40 g', [100, 6, 1, 8, 0]),
  // Verdure
  I('verdure', 'lattuga', 'Insalata / lattuga', 'qualche foglia', [3, 0, 0, 0, 0]),
  I('verdure', 'rucola', 'Rucola', 'un pugno', [3, 0, 0, 0, 0]),
  I('verdure', 'pomodoro', 'Pomodoro', '2 fette', [5, 0, 1, 0, 1]),
  I('verdure', 'cipolla', 'Cipolla cruda', 'qualche anello', [6, 0, 1, 0, 1]),
  I('verdure', 'cipolla-caramellata', 'Cipolla caramellata', '~40 g', [60, 0, 12, 1, 10]),
  I('verdure', 'cipolla-crispy', 'Cipolla fritta / crispy', '~20 g', [110, 1, 8, 8, 1]),
  I('verdure', 'cetrioli', 'Cetriolini sottaceto', '2–3 fette', [3, 0, 1, 0, 0]),
  I('verdure', 'jalapenos', 'Jalapeños', 'qualche fetta', [4, 0, 1, 0, 0]),
  I('verdure', 'peperoni', 'Peperoni grigliati', '~50 g', [30, 1, 3, 2, 2]),
  I('verdure', 'funghi', 'Funghi trifolati', '~50 g', [40, 2, 2, 3, 0]),
  I('verdure', 'friarielli', 'Friarielli', '~60 g', [50, 2, 2, 4, 0]),
  I('verdure', 'patate-panino', 'Patate al forno (nel panino)', '~60 g', [80, 1, 12, 3, 0]),
  I('verdure', 'avocado', 'Avocado / guacamole', '~40 g', [65, 1, 3, 6, 0]),
  I('verdure', 'crauti', 'Crauti', '~40 g', [8, 0, 1, 0, 0]),
  I('verdure', 'olive', 'Olive', '5–6', [40, 0, 1, 4, 0]),
  // Extra
  I('extra', 'bacon', 'Bacon croccante', '2 fette', [110, 7, 0, 9, 0]),
  I('extra', 'pancetta', 'Pancetta', '~30 g', [140, 5, 0, 13, 0]),
  I('extra', 'nduja', '’Nduja', '~20 g', [100, 3, 0, 10, 0]),
  I('extra', 'cheese-sauce', 'Salsa al formaggio (cheddar fuso)', '~40 g', [100, 3, 4, 8, 1]),
  // Salse
  I('salse', 'maionese', 'Maionese', '1 bustina / cucchiaio', [140, 0, 0, 15, 0]),
  I('salse', 'ketchup', 'Ketchup', '1 bustina', [22, 0, 5, 0, 4]),
  I('salse', 'senape', 'Senape', '1 bustina', [7, 0, 0, 0, 0]),
  I('salse', 'bbq', 'Salsa barbecue', '1 bustina', [35, 0, 8, 0, 7]),
  I('salse', 'salsa-burger', 'Salsa burger / special', '~20 g', [80, 0, 2, 8, 2]),
  I('salse', 'yogurt', 'Salsa yogurt (kebab)', '~30 g', [40, 1, 2, 3, 1]),
  I('salse', 'piccante', 'Salsa piccante', 'q.b.', [5, 0, 1, 0, 0]),
  I('salse', 'pesto', 'Pesto', '~15 g', [75, 1, 1, 8, 0]),
  I('salse', 'tonnata', 'Salsa tonnata', '~20 g', [90, 2, 1, 9, 0]),
  I('salse', 'rosa', 'Salsa rosa / cocktail', '~20 g', [100, 0, 3, 10, 3]),
  I('salse', 'olio', 'Filo d’olio', '1 cucchiaino', [45, 0, 0, 5, 0]),
  I('salse', 'crema-pistacchio', 'Crema di pistacchio', '~20 g', [110, 3, 6, 8, 4]),
  // Contorni e fritti
  I('contorni', 'patatine', 'Patatine fritte (porzione media)', '~150 g', [460, 5, 55, 24, 0]),
  I('contorni', 'patatine-dolci', 'Patatine dolci fritte', '~150 g', [400, 4, 50, 20, 8]),
  I('contorni', 'crocchette', 'Crocchette di patate', '3', [220, 3, 24, 12, 0]),
  I('contorni', 'anelli-cipolla', 'Anelli di cipolla', '6', [280, 4, 30, 16, 4]),
  I('contorni', 'nuggets', 'Nuggets di pollo', '6', [270, 15, 16, 16, 0]),
  I('contorni', 'alette', 'Alette di pollo', '4', [340, 28, 4, 24, 0]),
  I('contorni', 'mozzarelline', 'Mozzarelline fritte', '4', [280, 11, 20, 17, 0]),
  I('contorni', 'olive-ascolane', 'Olive ascolane', '6', [300, 8, 20, 20, 0]),
  I('contorni', 'supplì', 'Supplì / arancino', '1', [300, 9, 38, 12, 1]),
  I('contorni', 'insalata', 'Insalata di contorno', '1 ciotola', [30, 1, 4, 1, 2]),
  // Bevande
  I('bevande', 'acqua', 'Acqua', 'qualsiasi', [0, 0, 0, 0, 0]),
  I('bevande', 'cola', 'Coca-Cola / cola', 'lattina 330 ml', [139, 0, 35, 0, 35]),
  I('bevande', 'cola-zero', 'Cola zero / light', 'lattina 330 ml', [1, 0, 0, 0, 0]),
  I('bevande', 'aranciata', 'Aranciata / Fanta', 'lattina 330 ml', [145, 0, 36, 0, 36]),
  I('bevande', 'the', 'Tè freddo', 'lattina 330 ml', [100, 0, 25, 0, 25]),
  I('bevande', 'succo', 'Succo di frutta', '200 ml', [110, 0, 26, 0, 24]),
  I('bevande', 'energy', 'Energy drink', 'lattina 250 ml', [115, 0, 28, 0, 27]),
  I('bevande', 'birra-piccola', 'Birra piccola', '200 ml', [86, 1, 7, 0, 0]),
  I('bevande', 'birra-media', 'Birra media', '400 ml', [172, 2, 14, 0, 0]),
  I('bevande', 'birra-analcolica', 'Birra analcolica', '330 ml', [75, 1, 16, 0, 7]),
  I('bevande', 'vino', 'Vino', '1 calice', [125, 0, 4, 0, 1]),
  I('bevande', 'spritz', 'Spritz', '1 bicchiere', [160, 0, 15, 0, 13]),
  I('bevande', 'cocktail', 'Cocktail (gin tonic, ecc.)', '1 bicchiere', [200, 0, 15, 0, 14]),
  I('bevande', 'milkshake', 'Milkshake', '~400 ml', [450, 12, 65, 15, 60]),
  // Dolci e caffè
  I('dolci', 'caffe', 'Caffè (amaro)', '1', [2, 0, 0, 0, 0]),
  I('dolci', 'caffe-zucchero', 'Caffè con zucchero', '1', [22, 0, 5, 0, 5]),
  I('dolci', 'cappuccino', 'Cappuccino', '1', [100, 6, 8, 5, 8]),
  I('dolci', 'cornetto', 'Cornetto', '1', [280, 5, 32, 15, 12]),
  I('dolci', 'gelato', 'Gelato (2 gusti)', 'coppetta media', [300, 5, 38, 14, 32]),
  I('dolci', 'tiramisu', 'Tiramisù', '1 porzione', [400, 7, 40, 24, 28]),
  I('dolci', 'brownie', 'Brownie / torta al cioccolato', '1 fetta', [360, 4, 48, 18, 35]),
  I('dolci', 'cheesecake', 'Cheesecake', '1 fetta', [400, 7, 35, 26, 25]),
];

/** I cibi fuori casa come Food (1 "pz" = 1 porzione tipica); non vanno in dispensa. */
export const OUT_FOODS: Food[] = OUT_ITEMS.map((i) => ({
  id: i.id,
  name: i.name,
  unit: 'pz',
  untracked: true,
  nutrition: { kcal: i.n[0], p: i.n[1], c: i.n[2], f: i.n[3], sugar: i.n[4] },
}));
