import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { DayStore } from '../../core/data/day.store';
import { ProfileService } from '../../core/data/profile.service';
import { addDays, parseIsoDate, today, type IsoDate } from '../../core/domain/dates';
import { dayTips, dayToggles } from '../../core/domain/day-rules';
import type { ResolvedMeal } from '../../core/domain/day-plan';
import type { MealSlot } from '../../core/models/plan';
import type { PersonalReminder } from '../../core/models/profile';
import { slotMeta } from '../../shared/meal-format';
import { mediaSignal } from '../../shared/media';
import { BottomSheet } from '../../shared/ui/bottom-sheet';
import { CheckButton } from '../../shared/ui/check-button';
import { MealCard } from './meal-card';
import { MealDetail } from './meal-detail';
import { ProgressStore } from '../../core/data/progress.store';
import { macrosLine, portionsMacros, proteinAdvice, sumMacros } from '../../core/domain/nutrition';

type Entry =
  | { kind: 'meal'; time: string; meal: ResolvedMeal }
  | { kind: 'gym'; time: string; end: string; skipped: boolean }
  | { kind: 'reminder'; time: string; reminder: PersonalReminder; done: boolean };

const SWIPE_MIN_PX = 70;

@Component({
  selector: 'app-today-page',
  imports: [DatePipe, DecimalPipe, MealCard, MealDetail, BottomSheet, CheckButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './today-page.html',
  styleUrl: './today-page.scss',
})
export class TodayPage {
  protected readonly store = inject(DayStore);
  private readonly profiles = inject(ProfileService);

  /** ≥ 900 px: dettaglio affiancato invece del bottom sheet. */
  protected readonly wide = mediaSignal('(min-width: 900px)');

  /** Query param ?d=YYYY-MM-DD&pasto=slot (dalla vista Settimana). */
  readonly d = input<string>();
  readonly pasto = input<string>();

  protected readonly date = signal<IsoDate>(today());

  constructor() {
    effect(() => {
      const d = this.d();
      const slot = this.pasto() as MealSlot | undefined;
      untracked(() => {
        if (d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d !== this.date()) {
          this.direction.set(null);
          this.date.set(d);
        } else if (!d && this.date() !== today()) {
          // Tap sul tab "Oggi" senza parametri: si torna al giorno corrente.
          this.direction.set(null);
          this.date.set(today());
        }
        if (slot && this.store.catalog().slot(slot)) this.openMeal(slot);
      });
    });
  }
  protected readonly direction = signal<'next' | 'prev' | null>(null);
  protected readonly isToday = computed(() => this.date() === today());
  protected readonly jsDate = computed(() => parseIsoDate(this.date()));

  protected readonly day = computed(() => this.store.day(this.date()));
  protected readonly profile = this.profiles.effective;
  protected readonly habits = computed(() => this.store.habits(this.date()));
  protected readonly tips = computed(() => dayTips(this.store.catalog(), this.day()));
  protected readonly toggles = computed(() => dayToggles(this.store.catalog(), this.day()));
  protected readonly plan = computed(() => this.store.catalog().meta);
  private readonly progress = inject(ProgressStore);

  /** Obiettivo di proteine: quello del piano, altrimenti 1,8 g per kg di peso. */
  protected readonly proteinTarget = computed(() => {
    const planned = this.store.catalog().meta.proteinG;
    if (planned) return planned;
    const kg = this.progress.weights().at(-1)?.kg ?? this.profile().startWeightKg ?? 75;
    return Math.round(kg * 1.8);
  });
  /**
   * Proteine del giorno, utilità dello shaker e proposta di cambio pasto se mancano.
   * Il riferimento è il giorno come l'ha previsto il piano: se si sposta l'allenamento
   * (niente shaker) o si cambiano pasti e le proteine calano, si propone come recuperarle.
   */
  protected readonly protein = computed(() => {
    const catalog = this.store.catalog();
    const day = this.day();
    const foods = (id: string) => catalog.foods.get(id);
    const post = catalog.slots.find((s) => s.gymOnly)?.id;
    const planned = this.store.plannedDay(this.date());
    const plannedP = sumMacros(
      planned.meals.filter((m) => !m.free).map((m) => portionsMacros(foods, m.portions)),
    ).p;
    // Con pasti liberi (ancora da compilare) non si sa cosa si mangia: niente proposte.
    const free = day.meals.some((m) => m.free);
    // Se il piano prevedeva pasti liberi, le sue proteine non sono un riferimento completo.
    const plannedFree = planned.meals.some((m) => m.free);
    // In barra sempre il fabbisogno; per le proposte, quanto prevedeva il piano per quel giorno.
    const target = this.proteinTarget();
    const reference = free ? 0 : plannedFree ? target : Math.round(plannedP);
    const a = proteinAdvice(foods, day.meals, reference, post, (slot) =>
      this.store
        .variants(this.date(), slot)
        .filter((v) => !v.warnings.some((w) => w.level === 'warn'))
        .map((v) => v.option),
    );
    // Lo shaker serve se senza di lui non si arriva al fabbisogno (piano o 1,8 g/kg).
    const shakeNeeded = a.hasPost && a.withoutPost < this.proteinTarget();
    // Mangiato davvero: solo i pasti spuntati come fatti (si aggiorna a ogni spunta).
    const eaten = sumMacros(
      day.meals.filter((m) => !m.free && m.log?.status === 'done').map((m) => portionsMacros(foods, m.portions)),
    );
    const doneCount = day.meals.filter((m) => m.log?.status === 'done').length;
    return {
      ...a,
      eaten,
      eatenLine: macrosLine(eaten),
      doneCount,
      mealCount: day.meals.length,
      shakeNeeded,
      need: this.proteinTarget(),
      target,
      reference,
      free,
      line: macrosLine(a.total),
      pct: Math.min(100, (eaten.p / Math.max(1, target)) * 100),
      /** Parte prevista ma non ancora mangiata (barra più chiara). */
      pctPlanned: Math.min(100, (a.total.p / Math.max(1, target)) * 100),
    };
  });
  protected async applyProteinSwap(slot: MealSlot, optionId: string): Promise<void> {
    await this.store.replace(this.date(), slot, optionId);
    this.flash('Dieta del giorno aggiornata');
  }

  protected readonly hasFree = computed(() => this.day().meals.some((m) => m.free));
  /** Abitudini del piano (es. integratori) con spunta e giorni di fila. */
  protected readonly planHabits = computed(() => {
    const day = this.day();
    const done = this.habits().done ?? {};
    return this.store.catalog().habits.map((h) => ({
      ...h,
      done: !!done[h.id],
      hintNow: (day.gym ? h.hintGym : undefined) ?? h.hint,
      streak: this.store.habitStreak(this.date(), h.id),
    }));
  });

  protected readonly entries = computed<Entry[]>(() => {
    const day = this.day();
    const p = this.profile();
    const doneReminders = new Set(this.habits().reminders ?? []);
    const list: Entry[] = [
      ...p.reminders
        .filter((r) => r.enabled)
        .map<Entry>((r) => ({
          kind: 'reminder',
          time: r.time,
          reminder: r,
          done: doneReminders.has(r.id),
        })),
      ...day.meals.map<Entry>((m) => ({ kind: 'meal', time: m.time, meal: m })),
    ];
    const gymTime = p.times['palestra'] ?? '22:00';
    if (day.gym) list.push({ kind: 'gym', time: gymTime, end: p.gymEnd, skipped: false });
    // Palestra saltata: resta visibile per poterla ripristinare.
    else if (this.store.defaultGym(day.date)) list.push({ kind: 'gym', time: gymTime, end: p.gymEnd, skipped: true });
    // A parità di orario la palestra viene prima del post-allenamento.
    return list.sort((a, b) => a.time.localeCompare(b.time) || (a.kind === 'gym' ? -1 : 1));
  });

  // ---------- Selezione e varianti ----------

  private readonly picked = signal<MealSlot | null>(null);
  protected readonly sheetOpen = signal(false);
  protected readonly menuSlot = signal<MealSlot | null>(null);
  protected readonly menuOpen = signal(false);
  protected readonly toast = signal<string | null>(null);

  /** Su schermi larghi c'è sempre un pasto selezionato: il primo ancora da fare. */
  protected readonly selectedSlot = computed<MealSlot | null>(() => {
    const p = this.picked();
    if (p && this.day().meals.some((m) => m.slot === p)) return p;
    if (!this.wide()) return p;
    const meals = this.day().meals;
    return (meals.find((m) => (m.log?.status ?? 'todo') === 'todo') ?? meals[0]).slot;
  });
  protected readonly selectedMeal = computed(
    () => this.day().meals.find((m) => m.slot === this.selectedSlot()) ?? null,
  );
  protected readonly variants = computed(() => {
    const slot = this.selectedSlot();
    return slot ? this.store.variants(this.date(), slot) : [];
  });
  protected readonly menuMeal = computed(
    () => this.day().meals.find((m) => m.slot === this.menuSlot()) ?? null,
  );

  protected slotLabel(slot: MealSlot): string {
    return slotMeta(this.store.catalog(), slot).label;
  }

  protected openMeal(slot: MealSlot): void {
    this.picked.set(slot);
    if (!this.wide()) this.sheetOpen.set(true);
  }

  protected openMenu(slot: MealSlot): void {
    this.menuSlot.set(slot);
    this.menuOpen.set(true);
  }

  protected async pick(optionId: string): Promise<void> {
    const slot = this.selectedSlot();
    if (!slot) return;
    const meal = this.selectedMeal();
    if (meal?.option?.id === optionId) return;
    await this.store.replace(this.date(), slot, optionId);
    this.flash(optionId === meal?.planned?.id ? 'Tornato al previsto' : 'Pasto sostituito');
    if (!this.wide()) setTimeout(() => this.sheetOpen.set(false), 380);
  }

  protected toggle(slot: MealSlot): void {
    void this.store.toggleDone(this.date(), slot);
  }

  protected skip(slot: MealSlot): void {
    const status = this.day().meals.find((m) => m.slot === slot)?.log?.status;
    void this.store.setStatus(this.date(), slot, status === 'skipped' ? 'todo' : 'skipped');
  }

  protected reset(slot: MealSlot): void {
    void this.store.resetToPlan(this.date(), slot);
    this.flash('Tornato al previsto');
  }

  protected menuAction(action: 'done' | 'skip' | 'replace' | 'reset' | 'clear'): void {
    const slot = this.menuSlot();
    if (!slot) return;
    this.menuOpen.set(false);
    const date = this.date();
    switch (action) {
      case 'done':
        void this.store.setStatus(date, slot, 'done');
        break;
      case 'skip':
        void this.store.setStatus(date, slot, 'skipped');
        break;
      case 'clear':
        void this.store.setStatus(date, slot, 'todo');
        break;
      case 'reset':
        void this.store.resetToPlan(date, slot);
        break;
      case 'replace':
        // Aspetta la chiusura del menu prima di aprire le varianti (una voce di cronologia alla volta).
        setTimeout(() => this.openMeal(slot), 260);
        break;
    }
  }

  private flash(text: string): void {
    this.toast.set(text);
    setTimeout(() => this.toast.set(null), 1600);
  }

  // ---------- Opzioni e abitudini ----------

  protected async setGym(on: boolean): Promise<void> {
    await this.store.setGym(this.date(), on);
    this.flash(on ? 'Palestra ripristinata' : 'Palestra saltata: tolto anche lo shaker');
  }

  protected toggleOption(id: string): void {
    void this.store.toggleOption(this.date(), id);
  }

  // ---------- Navigazione tra i giorni ----------

  protected go(delta: number): void {
    this.direction.set(delta > 0 ? 'next' : 'prev');
    this.picked.set(null);
    this.date.update((d) => addDays(d, delta));
  }

  protected goToday(): void {
    const t = today();
    this.direction.set(t > this.date() ? 'next' : 'prev');
    this.picked.set(null);
    this.date.set(t);
  }

  private swipe: { x: number; y: number } | null = null;

  protected swipeStart(e: PointerEvent): void {
    if (e.pointerType === 'mouse') return;
    this.swipe = { x: e.clientX, y: e.clientY };
  }

  protected swipeEnd(e: PointerEvent): void {
    if (!this.swipe) return;
    const dx = e.clientX - this.swipe.x;
    const dy = e.clientY - this.swipe.y;
    this.swipe = null;
    if (Math.abs(dx) > SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy) * 1.5) this.go(dx < 0 ? 1 : -1);
  }
}
