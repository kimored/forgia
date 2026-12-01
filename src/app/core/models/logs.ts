import type { MealSlot } from './plan';

/** Dati utente giornalieri (IndexedDB). Le date sono stringhe locali "YYYY-MM-DD". */

/** 'todo' = non ancora segnato (serve quando c'è solo una sostituzione). */
export type MealStatus = 'todo' | 'done' | 'skipped';

export interface MealLog {
  date: string;
  slot: MealSlot;
  status: MealStatus;
  /** MealOption scelta al posto di quella del piano. */
  optionId?: string;
  at: string;
}

export interface DayOptions {
  date: string;
  /** Opzioni del giorno previste dal piano (regole day-swap / day-extra), per id. */
  toggles?: Record<string, boolean>;
  /** Palestra spostata: true = ci si allena questo giorno, false = no (assente = come da profilo). */
  gym?: boolean;
  /** Giorni invertiti: per i pasti si usa il giorno del piano di quest'altra data. */
  planFrom?: string;
  /** Allenamento pianificato per questa data: scheda, seduta n° e esercizi sostituiti. */
  workout?: WorkoutPlanChoice;
}

export interface WorkoutPlanChoice {
  templateId?: string;
  slotIndex?: number;
  /** Indice dell'esercizio nella scheda → id dell'esercizio da fare al suo posto. */
  swaps?: Record<string, string>;
}

export interface HabitLog {
  date: string;
  /** Abitudini del piano spuntate (PlanHabit.id → fatto). */
  done?: Record<string, boolean>;
  waterMl?: number;
  /** id dei promemoria personali segnati come fatti. */
  reminders?: string[];
  /** Diario: gonfiore della giornata da 0 (niente) a 5 (molto). */
  bloating?: number;
  /** Diario: nota libera sulla giornata. */
  note?: string;
}
