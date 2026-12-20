import type { Food, FoodTag } from '../models/plan';
import { inferTags, normText } from './infer-tags';

/**
 * Cibi "fuori casa" (panini, fast food, pizzeria, bar) in porzioni tipiche: chi mangia fuori
 * non conosce i grammi, sceglie gli ingredienti e l'app stima i valori.
 * Valori indicativi PER PORZIONE (unità "pz"): kcal, proteine, carboidrati, grassi, zuccheri.
 */
export type OutGroup =
  | 'piatti'
  | 'pizza'
  | 'sushi'
  | 'base'
  | 'carne' | 'formaggi' | 'verdure' | 'extra' | 'salse' | 'contorni' | 'bevande' | 'dolci';

export const OUT_GROUPS: { id: OutGroup; label: string; hint?: string }[] = [
  { id: 'piatti', label: 'Piatti pronti', hint: 'Primi e secondi già fatti, a casa o d’asporto' },
  { id: 'pizza', label: 'Pizza' },
  { id: 'sushi', label: 'Sushi e giapponese' },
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
  // Piatti pronti (a casa, rosticceria, delivery): una porzione da piatto
  I('piatti', 'pasta-forno-polpette', 'Pasta al forno con polpettine e ragù', '1 porzione (~350 g)', [620, 30, 62, 27, 7]),
  I('piatti', 'pasta-forno', 'Pasta al forno (ragù e mozzarella)', '1 porzione (~350 g)', [560, 26, 60, 23, 7]),
  I('piatti', 'lasagne', 'Lasagne alla bolognese', '1 porzione (~300 g)', [520, 26, 42, 27, 6]),
  I('piatti', 'cannelloni', 'Cannelloni ricotta e spinaci', '1 porzione (~300 g)', [480, 20, 45, 24, 6]),
  I('piatti', 'pasta-ragu', 'Pasta al ragù', '1 piatto', [560, 25, 80, 15, 8]),
  I('piatti', 'pasta-pomodoro', 'Pasta al pomodoro', '1 piatto', [450, 14, 82, 8, 7]),
  I('piatti', 'carbonara', 'Pasta alla carbonara', '1 piatto', [680, 27, 75, 30, 3]),
  I('piatti', 'amatriciana', 'Pasta all’amatriciana', '1 piatto', [620, 21, 80, 23, 8]),
  I('piatti', 'cacio-pepe', 'Cacio e pepe', '1 piatto', [620, 24, 75, 24, 3]),
  I('piatti', 'gricia', 'Pasta alla gricia', '1 piatto', [640, 24, 75, 27, 3]),
  I('piatti', 'pesto', 'Pasta al pesto', '1 piatto', [600, 18, 78, 23, 3]),
  I('piatti', 'pasta-tonno', 'Pasta al tonno', '1 piatto', [520, 26, 78, 11, 7]),
  I('piatti', 'pasta-salsiccia', 'Pasta con salsiccia (e funghi)', '1 piatto', [650, 25, 78, 26, 5]),
  I('piatti', 'pasta-frutti-mare', 'Spaghetti ai frutti di mare / vongole', '1 piatto', [520, 28, 78, 10, 5]),
  I('piatti', 'pasta-fagioli', 'Pasta e fagioli', '1 piatto', [450, 18, 72, 9, 4]),
  I('piatti', 'gnocchi-sorrentina', 'Gnocchi alla sorrentina', '1 piatto', [560, 20, 80, 18, 8]),
  I('piatti', 'tortellini-panna', 'Tortellini panna e prosciutto', '1 piatto', [700, 25, 65, 37, 4]),
  I('piatti', 'risotto', 'Risotto (funghi, zafferano…)', '1 piatto', [550, 13, 80, 18, 2]),
  I('piatti', 'riso-cantonese', 'Riso alla cantonese', '1 piatto', [550, 17, 80, 17, 3]),
  I('piatti', 'parmigiana', 'Parmigiana di melanzane', '1 porzione (~250 g)', [450, 18, 18, 34, 8]),
  I('piatti', 'polpette-sugo', 'Polpette al sugo', '4–5 polpette', [450, 30, 15, 30, 7]),
  I('piatti', 'cotoletta-milanese', 'Cotoletta alla milanese', '1 (~200 g)', [480, 32, 25, 28, 1]),
  I('piatti', 'pollo-arrosto', 'Pollo arrosto (coscia)', '1 coscia', [380, 35, 0, 26, 0]),
  I('piatti', 'arrosto', 'Arrosto / spezzatino', '1 porzione', [380, 35, 6, 23, 3]),
  I('piatti', 'bistecca', 'Bistecca / tagliata di manzo', '~250 g', [480, 60, 0, 26, 0]),
  I('piatti', 'grigliata-mista', 'Grigliata mista di carne', '1 piatto', [700, 55, 2, 52, 0]),
  I('piatti', 'frittura-pesce', 'Frittura di pesce (calamari e gamberi)', '1 porzione', [550, 30, 35, 32, 0]),
  I('piatti', 'pesce-forno', 'Pesce al forno', '1 porzione', [300, 40, 2, 14, 0]),
  I('piatti', 'frittata', 'Frittata', '3 uova', [330, 21, 2, 26, 1]),
  I('piatti', 'zuppa', 'Zuppa / minestrone', '1 piatto', [250, 10, 35, 7, 6]),
  I('piatti', 'insalata-riso', 'Insalata di riso', '1 piatto', [550, 18, 75, 19, 4]),
  // Pizza (intera, ~30 cm)
  I('pizza', 'margherita', 'Margherita', 'intera', [800, 32, 105, 26, 6]),
  I('pizza', 'marinara', 'Marinara / rossa', 'intera', [650, 18, 110, 14, 6]),
  I('pizza', 'bufala', 'Bufala', 'intera', [900, 38, 105, 34, 6]),
  I('pizza', 'diavola', 'Diavola (salame piccante)', 'intera', [970, 41, 106, 41, 6]),
  I('pizza', 'capricciosa', 'Capricciosa', 'intera', [950, 42, 108, 36, 6]),
  I('pizza', 'prosciutto-funghi', 'Prosciutto e funghi', 'intera', [900, 44, 106, 31, 6]),
  I('pizza', 'prosciutto', 'Prosciutto cotto', 'intera', [890, 44, 105, 30, 6]),
  I('pizza', 'crudo-rucola', 'Crudo e rucola (e grana)', 'intera', [950, 48, 105, 35, 6]),
  I('pizza', 'quattro-formaggi', 'Quattro formaggi', 'intera', [1050, 46, 100, 50, 3]),
  I('pizza', 'quattro-stagioni', 'Quattro stagioni', 'intera', [930, 42, 107, 34, 6]),
  I('pizza', 'wurstel-patatine', 'Würstel e patatine', 'intera', [1150, 38, 130, 52, 6]),
  I('pizza', 'tonno-cipolla', 'Tonno e cipolla', 'intera', [920, 47, 108, 31, 8]),
  I('pizza', 'salsiccia-friarielli', 'Salsiccia e friarielli', 'intera', [1000, 44, 100, 46, 3]),
  I('pizza', 'boscaiola', 'Boscaiola (funghi e salsiccia)', 'intera', [1000, 43, 102, 45, 4]),
  I('pizza', 'ortolana', 'Ortolana / verdure', 'intera', [800, 30, 110, 26, 9]),
  I('pizza', 'napoli', 'Napoli (acciughe e capperi)', 'intera', [830, 38, 105, 27, 6]),
  I('pizza', 'tonno-mais', 'Tonno e mais', 'intera', [930, 46, 115, 30, 9]),
  I('pizza', 'pizza-bianca', 'Bianca (con mozzarella)', 'intera', [780, 30, 98, 28, 2]),
  I('pizza', 'calzone', 'Calzone (prosciutto e mozzarella)', '1', [950, 44, 105, 38, 5]),
  I('pizza', 'pizza-fritta', 'Pizza fritta / montanara', '1', [800, 25, 95, 36, 6]),
  I('pizza', 'trancio', 'Trancio di pizza al taglio', '1 trancio', [300, 11, 40, 10, 2]),
  I('pizza', 'pinsa', 'Pinsa (farcita)', '1', [750, 30, 90, 28, 5]),
  I('pizza', 'bordo-ripieno', 'Bordo ripieno (in più)', 'aggiunta', [200, 9, 15, 12, 0]),
  I('pizza', 'doppia-mozzarella', 'Doppia mozzarella (in più)', 'aggiunta', [200, 14, 1, 16, 0]),
  // Sushi e giapponese
  I('sushi', 'nigiri-salmone', 'Nigiri al salmone', '2 pezzi', [110, 6, 14, 3, 2]),
  I('sushi', 'nigiri-tonno', 'Nigiri al tonno / pesce bianco', '2 pezzi', [95, 7, 14, 1, 2]),
  I('sushi', 'nigiri-gambero', 'Nigiri al gambero', '2 pezzi', [90, 6, 15, 1, 2]),
  I('sushi', 'hosomaki', 'Hosomaki (salmone, tonno, cetriolo)', '6 pezzi', [180, 8, 30, 3, 4]),
  I('sushi', 'uramaki', 'Uramaki (california, salmone avocado…)', '8 pezzi', [330, 12, 42, 12, 6]),
  I('sushi', 'uramaki-tempura', 'Uramaki con tempura / philadelphia', '8 pezzi', [430, 13, 48, 20, 6]),
  I('sushi', 'temaki', 'Temaki', '1', [190, 8, 25, 6, 3]),
  I('sushi', 'gunkan', 'Gunkan', '2 pezzi', [140, 6, 15, 6, 2]),
  I('sushi', 'sashimi', 'Sashimi misto', '6–8 fette (~120 g)', [180, 26, 0, 8, 0]),
  I('sushi', 'chirashi', 'Chirashi', '1 ciotola', [550, 30, 80, 12, 8]),
  I('sushi', 'poke', 'Poke bowl', '1 ciotola', [650, 30, 80, 22, 8]),
  I('sushi', 'gyoza', 'Gyoza / ravioli', '4 pezzi', [240, 9, 28, 10, 2]),
  I('sushi', 'edamame', 'Edamame', '1 ciotola', [150, 13, 9, 6, 2]),
  I('sushi', 'tempura', 'Tempura (gamberi e verdure)', '1 porzione', [400, 13, 35, 23, 2]),
  I('sushi', 'involtini-primavera', 'Involtini primavera', '2', [300, 6, 32, 16, 3]),
  I('sushi', 'riso-bianco', 'Riso bianco / gohan', '1 ciotola', [240, 5, 53, 0, 0]),
  I('sushi', 'yakisoba', 'Yakisoba / ramen saltati', '1 piatto', [600, 20, 80, 20, 8]),
  I('sushi', 'ramen', 'Ramen', '1 ciotola', [550, 25, 70, 18, 4]),
  I('sushi', 'salmone-teriyaki', 'Salmone / pollo teriyaki', '1 porzione', [380, 32, 15, 20, 12]),
  I('sushi', 'zuppa-miso', 'Zuppa di miso', '1 ciotola', [40, 3, 5, 1, 1]),
  I('sushi', 'salsa-soia', 'Salsa di soia', '1 ciotolina', [10, 1, 1, 0, 0]),
  I('sushi', 'ayce', 'All you can eat (stima media)', '~30 pezzi + antipasti', [1400, 60, 190, 40, 25]),
  I('sushi', 'mochi', 'Mochi', '2', [200, 3, 38, 4, 22]),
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
export const OUT_FOODS: Food[] = OUT_ITEMS.map((i) => {
  const tags = new Set<FoodTag>(inferTags(i.name));
  // Le pizze rosse hanno il pomodoro anche se il nome non lo dice; il sushi è pesce.
  if (i.group === 'pizza' && !/bianca|fritta|bordo|doppia/i.test(i.name)) tags.add('pomodoro');
  if (i.group === 'sushi' && !/riso bianco|zuppa|soia|mochi|gyoza|edamame|involtini|yakisoba|ramen/i.test(i.name)) tags.add('pesce');
  return {
    id: i.id,
    name: i.name,
    unit: 'pz',
    untracked: true,
    tags: tags.size ? [...tags] : undefined,
    nutrition: { kcal: i.n[0], p: i.n[1], c: i.n[2], f: i.n[3], sugar: i.n[4] },
  };
});

// ---------- Descrizione a testo → voci ----------

const STOP = new Set(
  'con e ed di del della dello delle dei degli al alla alle allo ai agli il la le lo i gli un una uno ho mangiato bevuto preso presa da in per poi anche porzione porzioni piatto intera intero media medio tipo qualche po un po pure piu'.split(' '),
);
/** Parole comuni che non compaiono nei nomi delle voci. */
const ALIASES: Record<string, string> = {
  panino: 'fuori-rosetta',
  panini: 'fuori-rosetta',
  hamburger: 'fuori-hamburger',
  burger: 'fuori-hamburger',
  fritte: 'fuori-patatine',
  coca: 'fuori-cola',
  cocacola: 'fuori-cola',
  fanta: 'fuori-aranciata',
  birra: 'fuori-birra-media',
  sushi: 'fuori-ayce',
  pizza: 'fuori-margherita',
  caffe: 'fuori-caffe',
  gelato: 'fuori-gelato',
  wurstel: 'fuori-wurstel',
  frankfurter: 'fuori-wurstel',
  maio: 'fuori-maionese',
  maionese: 'fuori-maionese',
};
/** Parole troppo generiche per scegliere una voce da sole ("salsa" non è la salsa di soia). */
const WEAK = new Set(['salsa', 'salse', 'sugo', 'crema', 'carne', 'pesce', 'verdure', 'verdura', 'formaggio', 'piccante', 'fritto', 'fritta', 'cotto']);
const QTY: Record<string, number> = { mezza: 0.5, mezzo: 0.5, meta: 0.5, doppio: 2, doppia: 2, due: 2, tre: 3, quattro: 4 };

const tokens = (s: string) =>
  normText(s)
    .split(' ')
    .filter((t) => t && !STOP.has(t));
const same = (a: string, b: string) => a === b || (a.length >= 4 && b.length >= 4 && a.slice(0, 5) === b.slice(0, 5));
const itemTokens = new Map(OUT_ITEMS.map((i) => [i.id, tokens(i.name)]));

export interface ParsedDescription {
  picks: Map<string, number>;
  unknown: string[];
}

/**
 * Riconosce le voci "fuori casa" da una descrizione libera ("bun con scottona, cheddar e bacon,
 * mezza porzione di patatine, coca cola"). Parole chiave e quantità semplici: gratis, offline.
 */
export function parseDescription(text: string): ParsedDescription {
  const picks = new Map<string, number>();
  const unknown: string[] = [];
  for (const chunk of text.split(/[,;+\n]| poi /)) {
    let left = tokens(chunk);
    let qty = 1;
    const q = left.find((t) => QTY[t] || /^\d+$/.test(t));
    if (q) {
      qty = QTY[q] ?? Math.min(6, Number(q));
      left = left.filter((t) => t !== q);
    }
    while (left.length) {
      let best: { id: string; used: string[]; score: number } | null = null;
      for (const [id, name] of itemTokens) {
        const used = left.filter((t) => name.some((n) => same(t, n)));
        const alias = left.filter((t) => ALIASES[t] === id && !used.includes(t));
        const all = [...used, ...alias];
        if (!all.length || all.every((t) => WEAK.has(t))) continue;
        const score = all.length + used.length / Math.max(1, name.length) / 2;
        if (!best || score > best.score) best = { id, used: all, score };
      }
      if (!best) {
        const rest = left.filter((t) => !WEAK.has(t));
        if (rest.length) unknown.push(rest.join(' '));
        break;
      }
      picks.set(best.id, (picks.get(best.id) ?? 0) + qty);
      left = left.filter((t) => !best!.used.includes(t));
    }
  }
  return { picks, unknown: unknown.filter(Boolean) };
}
