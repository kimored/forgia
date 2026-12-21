import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { movementLabel, movementOf, type Movement } from '../../core/domain/exercise-names';
import { WorkoutStore } from '../../core/data/workout.store';
import { exerciseImages, isBodyweight, suggestion, type PlannedExercise } from '../../core/domain/workout';
import type { ExerciseInfo, WorkoutSession } from '../../core/models/workout';

export interface SetDone {
  exercise: PlannedExercise;
  set: number;
  kg: number;
  reps: number;
  note?: string;
}

export interface SetRef {
  exercise: PlannedExercise;
  set: number;
}

/** Esercizio della scheda: immagini, tecnica, progressione e registro delle serie. */
@Component({
  selector: 'app-exercise-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './exercise-card.html',
  styleUrl: './exercise-card.scss',
})
export class ExerciseCard {
  private readonly store = inject(WorkoutStore);

  readonly planned = input.required<PlannedExercise>();
  readonly session = input<WorkoutSession | undefined>();
  readonly index = input(0);
  readonly compact = input(false);
  /** Esercizi simili per variare (tocco = sostituisci in questa seduta). */
  readonly suggestions = input<ExerciseInfo[]>([]);
  /** L'esercizio è una sostituzione rispetto al programma. */
  readonly swapped = input(false);
  /** Rendi definitiva la sostituzione nel programma. */
  readonly keep = output<string>();
  /** Torna all'esercizio del programma. */
  readonly restore = output<void>();
  /** Esercizio del programma sostituito in automatico perché manca l'attrezzo. */
  readonly autoFrom = input<ExerciseInfo | null>(null);
  /** "Non c'è nella mia palestra". */
  readonly unavailable = output<string>();
  readonly done = output<SetDone>();
  readonly edit = output<SetDone>();
  readonly undo = output<SetRef>();
  readonly history = output<string>();
  readonly swap = output<string>();
  readonly detail = output<ExerciseInfo>();

  /** Le due immagini dell'esecuzione si alternano: un'animazione leggera senza video. */
  protected readonly frame = signal(0);
  /** Tipo di movimento (spinta, tirata, gambe, core), come nella scelta del programma. */
  protected readonly movement = computed(() => {
    const i = this.planned().info;
    return movementLabel((i.movement as Movement | undefined) ?? movementOf(i.originalName ?? i.db.replace(/_/g, ' ')));
  });
  protected readonly bodyweight = computed(() => isBodyweight(this.planned().info));
  protected readonly images = computed(() => exerciseImages(this.planned().info));
  protected readonly menuOpen = signal(false);

  constructor() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      const t = setInterval(() => this.frame.update((f) => 1 - f), 1200);
      inject(DestroyRef).onDestroy(() => clearInterval(t));
    }
  }

  protected readonly last = computed(
    () => this.store.history(this.planned().info.id, this.session()?.id)[0],
  );
  protected readonly hint = computed(() => suggestion(this.planned(), this.last()));

  /** Serie già registrate in questa seduta. */
  private readonly logged = computed(() => {
    const s = this.session();
    if (!s?.id) return new Map<number, { kg: number; reps: number; note?: string }>();
    return new Map(
      this.store
        .setsOf(s.id)
        .filter((l) => l.exercise === this.planned().info.id)
        .map((l) => [l.set, { kg: l.kg, reps: l.reps, note: l.note }]),
    );
  });

  /** Valori scritti a mano prima di confermare la serie (null = campo svuotato). */
  private readonly drafts = signal(new Map<number, Draft>());
  /** Serie con il campo nota aperto. */
  protected readonly noteOpen = signal(new Set<number>());

  protected readonly rows = computed(() => {
    const p = this.planned();
    const logged = this.logged();
    const drafts = this.drafts();
    const last = this.last();
    return Array.from({ length: p.sets }, (_, i) => {
      const n = i + 1;
      const done = logged.get(n);
      const draft = drafts.get(n) ?? {};
      // La serie della volta scorsa resta l'ultima serie disponibile se oggi se ne fanno di più.
      const prev = last?.sets[i] ?? last?.sets.at(-1);
      // Precompilazione: bozza → serie già fatta → volta scorsa. Il suggerimento resta solo un testo.
      const kg = 'kg' in draft ? (draft.kg ?? null) : (done?.kg ?? prev?.kg ?? null);
      const reps = 'reps' in draft ? (draft.reps ?? null) : (done?.reps ?? prev?.reps ?? null);
      const note = 'note' in draft ? (draft.note ?? '') : (done?.note ?? '');
      return { n, kg, reps, note, done: !!done, prev, prevNote: last?.sets[i]?.note };
    });
  });

  protected readonly completed = computed(() => this.rows().filter((r) => r.done).length);

  protected restLabel(): string {
    const [a, b] = this.planned().rest;
    const f = (s: number) => (s >= 120 && s % 60 === 0 ? `${s / 60} min` : `${s} s`);
    return a === b ? f(a) : `${a}–${f(b)}`;
  }

  private setDraft(n: number, patch: Draft): void {
    const next = new Map(this.drafts());
    next.set(n, { ...next.get(n), ...patch });
    this.drafts.set(next);
  }

  private clearDraft(n: number): void {
    const next = new Map(this.drafts());
    next.delete(n);
    this.drafts.set(next);
  }

  /** Salvato a ogni tasto: niente valori persi se si tocca ✓ prima che il campo perda il focus. */
  protected setValue(n: number, field: 'kg' | 'reps', value: string): void {
    this.setDraft(n, { [field]: parseNum(value) });
  }

  protected setNote(n: number, value: string): void {
    this.setDraft(n, { note: value });
  }

  protected toggleNote(n: number): void {
    const next = new Set(this.noteOpen());
    if (next.has(n)) next.delete(n);
    else next.add(n);
    this.noteOpen.set(next);
  }

  /**
   * ✓ su una serie da fare: la registra. ✓ su una serie già fatta: la toglie (errore di tocco).
   * I valori si rileggono dai campi, così vale sempre quello che si vede.
   */
  protected confirm(row: Row, kgEl: HTMLInputElement, repsEl: HTMLInputElement): void {
    if (row.done) {
      this.undo.emit({ exercise: this.planned(), set: row.n });
      this.clearDraft(row.n);
      return;
    }
    const kg = parseNum(kgEl.value) ?? row.kg ?? 0;
    const reps = parseNum(repsEl.value) ?? row.reps ?? this.planned().range.max;
    this.done.emit({ exercise: this.planned(), set: row.n, kg, reps, note: row.note });
    this.clearDraft(row.n);
  }

  /** Correzione di una serie già registrata (valori o nota): si salva senza ripartire col recupero. */
  protected saveEdit(row: Row, kgEl: HTMLInputElement, repsEl: HTMLInputElement): void {
    if (!row.done) return;
    const kg = parseNum(kgEl.value) ?? row.kg ?? 0;
    const reps = parseNum(repsEl.value) ?? row.reps ?? 0;
    this.edit.emit({ exercise: this.planned(), set: row.n, kg, reps, note: row.note });
    this.clearDraft(row.n);
  }

  protected fmt(n: number | null): string {
    return n === null ? '' : String(n).replace('.', ',');
  }
}

interface Draft {
  kg?: number | null;
  reps?: number | null;
  note?: string;
}

type Row = { n: number; kg: number | null; reps: number | null; note: string; done: boolean };

function parseNum(value: string): number | null {
  const v = parseFloat(value.replace(',', '.').trim());
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null;
}
