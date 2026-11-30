import { Injectable, computed, inject, signal } from '@angular/core';
import { Catalog, EXAMPLE_PLAN, validatePlan } from '../domain/catalog';
import type { Food, MealOption, PlanDocument } from '../models/plan';
import { FOOD_DB } from '../domain/nutrition';
import { OUT_FOODS } from '../domain/eating-out';
import { KvService } from './kv.service';

const KEY = 'plan';
const MINE_KEY = 'my-foods';

/** Alimenti e pasti aggiunti dall'utente: valgono con qualsiasi piano e finiscono nel backup. */
export interface MyFoods {
  foods: Food[];
  meals: MealOption[];
}

/** Piano + aggiunte dell'utente (con gli alimenti della banca dati usati nei suoi pasti). */
export function withMine(doc: PlanDocument, mine: MyFoods): PlanDocument {
  if (!mine.foods.length && !mine.meals.length) return doc;
  const foods = new Map(doc.foods.map((f) => [f.id, f]));
  for (const f of mine.foods) if (!foods.has(f.id)) foods.set(f.id, f);
  const db = new Map([...FOOD_DB, ...OUT_FOODS].map((f) => [f.id, f]));
  const slots = new Set(doc.slots.map((s) => s.id));
  const meals = mine.meals.filter((m) => m.slots.some((s) => slots.has(s)));
  for (const m of meals)
    for (const p of m.portions)
      if (!foods.has(p.food) && db.has(p.food)) foods.set(p.food, db.get(p.food)!);
  const ids = new Set(doc.meals.map((m) => m.id));
  return {
    ...doc,
    foods: [...foods.values()],
    meals: [
      ...doc.meals,
      ...meals.filter((m) => !ids.has(m.id) && m.portions.every((p) => foods.has(p.food))),
    ],
  };
}

export class PlanImportError extends Error {
  constructor(readonly errors: string[]) {
    super(errors.join('\n'));
  }
}

/**
 * Piano alimentare attivo. È un dato dell'utente (lo carica dal file del nutrizionista)
 * e sta in IndexedDB; senza piano caricato si usa il piano di esempio.
 */
@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly kv = inject(KvService);
  private readonly doc = signal<PlanDocument>(EXAMPLE_PLAN);
  private readonly custom = signal(false);

  private readonly mine = signal<MyFoods>({ foods: [], meals: [] });

  readonly plan = this.doc.asReadonly();
  readonly myFoods = this.mine.asReadonly();
  readonly catalog = computed(() => new Catalog(withMine(this.doc(), this.mine())));
  readonly isExample = computed(() => !this.custom() || !!this.doc().meta.example);

  async load(): Promise<void> {
    const mine = await this.kv.get<MyFoods>(MINE_KEY);
    if (mine) this.mine.set({ foods: mine.foods ?? [], meals: mine.meals ?? [] });
    const saved = await this.kv.get<PlanDocument>(KEY);
    if (saved && !validatePlan(saved).length) {
      this.doc.set(saved);
      this.custom.set(true);
    }
  }

  async set(doc: PlanDocument): Promise<void> {
    const errors = validatePlan(doc);
    if (errors.length) throw new PlanImportError(errors);
    await this.kv.set(KEY, doc);
    this.doc.set(doc);
    this.custom.set(true);
  }

  // ---------- Alimenti e pasti dell'utente ----------

  private async saveMine(next: MyFoods): Promise<void> {
    await this.kv.set(MINE_KEY, next);
    this.mine.set(next);
  }

  async addFood(food: Omit<Food, 'id' | 'custom'>): Promise<Food> {
    const f: Food = {
      ...food,
      id: `mio-${slug(food.name)}-${Date.now().toString(36)}`,
      custom: true,
    };
    await this.saveMine({ ...this.mine(), foods: [...this.mine().foods, f] });
    return f;
  }

  async removeFood(id: string): Promise<void> {
    const m = this.mine();
    await this.saveMine({
      foods: m.foods.filter((f) => f.id !== id),
      meals: m.meals.filter((x) => x.portions.every((p) => p.food !== id)),
    });
  }

  async saveMeal(
    meal: Omit<MealOption, 'id' | 'custom' | 'extra'> & { id?: string },
  ): Promise<MealOption> {
    const m: MealOption = {
      ...meal,
      id: meal.id ?? `mio-${slug(meal.title)}-${Date.now().toString(36)}`,
      extra: true,
      custom: true,
    };
    const list = this.mine().meals.filter((x) => x.id !== m.id);
    await this.saveMine({ ...this.mine(), meals: [...list, m] });
    return m;
  }

  async removeMeal(id: string): Promise<void> {
    await this.saveMine({ ...this.mine(), meals: this.mine().meals.filter((m) => m.id !== id) });
  }

  /** Legge e valida un file di piano senza attivarlo. */
  async parseFile(file: Blob): Promise<PlanDocument> {
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw new PlanImportError(['Il file non è un JSON valido.']);
    }
    const errors = validatePlan(data);
    if (errors.length) throw new PlanImportError(errors);
    return data as PlanDocument;
  }

  async importFile(file: Blob): Promise<PlanDocument> {
    const doc = await this.parseFile(file);
    await this.set(doc);
    return doc;
  }

  async useExample(): Promise<void> {
    await this.kv.set(KEY, null);
    this.doc.set(EXAMPLE_PLAN);
    this.custom.set(false);
  }

  download(): void {
    const doc = this.doc();
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const slug =
      doc.meta.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'piano';
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), {
      href: url,
      download: `piano-${slug}.json`,
    }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function slug(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 30) || 'x'
  );
}
