import { Injectable, computed, inject, signal } from '@angular/core';
import { liveQuery } from 'dexie';
import type { SetLog, WorkoutSession } from '../models/workout';
import { mondayOf, today, type IsoDate } from '../domain/dates';
import {
  bodyweightFixes,
  historyOf,
  isBodyweight,
  plannedSession,
  weeklyConsistency,
  type PlannedSession,
} from '../domain/workout';
import { db } from './db';
import { ProfileService } from './profile.service';
import { SettingsService } from './settings.service';
import { ProgramService } from './program.service';
import { ExerciseLibraryService } from './exercise-library.service';
import { DayStore } from './day.store';
import { KvService } from './kv.service';

/** Sedute e serie registrate (IndexedDB → signals). */
@Injectable({ providedIn: 'root' })
export class WorkoutStore {
  private readonly profiles = inject(ProfileService);
  private readonly settings = inject(SettingsService);
  private readonly programs = inject(ProgramService);
  readonly library = inject(ExerciseLibraryService);
  private readonly days = inject(DayStore);
  private readonly kv = inject(KvService);
  readonly gymOn = this.days.gymOn;

  readonly sessions = signal<WorkoutSession[]>([]);
  readonly sets = signal<SetLog[]>([]);

  constructor() {
    liveQuery(() => db.sessions.toArray()).subscribe((v) => this.sessions.set(v));
    liveQuery(() => db.sets.toArray()).subscribe((v) => this.sets.set(v));
    void this.fixBodyweightOnce();
  }

  /**
   * Una volta sola: le serie a corpo libero registrate con il proprio peso (es. trazioni a 74 kg)
   * diventano 0 kg di zavorra, così storico e progressione sono coerenti.
   */
  private async fixBodyweightOnce(): Promise<void> {
    const KEY = 'fix-bodyweight-1';
    if (await this.kv.get<boolean>(KEY)) return;
    const [logs, weights] = await Promise.all([db.sets.toArray(), db.weights.toArray()]);
    const fixed = bodyweightFixes(
      logs,
      (id) => {
        try {
          return isBodyweight(this.library.lookup(id));
        } catch {
          return false;
        }
      },
      weights,
      this.profiles.effective().startWeightKg,
    );
    if (fixed.length) await db.sets.bulkPut(fixed);
    await this.kv.set(KEY, true);
  }

  plan(
    date: IsoDate,
    opts: { force?: boolean; templateId?: string; slotIndex?: number } = {},
  ): PlannedSession | null {
    const p = this.profiles.effective();
    // Legge i segnali del catalogo: quando si carica, le schede si aggiornano.
    this.library.loaded();
    return plannedSession(
      date,
      {
        // Settimane contate dall'inizio della scheda; per il programma di esempio, dall'inizio del piano.
        startDate: this.programs.program().startDate ?? p.startDate,
        gymDays: p.gymDays,
        gymOn: this.gymOn(),
        phaseOverride: this.settings.settings().workoutPhase || undefined,
        phaseStarts: this.settings.settings().phaseStarts,
        ...opts,
      },
      this.programs.program(),
      this.library.lookup,
    );
  }

  /** L'esercizio non si può fare nella palestra dell'utente. */
  readonly unavailable = computed(() => new Set(this.settings.settings().unavailableExercises ?? []));

  async setUnavailable(id: string, off: boolean): Promise<void> {
    const set = new Set(this.settings.settings().unavailableExercises ?? []);
    if (off) set.add(id);
    else set.delete(id);
    await this.settings.update({ unavailableExercises: [...set] });
  }

  /** Da questa data (il suo lunedì) si passa a un'altra fase del programma. */
  async startPhase(phaseId: string, date: IsoDate): Promise<void> {
    const monday = mondayOf(date);
    const list = (this.settings.settings().phaseStarts ?? []).filter((x) => x.date !== monday);
    await this.settings.update({ phaseStarts: [...list, { phaseId, date: monday }], workoutPhase: undefined });
  }

  sessionOn(date: IsoDate): WorkoutSession | undefined {
    return this.sessions()
      .filter((s) => s.date === date)
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))[0];
  }

  setsOf(sessionId: number): SetLog[] {
    return this.sets().filter((s) => s.sessionId === sessionId);
  }

  history(exerciseId: string, excludeSession?: number) {
    return historyOf(this.sets(), exerciseId, excludeSession);
  }

  /** Sedute con almeno una serie registrata: contano per la costanza. */
  readonly consistency = computed(() => {
    const withSets = new Set(this.sets().map((s) => s.sessionId));
    const dates = this.sessions()
      .filter((s) => s.id !== undefined && withSets.has(s.id))
      .map((s) => s.date);
    return weeklyConsistency(dates, this.profiles.effective().gymDays.length, today());
  });

  async start(plan: PlannedSession): Promise<number> {
    return db.sessions.add({
      date: plan.date,
      phaseId: plan.phase.id,
      templateId: plan.template.id,
      slotIndex: plan.slotIndex,
      startedAt: new Date().toISOString(),
    });
  }

  async finish(sessionId: number): Promise<void> {
    await db.sessions.update(sessionId, { endedAt: new Date().toISOString() });
  }

  /** Elimina una seduta con tutte le sue serie. */
  async remove(sessionId: number): Promise<void> {
    await db.transaction('rw', db.sessions, db.sets, async () => {
      await db.sets.where('sessionId').equals(sessionId).delete();
      await db.sessions.delete(sessionId);
    });
  }

  async resume(sessionId: number): Promise<void> {
    await db.sessions.update(sessionId, { endedAt: undefined });
  }

  /** Registra (o corregge) una serie. */
  async logSet(
    session: WorkoutSession,
    exercise: string,
    set: number,
    kg: number,
    reps: number,
    note?: string,
  ): Promise<void> {
    const existing = await db.sets
      .where('sessionId')
      .equals(session.id!)
      .filter((s) => s.exercise === exercise && s.set === set)
      .first();
    const row: SetLog = {
      sessionId: session.id!,
      date: session.date,
      exercise,
      set,
      kg,
      reps,
      at: existing?.at ?? new Date().toISOString(),
    };
    const text = note?.trim();
    if (text) row.note = text;
    if (existing?.id) await db.sets.put({ ...row, id: existing.id });
    else await db.sets.add(row);
  }

  async removeSet(session: WorkoutSession, exercise: string, set: number): Promise<void> {
    await db.sets
      .where('sessionId')
      .equals(session.id!)
      .filter((s) => s.exercise === exercise && s.set === set)
      .delete();
  }
}
