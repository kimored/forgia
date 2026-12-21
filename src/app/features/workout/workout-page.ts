import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { WorkoutTabs } from './workout-tabs';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { DEFAULT_WARMUP, SettingsService } from '../../core/data/settings.service';
import { WorkoutStore } from '../../core/data/workout.store';
import { addDays, parseIsoDate, today, weekDates, type IsoDate } from '../../core/domain/dates';
import { DayStore } from '../../core/data/day.store';
import { exerciseStats, nextGymDay, type PlannedExercise } from '../../core/domain/workout';
import { ProgramService } from '../../core/data/program.service';
import type { ExerciseInfo } from '../../core/models/workout';
import { ExerciseDetail } from './exercise-detail';
import { ProfileService } from '../../core/data/profile.service';
import { RestTimerService } from '../../core/platform/rest-timer.service';
import { BottomSheet } from '../../shared/ui/bottom-sheet';
import { LineChart } from '../../shared/ui/line-chart';
import { ExerciseCard, type SetDone, type SetRef } from './exercise-card';

interface WakeLockSentinelLike {
  release(): Promise<void>;
}

/** Esercizio della seduta; autoFrom = sostituito perché manca l'attrezzo. */
type SessionExercise = PlannedExercise & { autoFrom?: ExerciseInfo };

