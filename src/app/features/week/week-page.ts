import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { DayStore } from '../../core/data/day.store';
import {
  addDays,
  mondayOf,
  parseIsoDate,
  today,
  WEEKDAY_SHORT,
  type IsoDate,
} from '../../core/domain/dates';
import type { ResolvedMeal } from '../../core/domain/day-plan';
import { weekSummary, weekWarnings } from '../../core/domain/rules';
import type { MealSlot } from '../../core/models/plan';
import { slotMeta } from '../../shared/meal-format';
import { portionsMacros, sumMacros } from '../../core/domain/nutrition';

interface Cell {
  meal: ResolvedMeal | null;
  title: string;
  status: 'todo' | 'done' | 'skipped';
  replaced: boolean;
  tags: string[];
}

@Component({
  selector: 'app-week-page',
  imports: [DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './week-page.html',
  styleUrl: './week-page.scss',
})
export class WeekPage {
  private readonly store = inject(DayStore);
  protected meta(slot: MealSlot) {
    return slotMeta(this.catalog(), slot);
  }
  private readonly router = inject(Router);

  protected readonly monday = signal<IsoDate>(mondayOf(today()));
  protected readonly todayDate = today();
  protected readonly catalog = this.store.catalog;
  /** Slot del piano (righe della griglia), con etichetta e colore. */
  protected readonly slots = computed(() =>
    this.catalog().slots.map((s) => ({ id: s.id, ...slotMeta(this.catalog(), s.id) })),
  );

  protected readonly days = computed(() =>
    Array.from({ length: 7 }, (_, i) => {
      const date = addDays(this.monday(), i);
      return {
        date,
        jsDate: parseIsoDate(date),
        short: WEEKDAY_SHORT[i],
        day: this.store.day(date),
      };
    }),
  );
  protected readonly isThisWeek = computed(() => this.monday() === mondayOf(today()));
  protected readonly cycleWeek = computed(() => this.days()[0].day.week);
  protected readonly range = computed(() => ({
    from: this.days()[0].jsDate,
    to: this.days()[6].jsDate,
  }));
  /**
   * Media al giorno di calorie e proteine: conta la media della settimana, non il singolo giorno.
   * Si contano i giorni senza pasti liberi da compilare, fino a oggi.
   */
  protected readonly averages = computed(() => {
    const catalog = this.catalog();
    const foods = (id: string) => catalog.foods.get(id);
    const done = this.days()
      .map((d) => d.day)
      .filter((d) => d.date <= this.todayDate && !d.meals.some((m) => m.free));
    if (!done.length) return null;
    const totals = done.map((d) =>
      sumMacros(d.meals.filter((m) => m.log?.status !== 'skipped').map((m) => portionsMacros(foods, m.portions))),
    );
    const avg = (k: 'kcal' | 'p') => totals.reduce((a, t) => a + t[k], 0) / totals.length;
    return { kcal: avg('kcal'), p: avg('p'), n: done.length, kcalTarget: catalog.meta.kcal, pTarget: catalog.meta.proteinG };
  });

  protected readonly summary = computed(() =>
    weekSummary(this.catalog(), this.store.resolver(), this.monday()),
  );
  protected readonly warnings = computed(() =>
    weekWarnings(this.catalog(), this.store.resolver(), this.monday()),
  );

  /** Griglia: righe = slot, colonne = giorni. */
  protected readonly grid = computed(() =>
    this.slots()
      .map((s) => ({
        slot: s.id,
        meta: s,
        cells: this.days().map((d) => this.cell(d.day.meals.find((m) => m.slot === s.id) ?? null)),
      }))
      .filter((row) => row.cells.some((c) => c.meal)),
  );

  /** Per il telefono: un elenco per giorno. */
  protected readonly list = computed(() =>
    this.days().map((d) => ({
      ...d,
      cells: d.day.meals.map((m) => this.cell(m)),
    })),
  );

  private cell(meal: ResolvedMeal | null): Cell {
    if (!meal) return { meal: null, title: '', status: 'todo', replaced: false, tags: [] };
    const tags: string[] = [];
    const catalog = this.catalog();
    if (meal.option) {
      if (catalog.hasTag(meal.option, 'pesce')) tags.push('🐟');
      if (catalog.hasTag(meal.option, 'carne-rossa')) tags.push('🥩');
      if (catalog.hasTag(meal.option, 'legume')) tags.push('🫘');
    }
    return {
      meal,
      title: meal.free ? 'Libero' : meal.option!.title,
      status: meal.log?.status ?? 'todo',
      replaced: !!meal.log?.optionId && meal.log.optionId !== meal.planned?.id,
      tags,
    };
  }

  // ---------- Inverti giorni ----------
  // Tieni premuto un giorno (o trascina subito la maniglia ⠿), spostalo su un altro e lascia:
  // i due giorni si scambiano con un'animazione. Toccando due maniglie si scambiano lo stesso.

  protected readonly dragFrom = signal<IsoDate | null>(null);
  protected readonly dragOver = signal<IsoDate | null>(null);
  /** Primo giorno scelto toccando la maniglia (senza trascinare). */
  protected readonly picked = signal<IsoDate | null>(null);
  private press: {
    date: IsoDate;
    x: number;
    y: number;
    el: HTMLElement;
    timer?: ReturnType<typeof setTimeout>;
    active: boolean;
    handle: boolean;
  } | null = null;
  private suppressClick = false;

  private readonly onMove = (ev: PointerEvent) => this.pointerMove(ev);
  private readonly onUp = () => void this.pointerUp();
  /** iOS: durante il trascinamento la pagina non deve scorrere. */
  private readonly blockScroll = (ev: TouchEvent) => {
    if (this.press?.active) ev.preventDefault();
  };
  /** Dopo un trascinamento il "click" finale non deve aprire il giorno. */
  private readonly eatClick = (ev: MouseEvent) => {
    if (!this.suppressClick) return;
    ev.stopPropagation();
    ev.preventDefault();
    this.suppressClick = false;
  };

  constructor() {
    document.addEventListener('touchmove', this.blockScroll, { passive: false });
    document.addEventListener('click', this.eatClick, true);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('touchmove', this.blockScroll);
      document.removeEventListener('click', this.eatClick, true);
      this.endListeners();
    });
  }

  /** Pressione su un giorno: dopo 350 ms fermi si solleva; sulla maniglia parte subito. */
  protected pressStart(ev: PointerEvent, date: IsoDate, handle = false): void {
    if (ev.button > 0 || this.press) return;
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-date]');
    if (!el) return;
    if (handle) ev.preventDefault();
    this.press = { date, x: ev.clientX, y: ev.clientY, el, active: false, handle };
    if (!handle) this.press.timer = setTimeout(() => this.lift(), 350);
    document.addEventListener('pointermove', this.onMove);
    document.addEventListener('pointerup', this.onUp);
    document.addEventListener('pointercancel', this.onUp);
  }

  private lift(): void {
    const p = this.press;
    if (!p) return;
    p.active = true;
    this.dragFrom.set(p.date);
    navigator.vibrate?.(15);
  }

  private pointerMove(ev: PointerEvent): void {
    const p = this.press;
    if (!p) return;
    const dx = ev.clientX - p.x;
    const dy = ev.clientY - p.y;
    if (!p.active) {
      if (Math.abs(dx) + Math.abs(dy) > 10) {
        if (p.handle) this.lift();
        else return this.cancelPress(); // si stava scorrendo la pagina
      } else return;
    }
    p.el.style.transform = `translate(${dx}px, ${dy}px) scale(1.03)`;
    // Sotto il dito c'è la scheda sollevata: si guarda attraverso.
    p.el.style.pointerEvents = 'none';
    const over = document
      .elementFromPoint(ev.clientX, ev.clientY)
      ?.closest<HTMLElement>('[data-date]');
    const date = over?.dataset['date'] ?? null;
    this.dragOver.set(date && date !== p.date ? date : null);
  }

  private async pointerUp(): Promise<void> {
    const p = this.press;
    if (!p) return;
    const over = this.dragOver();
    this.cancelPress();
    if (p.active) {
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false), 400);
      this.picked.set(null);
      if (over) await this.swap(p.date, over);
      return;
    }
    if (!p.handle) return;
    // Tocco sulla maniglia: primo giorno scelto, poi il secondo.
    const first = this.picked();
    if (!first) this.picked.set(p.date);
    else {
      this.picked.set(null);
      if (first !== p.date) await this.swap(first, p.date);
    }
  }

  private cancelPress(): void {
    const p = this.press;
    if (!p) return;
    clearTimeout(p.timer);
    p.el.style.transform = '';
    p.el.style.pointerEvents = '';
    this.press = null;
    this.dragFrom.set(null);
    this.dragOver.set(null);
    this.endListeners();
  }

  private endListeners(): void {
    document.removeEventListener('pointermove', this.onMove);
    document.removeEventListener('pointerup', this.onUp);
    document.removeEventListener('pointercancel', this.onUp);
  }

  /** Scambia e anima: ogni giorno riceve il contenuto dell'altro "volando" dalla sua posizione. */
  private async swap(a: IsoDate, b: IsoDate): Promise<void> {
    const els = (d: IsoDate) =>
      [...document.querySelectorAll<HTMLElement>(`[data-date="${d}"]`)].filter(
        (e) => e.offsetParent,
      );
    const ra = els(a).map((e) => e.getBoundingClientRect());
    const rb = els(b).map((e) => e.getBoundingClientRect());
    await this.store.swapDays(a, b);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    requestAnimationFrame(() => {
      const fly = (list: HTMLElement[], from: DOMRect[], to: DOMRect[]) =>
        list.forEach((el, i) => {
          if (!from[i] || !to[i]) return;
          const dx = to[i].left - from[i].left;
          const dy = to[i].top - from[i].top;
          el.animate(
            [
              { transform: `translate(${dx}px, ${dy}px)`, opacity: 0.6 },
              { transform: 'translate(0, 0)', opacity: 1 },
            ],
            { duration: 420, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)' },
          );
        });
      fly(els(a), ra, rb);
      fly(els(b), rb, ra);
    });
  }

  protected isChanged(date: IsoDate): boolean {
    const o = this.store.day(date).options;
    return o.gym !== undefined || !!o.planFrom;
  }

  protected resetDay(date: IsoDate): Promise<void> {
    return this.store.resetDay(date);
  }

  protected go(weeks: number): void {
    this.monday.update((m) => addDays(m, weeks * 7));
  }

  protected goThisWeek(): void {
    this.monday.set(mondayOf(today()));
  }

  protected open(date: IsoDate, slot?: MealSlot): void {
    void this.router.navigate(['/oggi'], { queryParams: { d: date, pasto: slot ?? null } });
  }
}
