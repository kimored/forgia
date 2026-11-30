import { describe, expect, it } from 'vitest';
import type { Weekday } from '../models/plan';
import { exampleCatalog as catalog } from './catalog';
import { resolveDay } from './day-plan';
import { FOOD_DB, mealMacros, nutritionOf, portionsMacros, proteinAdvice } from './nutrition';

const foods = (id: string) => catalog.foods.get(id);
const profile = { startDate: '2026-11-16', gymDays: [0, 2, 4] as Weekday[], times: {} };

describe('valori nutrizionali', () => {
  it('ogni alimento del piano di esempio ha valori', () => {
    for (const f of catalog.foods.values()) expect(nutritionOf(f), f.id).not.toBeNull();
  });

  it('nessun alimento escluso dal piano nella banca dati', () => {
    for (const f of FOOD_DB)
      expect(f.name).not.toMatch(/pisell|zucchin|zucca|melanzan|gallett|arachid/i);
  });

  it('le uova contano a pezzo', () => {
    expect(portionsMacros(foods, [{ food: 'uova', qty: 2 }]).p).toBeCloseTo(12.6, 1);
  });

  it('lo shake ha più proteine del panino', () => {
    expect(mealMacros(foods, catalog.meal('post-shake')).p).toBeGreaterThan(25);
  });
});

describe('proteine del giorno', () => {
  it('giorno di palestra: c’è il post e si calcola il totale senza shaker', () => {
    const day = resolveDay(catalog, {
      date: '2026-11-30',
      profile: { ...profile, gymDays: [0, 2, 4] },
    });
    const a = proteinAdvice(foods, day.meals, 150, 'post', (s) => catalog.mealsForSlot(s));
    expect(a.hasPost).toBe(true);
    expect(a.withoutPost).toBeLessThan(a.total.p);
  });

  it('allenamento spostato: niente post e proposta di un pasto con più proteine', () => {
    const day = resolveDay(catalog, {
      date: '2026-11-30',
      profile: { ...profile, gymDays: [0, 2, 4] },
      options: { date: '2026-11-30', gym: false },
    });
    expect(day.gym).toBe(false);
    expect(day.meals.some((m) => m.slot === 'post')).toBe(false);
    const a = proteinAdvice(foods, day.meals, 200, 'post', (s) => catalog.mealsForSlot(s));
    expect(a.swap?.gain ?? 0).toBeGreaterThan(8);
  });
});
