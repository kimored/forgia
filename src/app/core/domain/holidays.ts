import { addDays, type IsoDate } from './dates';

/** Festività italiane: i "giorni rossi" e le vigilie in cui si cena fuori dalla dieta. */
export interface Holiday {
  name: string;
  /** Festa nazionale (giorno rosso del calendario). */
  red: boolean;
  /** Pasti liberi di default (pranzo e cena nei giorni rossi, cena nelle vigilie). */
  freeSlots: ('pranzo' | 'cena')[];
}

const FIXED: Record<string, string> = {
  '01-01': 'Capodanno',
  '01-06': 'Epifania',
  '04-25': 'Festa della Liberazione',
  '05-01': 'Festa del Lavoro',
  '06-02': 'Festa della Repubblica',
  '08-15': 'Ferragosto',
  '11-01': 'Ognissanti',
  '12-08': 'Immacolata',
  '12-25': 'Natale',
  '12-26': 'Santo Stefano',
};
const EVES: Record<string, string> = {
  '12-24': 'Vigilia di Natale',
  '12-31': 'San Silvestro',
};

/** Domenica di Pasqua (algoritmo di Meeus/Jones/Butcher). */
export function easter(year: number): IsoDate {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function italianHoliday(date: IsoDate): Holiday | null {
  const md = date.slice(5);
  const year = Number(date.slice(0, 4));
  const e = easter(year);
  if (date === e) return { name: 'Pasqua', red: true, freeSlots: ['pranzo', 'cena'] };
  if (date === addDays(e, 1)) return { name: 'Pasquetta', red: true, freeSlots: ['pranzo', 'cena'] };
  if (FIXED[md]) return { name: FIXED[md], red: true, freeSlots: ['pranzo', 'cena'] };
  if (EVES[md]) return { name: EVES[md], red: false, freeSlots: ['cena'] };
  return null;
}
