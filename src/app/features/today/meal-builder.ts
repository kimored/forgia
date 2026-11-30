import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { PlanService } from '../../core/data/plan.service';
import {
  FOOD_DB,
  deltaLine,
  macrosLine,
  mealMacros,
  portionsMacros,
} from '../../core/domain/nutrition';
import type { Food, MealOption, MealSlot, Unit } from '../../core/models/plan';

interface Row {
  food: string;
  qty: number;
}

/**
 * Crea un pasto personale per uno slot: alimenti da un elenco a tendina (piano, banca dati,
 * alimenti propri), grammature e confronto in diretta con il pasto che si vuole sostituire.
 * Il pasto resta salvato e compare tra le varianti.
 */
@Component({
  selector: 'app-meal-builder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="builder">
      <h4>Il tuo pasto</h4>
      <label class="title">
        <span>Nome</span>
        <input
          type="text"
          [value]="title()"
          placeholder="es. Riso, pollo e zucchine"
          (input)="titleEdit.set($any($event.target).value)"
        />
      </label>

      <ul class="rows">
        @for (r of rows(); track $index; let i = $index) {
          <li>
            <select
              [attr.aria-label]="'Alimento ' + (i + 1)"
              (change)="setFood(i, $any($event.target).value)"
            >
              <option value="" [selected]="!r.food">scegli…</option>
              @for (g of groups(); track g.label) {
                <optgroup [label]="g.label">
                  @for (f of g.foods; track f.id) {
                    <option [value]="f.id" [selected]="f.id === r.food">{{ f.name }}</option>
                  }
                </optgroup>
              }
            </select>
            <input
              class="qty num"
              type="text"
              inputmode="decimal"
              [value]="r.qty || ''"
              [attr.aria-label]="'Quantità ' + (i + 1)"
              (input)="setQty(i, $any($event.target).value)"
            />
            <span class="unit">{{ unitOf(r.food) }}</span>
            <button
              type="button"
              class="x"
              [attr.aria-label]="'Togli alimento ' + (i + 1)"
              (click)="removeRow(i)"
            >
              ✕
            </button>
          </li>
        }
      </ul>
      <button type="button" class="btn ghost" (click)="addRow()">＋ Alimento</button>

      <p class="total num">
        ≈ {{ totalText() }}
        @if (delta()) {
          <span class="delta">rispetto all'attuale: {{ delta() }}</span>
        }
      </p>

      @if (newFoodOpen()) {
        <div class="new-food">
          <h5>Nuovo alimento</h5>
          <input
            type="text"
            placeholder="Nome"
            [value]="nf().name"
            (input)="patchNf('name', $any($event.target).value)"
          />
          <div class="nf-grid">
            <label
              ><span>Unità</span>
              <select (change)="patchNf('unit', $any($event.target).value)">
                <option value="g">g</option>
                <option value="ml">ml</option>
                <option value="pz">pezzo</option>
              </select>
            </label>
            <label
              ><span>kcal</span
              ><input inputmode="decimal" (input)="patchNf('kcal', $any($event.target).value)"
            /></label>
            <label
              ><span>Prot.</span
              ><input inputmode="decimal" (input)="patchNf('p', $any($event.target).value)"
            /></label>
            <label
              ><span>Carb.</span
              ><input inputmode="decimal" (input)="patchNf('c', $any($event.target).value)"
            /></label>
            <label
              ><span>Grassi</span
              ><input inputmode="decimal" (input)="patchNf('f', $any($event.target).value)"
            /></label>
          </div>
          <p class="muted small">
            Valori per 100 {{ nf().unit === 'pz' ? 'g → per pezzo' : nf().unit }} (dall'etichetta).
          </p>
          <div class="actions">
            <button
              type="button"
              class="btn primary"
              [disabled]="!nf().name.trim()"
              (click)="saveFood()"
            >
              Salva alimento
            </button>
            <button type="button" class="btn ghost" (click)="newFoodOpen.set(false)">
              Annulla
            </button>
          </div>
        </div>
      } @else {
        <button type="button" class="link" (click)="newFoodOpen.set(true)">
          Non trovi un alimento? Aggiungilo
        </button>
      }

      <div class="actions">
        <button type="button" class="btn primary" [disabled]="!canSave()" (click)="save()">
          Salva e usa oggi
        </button>
        <button type="button" class="btn ghost" (click)="cancel.emit()">Annulla</button>
      </div>
    </div>
  `,
  styles: `
    .builder {
      display: grid;
      gap: 8px;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface-2);
    }
    h4,
    h5 {
      margin: 0;
    }
    label {
      display: grid;
      gap: 2px;
    }
    label > span {
      font-size: 0.72rem;
      color: var(--text-2);
      font-weight: 700;
    }
    input,
    select {
      min-height: 40px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      color: inherit;
      padding: 0 8px;
      font-size: 0.95rem;
      min-width: 0;
    }
    .rows {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 6px;
    }
    .rows li {
      display: grid;
      grid-template-columns: 1fr 70px 26px 32px;
      gap: 4px;
      align-items: center;
    }
    .qty {
      text-align: center;
    }
    .unit {
      font-size: 0.75rem;
      color: var(--text-2);
    }
    .x {
      border: 0;
      background: transparent;
      color: var(--text-2);
      min-height: 36px;
    }
    .total {
      margin: 0;
      font-size: 0.85rem;
      font-weight: 700;
    }
    .delta {
      display: block;
      font-weight: 600;
      color: var(--primary);
    }
    .new-food {
      display: grid;
      gap: 6px;
      padding: 10px;
      border-radius: 10px;
      border: 1px dashed var(--border);
    }
    .nf-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 4px;
    }
    .nf-grid input,
    .nf-grid select {
      width: 100%;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .link {
      justify-self: start;
      border: 0;
      background: none;
      color: var(--primary);
      font-weight: 700;
      padding: 0;
      min-height: 32px;
    }
    .small {
      font-size: 0.75rem;
      margin: 0;
    }
  `,
})
export class MealBuilder {
  private readonly plans = inject(PlanService);
  readonly slot = input.required<MealSlot>();
  /** Pasto da sostituire: i suoi alimenti sono il punto di partenza e il riferimento. */
  readonly reference = input<MealOption | null>(null);
  readonly created = output<string>();
  readonly cancel = output<void>();

  private readonly edited = signal<Row[] | null>(null);
  protected readonly rows = computed<Row[]>(
    () =>
      this.edited() ??
      (this.reference()?.portions ?? [])
        .filter((p) => p.qty > 0)
        .map((p) => ({ food: p.food, qty: p.qty })),
  );
  protected readonly titleEdit = signal<string | null>(null);
  protected readonly title = computed(
    () => this.titleEdit() ?? (this.reference() ? `${this.reference()!.title} (mia versione)` : ''),
  );

  /** Tutti gli alimenti selezionabili: del piano, propri, e della banca dati interna. */
  private readonly allFoods = computed(() => {
    const out = new Map<string, Food>();
    for (const f of this.plans.catalog().foods.values()) out.set(f.id, f);
    for (const f of this.plans.myFoods().foods) out.set(f.id, f);
    for (const f of FOOD_DB) if (!out.has(f.id)) out.set(f.id, f);
    return out;
  });
  private readonly foodOf = (id: string) => this.allFoods().get(id);

  protected readonly groups = computed(() => {
    const plan = new Set(this.plans.plan().foods.map((f) => f.id));
    const all = [...this.allFoods().values()].filter((f) => f.unit !== 'ml' || f.id !== 'acqua');
    const byName = (a: Food, b: Food) => a.name.localeCompare(b.name, 'it');
    return [
      { label: 'I miei alimenti', foods: all.filter((f) => f.custom).sort(byName) },
      { label: 'Nel piano', foods: all.filter((f) => !f.custom && plan.has(f.id)).sort(byName) },
      {
        label: 'Altri alimenti',
        foods: all.filter((f) => !f.custom && !plan.has(f.id)).sort(byName),
      },
    ].filter((g) => g.foods.length);
  });

  private readonly total = computed(() =>
    portionsMacros(
      this.foodOf,
      this.rows().filter((r) => r.food),
    ),
  );
  protected readonly totalText = computed(() => macrosLine(this.total()));
  protected readonly delta = computed(() => {
    const ref = this.reference();
    return ref
      ? deltaLine(
          this.total(),
          mealMacros((id) => this.plans.catalog().foods.get(id), ref),
        )
      : '';
  });
  protected readonly canSave = computed(
    () => !!this.title().trim() && this.rows().some((r) => r.food && r.qty > 0),
  );

  protected unitOf(id: string): string {
    const u = this.foodOf(id)?.unit ?? 'g';
    return u === 'pz' ? 'pz' : u;
  }

  private update(fn: (rows: Row[]) => Row[]): void {
    this.edited.set(fn(this.rows().map((r) => ({ ...r }))));
  }

  protected setFood(i: number, id: string): void {
    this.update((rows) => {
      rows[i].food = id;
      if (!rows[i].qty) rows[i].qty = this.foodOf(id)?.unit === 'pz' ? 1 : 100;
      return rows;
    });
  }

  protected setQty(i: number, v: string): void {
    const n = parseFloat(v.replace(',', '.'));
    this.update((rows) => {
      rows[i].qty = Number.isFinite(n) && n > 0 ? n : 0;
      return rows;
    });
  }

  protected addRow(): void {
    this.update((rows) => [...rows, { food: '', qty: 0 }]);
  }

  protected removeRow(i: number): void {
    this.update((rows) => rows.filter((_, k) => k !== i));
  }

  protected async save(): Promise<void> {
    const meal = await this.plans.saveMeal({
      slots: [this.slot()],
      title: this.title().trim(),
      portions: this.rows()
        .filter((r) => r.food && r.qty > 0)
        .map((r) => ({ food: r.food, qty: r.qty })),
    });
    this.created.emit(meal.id);
  }

  // ---------- Nuovo alimento ----------

  protected readonly newFoodOpen = signal(false);
  protected readonly nf = signal({ name: '', unit: 'g' as Unit, kcal: 0, p: 0, c: 0, f: 0 });

  protected patchNf(key: 'name' | 'unit' | 'kcal' | 'p' | 'c' | 'f', v: string): void {
    const value =
      key === 'name' || key === 'unit' ? v : Math.max(0, parseFloat(v.replace(',', '.')) || 0);
    this.nf.update((x) => ({ ...x, [key]: value }));
  }

  protected async saveFood(): Promise<void> {
    const x = this.nf();
    const food = await this.plans.addFood({
      name: x.name.trim(),
      unit: x.unit,
      nutrition: { kcal: x.kcal, p: x.p, c: x.c, f: x.f },
    });
    this.newFoodOpen.set(false);
    this.nf.set({ name: '', unit: 'g', kcal: 0, p: 0, c: 0, f: 0 });
    this.update((rows) => [
      ...rows.filter((r) => r.food),
      { food: food.id, qty: food.unit === 'pz' ? 1 : 100 },
    ]);
  }
}
