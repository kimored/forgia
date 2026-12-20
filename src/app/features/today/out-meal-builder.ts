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
  OUT_FOODS,
  parseDescription,
  OUT_GROUPS,
  OUT_ITEMS,
  type OutGroup,
  type OutItem,
} from '../../core/domain/eating-out';
import { macrosLine, portionsMacros, round } from '../../core/domain/nutrition';
import type { MealSlot } from '../../core/models/plan';

/**
 * "Mangiato fuori": si compone il panino (o la pizza, il kebab…) toccando gli ingredienti
 * in porzioni tipiche, più contorni, salse e bevande. Niente grammi da sapere.
 */
@Component({
  selector: 'app-out-meal-builder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="out">
      <h4>🍔 Fuori, delivery o piatto pronto</h4>
      <p class="muted small">
        Scegli il piatto, oppure componi il panino dal pane in poi: le porzioni sono quelle tipiche. Con − e + scegli mezza
        porzione, doppia…
      </p>

      <div class="describe">
        <textarea #desc rows="2" placeholder="Scrivi cosa hai mangiato, es: bun con scottona, cheddar e bacon, mezza porzione di patatine, coca cola"
                  aria-label="Descrivi il pasto"></textarea>
        <button type="button" class="btn" (click)="describe(desc.value); desc.value = ''">✨ Riconosci</button>
        @if (described(); as d) {
          <p class="small">
            @if (d.found) { ✓ Aggiunte {{ d.found }} voci: controlla le quantità sotto. }
            @if (d.unknown.length) { <span class="warn">Non riconosciuto: {{ d.unknown.join(', ') }} (cercalo a mano).</span> }
          </p>
        }
      </div>

      <input class="search" type="search" placeholder="Cerca (es. carbonara, uramaki, diavola…)" [value]="query()"
             (input)="query.set($any($event.target).value)" aria-label="Cerca un cibo" />

      <div class="tabs" role="tablist" [hidden]="!!query().trim()">
        @for (g of groups; track g.id) {
          <button
            type="button"
            role="tab"
            class="tab"
            [class.on]="tab() === g.id"
            [attr.aria-selected]="tab() === g.id"
            (click)="tab.set(g.id)"
          >
            {{ g.label }}
            @if (countIn(g.id); as n) {
              <span class="n">{{ n }}</span>
            }
          </button>
        }
      </div>

      <div class="chips">
        @for (it of visible(); track it.id) {
          <button
            type="button"
            class="chip"
            [class.on]="qty(it.id) > 0"
            [attr.aria-pressed]="qty(it.id) > 0"
            (click)="toggle(it)"
          >
            <span>{{ it.name }}</span>
            <small>{{ it.portion }}</small>
          </button>
        }
      </div>

      @if (query().trim() && !visible().length) { <p class="muted small">Nessun risultato: prova con un'altra parola.</p> }

      @if (chosen().length) {
        <ul class="chosen">
          @for (c of chosen(); track c.item.id) {
            <li>
              <span class="name"
                >{{ c.item.name }} <small class="muted">{{ c.item.portion }}</small></span
              >
              <span class="step">
                <button
                  type="button"
                  [attr.aria-label]="'Meno ' + c.item.name"
                  (click)="step(c.item, -0.5)"
                >
                  −
                </button>
                <span class="num">{{ fmt(c.qty) }}</span>
                <button
                  type="button"
                  [attr.aria-label]="'Più ' + c.item.name"
                  (click)="step(c.item, 0.5)"
                >
                  +
                </button>
              </span>
              <span class="kcal num">{{ round(c.item.n[0] * c.qty) }} kcal</span>
            </li>
          }
        </ul>
        <p class="total num">≈ {{ totalText() }}</p>
        @if (sugarWarn()) {
          <p class="warn small">🍬 {{ sugarWarn() }}</p>
        }
      } @else {
        <p class="muted small">Ancora niente: scegli un piatto, una pizza o comincia dal pane.</p>
      }

      <label class="title">
        <span>Nome (facoltativo)</span>
        <input
          type="text"
          [value]="title()"
          [placeholder]="autoTitle() || 'es. Burger da …'"
          (input)="title.set($any($event.target).value)"
        />
      </label>

      <div class="actions">
        <button type="button" class="btn primary" [disabled]="!chosen().length" (click)="save()">
          Salva il pasto
        </button>
        <button type="button" class="btn ghost" (click)="cancel.emit()">Annulla</button>
      </div>
    </div>
  `,
  styles: `
    .out {
      display: grid;
      gap: 10px;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface-2);
    }
    h4 {
      margin: 0;
    }
    .small {
      font-size: 0.8rem;
      margin: 0;
    }
    .describe { display: grid; gap: 6px; }
    .describe textarea { min-height: 60px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); color: inherit; padding: 8px 12px; font: inherit; font-size: 0.95rem; resize: vertical; }
    .describe .btn { justify-self: start; }
    .search { min-height: 42px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); color: inherit; padding: 0 12px; font-size: 1rem; }
    .tabs {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding-bottom: 2px;
      scrollbar-width: none;
    }
    .tab {
      flex: none;
      min-height: 34px;
      padding: 0 12px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: inherit;
      font-size: 0.8rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .tab.on {
      background: var(--primary);
      color: var(--primary-contrast);
      border-color: transparent;
    }
    .tab .n {
      margin-left: 4px;
      font-size: 0.7rem;
      opacity: 0.8;
    }
    .chips {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 6px;
    }
    .chip {
      display: grid;
      text-align: left;
      gap: 1px;
      padding: 8px 10px;
      min-height: 48px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: inherit;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .chip small {
      color: var(--text-2);
      font-weight: 500;
      font-size: 0.7rem;
    }
    .chip.on {
      border-color: var(--primary);
      background: color-mix(in srgb, var(--primary) 14%, var(--surface));
    }
    .chosen {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 4px;
    }
    .chosen li {
      display: grid;
      grid-template-columns: 1fr auto 64px;
      gap: 6px;
      align-items: center;
      font-size: 0.85rem;
    }
    .chosen small {
      font-size: 0.7rem;
    }
    .step {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .step button {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: var(--surface);
      color: inherit;
      font-size: 1rem;
    }
    .step .num {
      min-width: 22px;
      text-align: center;
      font-weight: 800;
    }
    .kcal {
      text-align: right;
      color: var(--text-2);
      font-size: 0.75rem;
    }
    .total {
      margin: 0;
      font-weight: 800;
    }
    .warn {
      color: var(--warn);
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
    input {
      min-height: 40px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      color: inherit;
      padding: 0 8px;
      font-size: 0.95rem;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
  `,
})
export class OutMealBuilder {
  private readonly plans = inject(PlanService);
  readonly slot = input.required<MealSlot>();
  readonly created = output<string>();
  readonly cancel = output<void>();

  protected readonly groups = OUT_GROUPS;
  protected readonly round = round;
  protected readonly tab = signal<OutGroup>('piatti');
  private readonly picks = signal(new Map<string, number>());
  protected readonly title = signal('');

  private readonly byId = new Map(OUT_ITEMS.map((i) => [i.id, i]));
  private readonly foods = new Map(OUT_FOODS.map((f) => [f.id, f]));

  protected readonly query = signal('');
  protected readonly visible = computed(() => {
    const q = norm(this.query());
    if (!q) return this.itemsOf(this.tab());
    return OUT_ITEMS.filter((i) => q.split(' ').every((w) => norm(i.name).includes(w))).slice(0, 40);
  });

  protected itemsOf(g: OutGroup): OutItem[] {
    return OUT_ITEMS.filter((i) => i.group === g);
  }

  protected qty(id: string): number {
    return this.picks().get(id) ?? 0;
  }

  protected countIn(g: OutGroup): number {
    return [...this.picks().keys()].filter((id) => this.byId.get(id)?.group === g).length;
  }

  protected readonly chosen = computed(() =>
    [...this.picks().entries()].map(([id, qty]) => ({ item: this.byId.get(id)!, qty })),
  );

  protected readonly described = signal<{ found: number; unknown: string[] } | null>(null);

  /** Descrizione libera → voci selezionate (si sommano a quelle già scelte). */
  protected describe(text: string): void {
    if (!text.trim()) return;
    const r = parseDescription(text);
    const next = new Map(this.picks());
    for (const [id, q] of r.picks) next.set(id, (next.get(id) ?? 0) + q);
    this.picks.set(next);
    this.described.set({ found: r.picks.size, unknown: r.unknown });
  }

  private set(id: string, q: number): void {
    const next = new Map(this.picks());
    if (q <= 0) next.delete(id);
    else next.set(id, q);
    this.picks.set(next);
  }

  protected toggle(it: OutItem): void {
    this.set(it.id, this.qty(it.id) > 0 ? 0 : 1);
  }

  protected step(it: OutItem, d: number): void {
    this.set(it.id, Math.min(6, Math.round((this.qty(it.id) + d) * 2) / 2));
  }

  protected fmt(n: number): string {
    return n === 0.5 ? '½' : Number.isInteger(n) ? String(n) : `${Math.floor(n)}½`;
  }

  private readonly total = computed(() =>
    portionsMacros(
      (id) => this.foods.get(id),
      this.chosen().map((c) => ({ food: c.item.id, qty: c.qty })),
    ),
  );
  protected readonly totalText = computed(() => macrosLine(this.total()));
  protected readonly sugarWarn = computed(() => {
    const s = this.total().sugar ?? 0;
    return s >= 25 ? `Circa ${round(s)} g di zuccheri: più o meno ${round(s / 4)} cucchiaini.` : '';
  });

  /** "Panino: bun artigianale, hamburger di scottona… + patatine, cola". */
  protected readonly autoTitle = computed(() => {
    const names = (gs: OutGroup[]) =>
      this.chosen()
        .filter((c) => gs.includes(c.item.group))
        .map(
          (c) =>
            (c.qty === 0.5 ? '½ ' : c.qty > 1 ? `${this.fmt(c.qty)}× ` : '') +
            c.item.name.toLowerCase(),
        );
    const main = names(['piatti', 'pizza', 'sushi', 'base', 'carne', 'formaggi', 'verdure', 'extra']);
    const side = names(['contorni', 'bevande', 'dolci']);
    const head = main.length ? main.slice(0, 4).join(', ') + (main.length > 4 ? '…' : '') : '';
    return [head, side.join(', ')].filter(Boolean).join(' + ');
  });

  protected async save(): Promise<void> {
    const auto = this.autoTitle();
    const name = this.title().trim() || auto.charAt(0).toUpperCase() + auto.slice(1);
    const meal = await this.plans.saveMeal({
      slots: [this.slot()],
      title: name.length > 90 ? name.slice(0, 88) + '…' : name,
      portions: this.chosen().map((c) => ({ food: c.item.id, qty: c.qty, note: c.item.portion })),
      notes: ['Valori stimati su porzioni tipiche.'],
    });
    this.created.emit(meal.id);
  }
}

function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}