@Component({
  selector: 'app-workout-page',
  imports: [
    DatePipe,
    RouterLink,
    WorkoutTabs,
    ExerciseCard,
    BottomSheet,
    LineChart,
    ExerciseDetail,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workout-page.html',
  styleUrl: './workout-page.scss',
})
export class WorkoutPage {
  protected readonly store = inject(WorkoutStore);
  protected readonly timer = inject(RestTimerService);
  private readonly profiles = inject(ProfileService);
  private readonly settings = inject(SettingsService);
  protected readonly programs = inject(ProgramService);

  /** Query param ?d=YYYY-MM-DD: apre (e pianifica) un altro giorno. */
  readonly d = input<string>();
  private readonly router = inject(Router);
  protected readonly date = computed(() => {
    const d = this.d();
    return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : today();
  });
  protected readonly isToday = computed(() => this.date() === today());
  protected readonly isFuture = computed(() => this.date() > today());
  protected readonly jsDate = computed(() => parseIsoDate(this.date()));
  /** Allenarsi in un giorno di riposo, o con un'altra scheda. */
  protected readonly force = signal(false);
  private readonly days = inject(DayStore);
  /** Scelte salvate per questa data (si possono preparare in anticipo). */
  private readonly choice = computed(() => this.days.workoutPlan(this.date()));
  protected readonly templateId = computed(() => this.choice().templateId);
  /** Seduta n° della settimana scelta a mano (0 = prima). */
  protected readonly slotIndex = computed(() => this.choice().slotIndex);
  /** Varianti scelte (indice esercizio → id esercizio alternativo). */
  protected readonly swaps = computed(
    () => new Map(Object.entries(this.choice().swaps ?? {}).map(([k, v]) => [Number(k), v])),
  );

  protected readonly session = computed(() => this.store.sessionOn(this.date()));
  protected readonly plan = computed(() => {
    const s = this.session();
    return this.store.plan(this.date(), {
      force: this.force() || !!s,
      templateId: this.templateId() ?? s?.templateId,
      slotIndex: this.slotIndex() ?? s?.slotIndex,
    });
  });
  /** Esercizi della seduta: sostituzioni scelte, e quelli senza attrezzo cambiati in automatico. */
  protected readonly exercises = computed<SessionExercise[]>(() => {
    this.store.library.loaded();
    const plan = this.plan();
    const swaps = this.swaps();
    const off = this.store.unavailable();
    const list: SessionExercise[] = (plan?.exercises ?? []).map((e, i) => {
      const alt = swaps.get(i);
      if (!alt) return e;
      // Variante: l'originale diventa a sua volta un'alternativa.
      return {
        ...e,
        info: this.store.library.lookup(alt),
        alternatives: [e.info, ...e.alternatives.filter((a) => a.id !== alt)],
      };
    });
    const used = new Set(list.map((e) => e.info.id));
    return list.map((e, i) => {
      if (!off.has(e.info.id) || swaps.has(i)) return e;
      const pick = this.options(e, used)[0];
      if (!pick) return e;
      used.add(pick.id);
      return { ...e, info: pick, alternatives: [e.info, ...e.alternatives.filter((a) => a.id !== pick.id)], autoFrom: e.info };
    });
  });

  /** Alternative possibili per un esercizio: quelle del programma, poi le simili del catalogo. */
  private options(e: PlannedExercise, exclude: Set<string>): ExerciseInfo[] {
    const off = this.store.unavailable();
    const out = new Map<string, ExerciseInfo>();
    const ok = (x: ExerciseInfo) => !exclude.has(x.id) && !off.has(x.id) && x.id !== e.info.id;
    for (const a of e.alternatives) if (ok(a)) out.set(a.id, a);
    for (const v of this.store.library.variants(e.info).same) {
      if (out.size >= 6) break;
      if (ok(v)) out.set(v.id, v);
    }
    return [...out.values()];
  }

  /** Tutte le schede del programma, per fase (si può fare una scheda di un'altra fase). */
  protected readonly templateGroups = computed(() =>
    this.programs
      .program()
      .phases.map((ph) => ({ id: ph.id, name: ph.name, templates: ph.templates })),
  );
  protected readonly templateCount = computed(() =>
    this.templateGroups().reduce((n, g) => n + g.templates.length, 0),
  );
  /** Scelta "è la seduta n° X della settimana": tante quante le schede in rotazione (almeno i giorni di palestra). */
  protected readonly slotChoices = computed(() => {
    const p = this.plan();
    const n = Math.max(p?.phase.rotation.length ?? 1, this.profiles.effective().gymDays.length, 1);
    return Array.from({ length: n }, (_, i) => ({
      i,
      label: `${i + 1}ª della settimana`,
      template: p?.phase.templates.find(
        (t) => t.id === p.phase.rotation[i % p.phase.rotation.length],
      )?.name,
    }));
  });
  protected readonly next = computed(() =>
    nextGymDay(this.date(), this.profiles.effective().gymDays, this.store.gymOn()),
  );

  /** Giorni dove spostare l'allenamento di oggi: il resto della settimana e i 7 giorni seguenti senza palestra. */
  protected readonly moveTargets = computed(() => {
    const gymOn = this.store.gymOn();
    const d = this.date();
    const range = [...weekDates(d), ...Array.from({ length: 7 }, (_, i) => addDays(d, i + 1))];
    return [...new Set(range)]
      .filter((x) => x !== d && !gymOn(x) && !this.store.sessionOn(x))
      .sort();
  });
  /** Allenamenti della settimana (non ancora fatti) che si possono portare a oggi. */
  protected readonly pullSources = computed(() => {
    const gymOn = this.store.gymOn();
    const d = this.date();
    return weekDates(d).filter((x) => x !== d && gymOn(x) && !this.store.sessionOn(x));
  });
  protected readonly notes = computed(() => this.programs.program().notes);
  protected readonly phaseManual = computed(() => !!this.settings.settings().workoutPhase);

  protected readonly progress = computed(() => {
    const s = this.session();
    const done = s?.id ? this.store.setsOf(s.id).length : 0;
    const total = this.exercises().reduce((n, e) => n + e.sets, 0);
    return { done, total };
  });
  protected readonly consistency = this.store.consistency;

  // ---------- Durata della seduta ----------

  private readonly now = signal(Date.now());
  protected readonly elapsed = computed(() => {
    const s = this.session();
    if (!s) return null;
    const end = s.endedAt ? Date.parse(s.endedAt) : this.now();
    const sec = Math.max(0, Math.round((end - Date.parse(s.startedAt)) / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const ss = String(sec % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  });

  private wakeLock: WakeLockSentinelLike | null = null;

  constructor() {
    // Il catalogo completo serve per i suggerimenti "Varia con".
    void this.store.library.load().catch(() => undefined);
    const t = setInterval(() => this.now.set(Date.now()), 1000);
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => {
      clearInterval(t);
      void this.wakeLock?.release();
    });
    // Schermo acceso durante la seduta (dove supportato).
    effect(() => {
      const active = !!this.session() && !this.session()!.endedAt;
      if (active) void this.keepAwake();
      else {
        void this.wakeLock?.release();
        this.wakeLock = null;
      }
    });
  }

  private async keepAwake(): Promise<void> {
    if (this.wakeLock) return;
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> };
      };
      this.wakeLock = (await nav.wakeLock?.request('screen')) ?? null;
    } catch {
      this.wakeLock = null;
    }
  }

  // ---------- Azioni ----------

  protected async startSession(): Promise<void> {
    const plan = this.plan();
    if (plan && !this.session()) await this.store.start(plan);
  }

  protected async onSet(e: SetDone, index: number): Promise<void> {
    const plan = this.plan();
    if (!plan) return;
    let session = this.session();
    if (!session) {
      const id = await this.store.start(plan);
      session = {
        id,
        date: plan.date,
        phaseId: plan.phase.id,
        templateId: plan.template.id,
        startedAt: new Date().toISOString(),
      };
    }
    await this.store.logSet(session, e.exercise.info.id, e.set, e.kg, e.reps, e.note);

    // In superserie il recupero parte dopo l'ultimo esercizio della coppia.
    const list = this.exercises();
    const nextEx = list[index + 1];
    if (e.exercise.superset && nextEx?.superset === e.exercise.superset) return;
    const isLastSet = e.set >= e.exercise.sets;
    const label = isLastSet
      ? nextEx
        ? `Poi: ${nextEx.info.name}`
        : 'Ultima serie fatta 💪'
      : `${e.exercise.info.name} · serie ${e.set + 1}`;
    this.timer.start(e.exercise.rest[1], label);
  }

  /** Correzione di una serie già fatta: nessun nuovo recupero. */
  protected async onEdit(e: SetDone): Promise<void> {
    const session = this.session();
    if (session?.id)
      await this.store.logSet(session, e.exercise.info.id, e.set, e.kg, e.reps, e.note);
  }

  /** Serie spuntata per sbaglio: si toglie e si ferma il recupero partito con lei. */
  protected async onUndo(e: SetRef): Promise<void> {
    const session = this.session();
    if (!session?.id) return;
    await this.store.removeSet(session, e.exercise.info.id, e.set);
    this.timer.skip();
  }

  protected async finish(): Promise<void> {
    const s = this.session();
    if (s?.id) await this.store.finish(s.id);
    this.timer.skip();
  }

  protected async remove(): Promise<void> {
    const s = this.session();
    if (!s?.id) return;
    const n = this.progress().done;
    const msg = n
      ? `Eliminare la seduta e le ${n} serie registrate? Non si può annullare.`
      : 'Eliminare la seduta?';
    if (!confirm(msg)) return;
    this.timer.skip();
    await this.store.remove(s.id);
  }

  protected async resume(): Promise<void> {
    const s = this.session();
    if (s?.id) await this.store.resume(s.id);
  }

  protected chooseSlot(value: string): void {
    void this.days.setWorkoutPlan(this.date(), { slotIndex: value === '' ? undefined : Number(value) });
  }

  /** Giorno precedente/successivo (per rivedere o pianificare). */
  protected goDay(delta: number): void {
    const d = addDays(this.date(), delta);
    void this.router.navigate(['/allenamento'], { queryParams: { d: d === today() ? null : d }, replaceUrl: true });
    this.force.set(false);
  }

  protected goToday(): void {
    void this.router.navigate(['/allenamento'], { replaceUrl: true });
    this.force.set(false);
  }

  /** Torna alla scheda prevista per il giorno (senza scelte né sostituzioni). */
  protected resetChoice(): void {
    void this.days.setWorkoutPlan(this.date(), {});
  }
  protected readonly hasChoice = computed(() => Object.keys(this.choice()).length > 0);

  /**
   * Suggerimenti per variare: le alternative del programma, poi esercizi simili del catalogo
   * (stesso movimento), senza quelli già nella seduta.
   */
  protected readonly suggestions = computed(() => {
    const list = this.exercises();
    const inSession = new Set(list.map((e) => e.info.id));
    return list.map((e) => this.options(e, inSession).slice(0, 4));
  });

  /** "Non c'è nella mia palestra": non verrà più proposto e si sostituisce da solo. */
  protected async markUnavailable(id: string): Promise<void> {
    const name = this.store.library.lookup(id).name;
    if (!confirm(`${name} non si può fare nella tua palestra? Non verrà più proposto e, dove è in scheda, verrà sostituito.`)) return;
    await this.store.setUnavailable(id, true);
  }

  // ---------- Fase del programma ----------

  protected readonly phases = computed(() => this.programs.program().phases);
  /** Registra il passaggio a un'altra fase dal lunedì di questa settimana. */
  protected async changePhase(phaseId: string): Promise<void> {
    if (!phaseId) return;
    await this.store.startPhase(phaseId, this.date());
    void this.days.setWorkoutPlan(this.date(), {});
  }

  // ---------- Riscaldamento ----------

  protected readonly warmup = computed(() => this.settings.settings().warmup ?? DEFAULT_WARMUP);
  private readonly warmDone = signal(new Map<string, Set<number>>());
  protected readonly warmChecked = computed(() => this.warmDone().get(this.date()) ?? new Set<number>());
  protected readonly warmOpen = linkedSignal(() => !this.session());

  protected toggleWarm(i: number): void {
    const map = new Map(this.warmDone());
    const set = new Set(map.get(this.date()) ?? []);
    if (set.has(i)) set.delete(i);
    else set.add(i);
    map.set(this.date(), set);
    this.warmDone.set(map);
  }

  /** Allenamento previsto dal profilo ma saltato per questa data. */
  protected readonly skipped = computed(() => !this.store.gymOn()(this.date()) && this.days.defaultGym(this.date()));

  /** Salta l'allenamento senza spostarlo (sparisce anche lo shaker del post-allenamento). */
  protected async skipWorkout(): Promise<void> {
    if (!confirm('Saltare questo allenamento? Verrà tolto anche lo shaker del post-allenamento.')) return;
    await this.days.setGym(this.date(), false);
    this.force.set(false);
  }

  protected restoreWorkout(): Promise<void> {
    return this.days.setGym(this.date(), true);
  }

  /** Sposta l'allenamento di oggi (con lo shaker) a un altro giorno. */
  protected async moveTo(target: IsoDate): Promise<void> {
    if (!target) return;
    await this.days.moveWorkout(this.date(), target);
    this.force.set(false);
  }

  /** Porta a oggi l'allenamento previsto in un altro giorno della settimana. */
  protected async pullFrom(source: IsoDate): Promise<void> {
    if (!source) return;
    await this.days.moveWorkout(source, this.date());
  }

  protected chooseTemplate(id: string): void {
    void this.days.setWorkoutPlan(this.date(), { slotIndex: this.slotIndex(), templateId: id || undefined });
  }

  /** Sostituzione solo per questa data (resta salvata, anche se pianificata in anticipo). */
  protected swap(index: number, exerciseId: string): void {
    const next: Record<string, string> = { ...(this.choice().swaps ?? {}) };
    const original = this.plan()?.exercises[index]?.info.id;
    if (exerciseId === original) delete next[index];
    else next[index] = exerciseId;
    void this.days.setWorkoutPlan(this.date(), { ...this.choice(), swaps: next });
  }

  /** Sostituzione per sempre: cambia la scheda nel programma (il vecchio resta tra le alternative). */
  protected async swapAlways(index: number, exerciseId: string): Promise<void> {
    const plan = this.plan();
    if (!plan) return;
    const name = this.store.library.lookup(exerciseId).name;
    if (!confirm(`Usare ${name} in tutte le prossime sedute di "${plan.template.name}"? Il programma verrà modificato.`)) return;
    await this.programs.replaceExercise(plan.template.id, index, exerciseId);
    // La sostituzione di questa data non serve più: ora è nel programma.
    const next: Record<string, string> = { ...(this.choice().swaps ?? {}) };
    delete next[index];
    await this.days.setWorkoutPlan(this.date(), { ...this.choice(), swaps: next });
  }

  // ---------- Dettaglio e varianti ----------

  protected readonly detailOpen = signal(false);
  protected readonly detailInfo = signal<ExerciseInfo | null>(null);
  private readonly detailIndex = signal<number | null>(null);

  protected openDetail(info: ExerciseInfo, index: number): void {
    this.detailInfo.set(info);
    this.detailIndex.set(index);
    this.detailOpen.set(true);
  }

  protected useVariant(id: string): void {
    const i = this.detailIndex();
    if (i !== null) this.swap(i, id);
    this.detailOpen.set(false);
  }

  protected useVariantAlways(id: string): void {
    const i = this.detailIndex();
    this.detailOpen.set(false);
    if (i !== null) void this.swapAlways(i, id);
  }

  // ---------- Storico ----------

  protected readonly historyOpen = signal(false);
  protected readonly historyId = signal<string | null>(null);
  protected readonly historyData = computed(() => {
    const id = this.historyId();
    if (!id) return null;
    const pts = exerciseStats(this.store.sets(), id);
    const fmt = (d: string) =>
      new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' }).format(parseIsoDate(d));
    return {
      name: this.store.library.lookup(id).name,
      maxKg: pts.map((p) => ({ label: fmt(p.date), value: p.maxKg })),
      volume: pts.map((p) => ({ label: fmt(p.date), value: p.volume })),
      sessions: this.store.history(id).slice(0, 12),
      bodyweight: pts.length > 0 && pts.every((p) => p.maxKg === 0),
      reps: pts.map((p) => ({ label: fmt(p.date), value: p.bestReps })),
    };
  });

  protected openHistory(id: string): void {
    this.historyId.set(id);
    this.historyOpen.set(true);
  }

  protected setsLabel(sets: { kg: number; reps: number }[]): string {
    return sets
      .map((s) => (s.kg ? `${String(s.kg).replace('.', ',')}×${s.reps}` : `${s.reps}`))
      .join(' · ');
  }

  protected fmtTime(sec: number): string {
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  }
}
