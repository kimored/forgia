import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { DayStore } from '../../core/data/day.store';
import { addDays, today } from '../../core/domain/dates';

interface Suspect {
  name: string;
  withAvg: number;
  withoutAvg: number;
  days: number;
}

/**
 * Diario del gonfiore: il voto 0–5 di ogni giorno e i cibi che compaiono più spesso nei giorni
 * peggiori (confronto tra media del gonfiore con e senza quel cibo). È un indizio, non una diagnosi.
 */
@Component({
  selector: 'app-bloating-card',
  imports: [DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card bloat">
      <h2>Diario del gonfiore</h2>
      @if (!rows().length) {
        <p class="muted small">Segna il gonfiore da 0 a 5 nella pagina Oggi (in fondo): qui vedrai l'andamento e i cibi sospetti.</p>
      } @else {
        <p class="muted small">Ultimi 28 giorni · media {{ avg() | number: '1.1-1' }} su 5</p>
        <div class="bars" role="img" [attr.aria-label]="'Gonfiore degli ultimi giorni, media ' + (avg() | number: '1.1-1')">
          @for (r of strip(); track r.date) {
            <span class="bar" [style.--h]="r.v === null ? 0 : (r.v + 0.4) / 5.4" [class.none]="r.v === null" [style.--lv]="r.v ?? 0"
                  [title]="(r.date | date: 'EEE d MMM') + ': ' + (r.v ?? '—')"></span>
          }
        </div>
        @if (suspects().length) {
          <h3>Cibi più presenti nei giorni con più gonfiore</h3>
          <ul class="sus">
            @for (s of suspects(); track s.name) {
              <li>
                <span>{{ s.name }}</span>
                <span class="num muted small">{{ s.withAvg | number: '1.1-1' }} con · {{ s.withoutAvg | number: '1.1-1' }} senza · {{ s.days }} gg</span>
              </li>
            }
          </ul>
          <p class="muted small">È solo un indizio: servono almeno 2–3 settimane di voti per un confronto sensato.</p>
        }
        <ul class="days">
          @for (r of rows().slice(0, 10); track r.date) {
            <li>
              <span class="score" [style.--lv]="r.v">{{ r.v }}</span>
              <span>
                <strong>{{ r.date | date: 'EEE d MMM' }}</strong>
                <span class="muted small"> · {{ r.meals }}</span>
                @if (r.note) { <span class="small"> · “{{ r.note }}”</span> }
              </span>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .bloat { display: grid; gap: 10px; }
    h2, h3 { margin: 0; }
    h3 { font-size: 0.9rem; }
    .small { font-size: 0.78rem; margin: 0; }
    .bars { display: grid; grid-template-columns: repeat(28, 1fr); gap: 2px; height: 60px; align-items: end; }
    .bar { height: calc(var(--h) * 100%); min-height: 3px; border-radius: 3px; background: color-mix(in srgb, var(--warn) calc(var(--lv) * 20%), var(--ok)); }
    .bar.none { background: var(--surface-2); height: 3px; }
    .sus, .days { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
    .sus li { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .days li { display: grid; grid-template-columns: 30px 1fr; gap: 8px; align-items: start; font-size: 0.85rem; }
    .score { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; font-weight: 800; color: #111; background: color-mix(in srgb, var(--warn) calc(var(--lv) * 20%), var(--ok)); }
  `,
})
export class BloatingCard {
  private readonly days = inject(DayStore);
  private readonly from = addDays(today(), -27);

  private readonly entries = computed(() =>
    [...this.days.habitsByDate().values()]
      .filter((h) => h.bloating !== undefined && h.date >= this.from)
      .sort((a, b) => b.date.localeCompare(a.date)),
  );

  /** Cibi (non condimenti) mangiati in un giorno: pasti segnati fatti o non saltati. */
  private foodsOf(date: string): Set<string> {
    const catalog = this.days.catalog();
    const out = new Set<string>();
    for (const m of this.days.day(date).meals) {
      if (m.free || m.log?.status === 'skipped' || catalog.slot(m.slot)?.allowance) continue;
      for (const p of m.portions) if (!['olio', 'acqua', 'creatina'].includes(p.food)) out.add(p.food);
    }
    return out;
  }

  protected readonly rows = computed(() =>
    this.entries().map((h) => {
      const day = this.days.day(h.date);
      const meals = day.meals
        .filter((m) => ['pranzo', 'cena'].includes(m.slot))
        .map((m) => (m.free ? 'libero' : m.option!.title))
        .join(' / ');
      return { date: h.date, v: h.bloating!, note: h.note, meals };
    }),
  );

  protected readonly avg = computed(() => {
    const r = this.rows();
    return r.reduce((a, b) => a + b.v, 0) / Math.max(1, r.length);
  });

  protected readonly strip = computed(() => {
    const map = new Map(this.rows().map((r) => [r.date, r.v]));
    return Array.from({ length: 28 }, (_, i) => {
      const date = addDays(this.from, i);
      return { date, v: map.get(date) ?? null };
    });
  });

  protected readonly suspects = computed<Suspect[]>(() => {
    const rows = this.rows();
    if (rows.length < 5) return [];
    const catalog = this.days.catalog();
    const byDay = rows.map((r) => ({ v: r.v, foods: this.foodsOf(r.date) }));
    const all = new Set(byDay.flatMap((d) => [...d.foods]));
    const out: Suspect[] = [];
    for (const f of all) {
      const withF = byDay.filter((d) => d.foods.has(f));
      const without = byDay.filter((d) => !d.foods.has(f));
      if (withF.length < 2 || !without.length) continue;
      const a = withF.reduce((s, d) => s + d.v, 0) / withF.length;
      const b = without.reduce((s, d) => s + d.v, 0) / without.length;
      if (a - b >= 1) out.push({ name: catalog.foods.get(f)?.name ?? f, withAvg: a, withoutAvg: b, days: withF.length });
    }
    return out.sort((x, y) => y.withAvg - y.withoutAvg - (x.withAvg - x.withoutAvg)).slice(0, 6);
  });
}
