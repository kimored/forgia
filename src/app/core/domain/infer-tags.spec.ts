import { describe, expect, it } from 'vitest';
import { inferTags } from './infer-tags';
import { OUT_FOODS } from './eating-out';

describe('categorie dal testo', () => {
  it('salsa e salsicce: carne rossa, salsiccia e pomodoro', () => {
    expect(inferTags('Salsa e salsicce')).toEqual(expect.arrayContaining(['carne-rossa', 'salsiccia']));
  });
  it('hamburger di pollo non è carne rossa, quello di scottona sì', () => {
    expect(inferTags('Hamburger di pollo e finocchi')).not.toContain('carne-rossa');
    expect(inferTags('Hamburger di scottona')).toContain('carne-rossa');
  });
  it('pesce, legumi, uova, pomodoro', () => {
    expect(inferTags('Spaghetti alle vongole')).toContain('pesce');
    expect(inferTags('Pasta e ceci')).toContain('legume');
    expect(inferTags('Pasta alla carbonara')).toContain('uova');
    expect(inferTags('Pasta al ragù')).toEqual(expect.arrayContaining(['pomodoro', 'carne-rossa']));
    expect(inferTags('Tonno e pomodorini')).not.toContain('pomodoro');
  });
  it('cibi fuori casa: pizza rossa = pomodoro, sushi = pesce', () => {
    const tags = (id: string) => OUT_FOODS.find((f) => f.id === id)?.tags ?? [];
    expect(tags('fuori-margherita')).toContain('pomodoro');
    expect(tags('fuori-pizza-bianca')).not.toContain('pomodoro');
    expect(tags('fuori-uramaki')).toContain('pesce');
    expect(tags('fuori-scottona')).toContain('carne-rossa');
  });
});

describe('descrizione a testo', () => {
  it('riconosce il panino con contorno e bibita', async () => {
    const { parseDescription } = await import('./eating-out');
    const r = parseDescription(
      'bun artigianale con hamburger di scottona, cheddar e cipolla caramellata, bacon croccante, mezza porzione di patatine fritte, würstel, maionese, coca cola',
    );
    const ids = Object.fromEntries(r.picks);
    expect(ids).toMatchObject({
      'fuori-bun-artigianale': 1,
      'fuori-scottona': 1,
      'fuori-cheddar': 1,
      'fuori-cipolla-caramellata': 1,
      'fuori-bacon': 1,
      'fuori-patatine': 0.5,
      'fuori-wurstel': 1,
      'fuori-maionese': 1,
      'fuori-cola': 1,
    });
  });
  it('piatti pronti per nome', async () => {
    const { parseDescription } = await import('./eating-out');
    expect([...parseDescription('pasta al forno con polpettine e ragù').picks.keys()]).toEqual(['fuori-pasta-forno-polpette']);
    expect([...parseDescription('2 diavola').picks]).toEqual([['fuori-diavola', 2]]);
  });
});

describe('parole generiche', () => {
  it('"salsa e salsicce" non diventa salsa di soia', async () => {
    const { parseDescription } = await import('./eating-out');
    const r = parseDescription('Salsa e salsicce con pane casereccio');
    expect(r.picks.has('fuori-salsa-soia')).toBe(false);
    expect(r.picks.has('fuori-salsiccia')).toBe(true);
    expect(r.picks.has('fuori-pane-casereccio')).toBe(true);
  });
});
