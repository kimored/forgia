import { describe, expect, it } from 'vitest';
import { easter, italianHoliday } from './holidays';
import { exampleCatalog as catalog } from './catalog';
import { resolveDay } from './day-plan';

describe('calendario italiano', () => {
  it('Pasqua e Pasquetta', () => {
    expect(easter(2026)).toBe('2026-04-05');
    expect(easter(2027)).toBe('2027-03-28');
    expect(italianHoliday('2027-03-29')?.name).toBe('Pasquetta');
  });
  it('giorni rossi e vigilie', () => {
    expect(italianHoliday('2026-12-25')).toMatchObject({ name: 'Natale', red: true });
    expect(italianHoliday('2026-12-24')).toMatchObject({ red: false, freeSlots: ['cena'] });
    expect(italianHoliday('2026-12-22')).toBeNull();
  });
  it('a Natale pranzo e cena liberi, alla vigilia la cena', () => {
    const profile = { startDate: '2026-11-16', gymDays: [0, 2, 4] as (0 | 2 | 4)[], times: {} };
    const free = (date: string) =>
      resolveDay(catalog, { date, profile, holidays: true }).meals.filter((m) => m.free).map((m) => m.slot);
    expect(free('2026-12-25')).toEqual(['pranzo', 'cena']);
    expect(free('2026-12-24')).toEqual(['cena']);
    expect(resolveDay(catalog, { date: '2026-12-25', profile }).meals.some((m) => m.free)).toBe(false);
  });
});
