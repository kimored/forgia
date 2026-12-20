import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import {
  deltaLine,
  macroDistance,
  macrosLine,
  mealMacros,
  portionsMacros,
  type Macros,
} from '../../core/domain/nutrition';
import { MealBuilder } from './meal-builder';
import { OutMealBuilder } from './out-meal-builder';
import { PlanService } from '../../core/data/plan.service';
import type { ResolvedMeal } from '../../core/domain/day-plan';
import type { Variant } from '../../core/domain/rules';
import { parseIsoDate, type IsoDate } from '../../core/domain/dates';
import { portionView, portionsLine, slotMeta } from '../../shared/meal-format';

const GROUP_LABEL: Record<Variant['group'], string> = {
  previsto: 'Previsto oggi',
  piano: 'Alternativa del piano',
  settimana: 'Dalla stessa settimana',
  altre: 'Altre varianti',
  extra: 'Sostituzioni extra',
};

type SortMode = 'simili' | 'proteine' | 'carboidrati' | 'piano';

interface Item {
  v: Variant;
  i: number;
  line: string;
  macros: string;
  delta: string;
  dist: number;
}

/** Dettaglio di un pasto con tutte le varianti e gli avvisi delle regole. */
@Component({
  selector: 'app-meal-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MealBuilder, OutMealBuilder],
  templateUrl: './meal-detail.html',
  styleUrl: './meal-detail.scss',
})
export class MealDetail {
  readonly meal = input.required<ResolvedMeal>();
  readonly variants = input.required<Variant[]>();
  readonly date = input.required<IsoDate>();
  readonly pick = output<string>();
  readonly toggle = output<void>();
  readonly skip = output<void>();
  readonly reset = output<void>();

  private readonly plans = inject(PlanService);
  private readonly catalog = this.plans.catalog;
  private readonly foodOf = (id: string) => this.catalog().foods.get(id);

  /** Ordine delle varianti: come il piano, o le più simili per proteine/carboidrati. */
  protected readonly sort = signal<SortMode>('simili');
  protected readonly sortModes: { id: SortMode; label: string }[] = [
    { id: 'simili', label: 'Più simili' },
    { id: 'proteine', label: 'Stesse proteine' },
    { id: 'carboidrati', label: 'Stessi carboidrati' },
    { id: 'piano', label: 'Come il piano' },
  ];
  protected readonly builderOpen = signal(false);
  /** Pasto libero: si apre subito "Fuori / pronto" per inserire cosa si è mangiato. */
  protected readonly outOpen = linkedSignal(() => this.meal().free);
  /** Ricerca tra i pasti esistenti (titolo e ingredienti). */
  protected readonly query = signal('');

  /** Valori del pasto attuale (con le grammature del giorno). */
  protected readonly macros = computed(() => portionsMacros(this.foodOf, this.meal().portions));
  protected readonly macrosText = computed(() =>
    this.meal().free ? '' : macrosLine(this.macros()),
  );
  /** Riferimento per il confronto: il pasto attuale (o il previsto se libero). */
  private readonly ref = computed<Macros>(() => {
    const m = this.meal();
    return mealMacros(this.foodOf, m.option ?? m.planned);
  });
  protected readonly meta = computed(() => slotMeta(this.catalog(), this.meal().slot));
  protected readonly portions = computed(() =>
    this.meal().portions.map((p) => portionView(this.catalog(), p)),
  );
  protected readonly status = computed(() => this.meal().log?.status ?? 'todo');
  protected readonly replaced = computed(() => {
    const m = this.meal();
    return !!m.log?.optionId && m.log.optionId !== m.planned?.id;
  });

  /** Varianti raggruppate, con l'indice globale per lo stagger. */
  protected readonly groups = computed(() => {
    const groups: { label: string; items: Item[] }[] = [];
    const ref = this.ref();
    const mode = this.sort();
    const current = this.meal().option?.id;
    const q = norm(this.query());
    // Con la ricerca: tutti i pasti del piano e i tuoi, anche quelli di altri momenti della giornata.
    const slotIds = new Set(this.variants().map((v) => v.option.id));
    const others: Variant[] = q
      ? [...this.catalog().meals.values()]
          .filter((o) => !slotIds.has(o.id))
          .map((option) => ({ option, group: 'extra' as const, warnings: [] }))
      : [];
    const source = [...this.variants(), ...others].filter(
      (v) => !q || q.split(' ').every((w) => norm(v.option.title + ' ' + portionsLine(this.catalog(), v.option.portions)).includes(w)),
    );
    const items: Item[] = source.map((v, i) => {
      const m = mealMacros(this.foodOf, v.option);
      return {
        v,
        i,
        line: portionsLine(this.catalog(), v.option.portions),
        macros: macrosLine(m),
        delta: v.option.id === current ? '' : deltaLine(m, ref),
        dist: macroDistance(m, ref, mode === 'piano' || mode === 'simili' ? 'bilanciato' : mode),
      };
    });
    if (q) {
      return items.length ? [{ label: `Risultati (${items.length})`, items: items.sort((a, b) => a.dist - b.dist) }] : [];
    }
    if (mode === 'piano') {
      items.forEach((it) => {
        const label = GROUP_LABEL[it.v.group];
        let g = groups.at(-1);
        if (g?.label !== label) groups.push((g = { label, items: [] }));
        g.items.push(it);
      });
      return groups;
    }
    // Per somiglianza: il pasto attuale in cima, poi le alternative dalla più vicina.
    const cur = items.filter((it) => it.v.option.id === current);
    const rest = items.filter((it) => it.v.option.id !== current).sort((a, b) => a.dist - b.dist);
    const label =
      mode === 'proteine'
        ? 'Stesso apporto di proteine'
        : mode === 'carboidrati'
          ? 'Stesso apporto di carboidrati'
          : 'Alternative più simili';
    if (cur.length) groups.push({ label: 'Attuale', items: cur });
    groups.push({ label, items: rest.map((it, k) => ({ ...it, i: k + cur.length })) });
    return groups;
  });

  protected removeCustom(id: string, ev: Event): void {
    ev.stopPropagation();
    if (confirm('Eliminare questo pasto personale?')) void this.plans.removeMeal(id);
  }

  protected created(id: string): void {
    this.builderOpen.set(false);
    this.outOpen.set(false);
    this.pick.emit(id);
  }

  /** Frutta di stagione, per i pasti che la prevedono. */
  protected readonly fruits = computed(() => {
    if (!this.meal().portions.some((p) => p.food === 'frutta')) return null;
    const season = this.catalog().seasonFor(parseIsoDate(this.date()).getMonth() + 1);
    return season ? season.fruits.join(', ') : null;
  });
}

function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}
