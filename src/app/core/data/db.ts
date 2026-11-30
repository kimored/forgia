import Dexie, { type Table } from 'dexie';
import type { DayOptions, HabitLog, MealLog } from '../models/logs';
import type { PantryItem, PriceEntry, ProductSettings, ShoppingList } from '../models/pantry';
import type { SetLog, WorkoutSession } from '../models/workout';

/** Record chiave/valore per impostazioni, profilo e metadati dell'app. */
export interface KeyValue<T = unknown> {
  key: string;
  value: T;
}

export interface WeightEntry {
  date: string;
  kg: number;
  fatPct?: number;
  muscleKg?: number;
  bmrKcal?: number;
  /** Altri valori letti dallo screenshot della bilancia (BMI, idratazione…). */
  extra?: Record<string, number>;
}

export interface MeasurementEntry {
  date: string;
  waistCm?: number;
  armCm?: number;
  /** Braccio contratto. */
  armFlexCm?: number;
  chestCm?: number;
  thighCm?: number;
}

/** Foto di confronto (ridotte e compresse, come data URL: entrano nel backup JSON). */
export interface PhotoEntry {
  id?: number;
  date: string;
  pose: 'fronte' | 'profilo' | 'schiena';
  dataUrl: string;
}

/**
 * Database locale (IndexedDB). Contiene SOLO dati utente: restano sul dispositivo
 * e finiscono nell'export JSON di backup.
 */
export class ForgiaDb extends Dexie {
  kv!: Table<KeyValue, string>;
  mealLogs!: Table<MealLog, [string, string]>;
  dayOptions!: Table<DayOptions, string>;
  habits!: Table<HabitLog, string>;
  weights!: Table<WeightEntry, string>;
  measurements!: Table<MeasurementEntry, string>;
  pantry!: Table<PantryItem, string>;
  prices!: Table<PriceEntry, number>;
  shoppingLists!: Table<ShoppingList, number>;
  productSettings!: Table<ProductSettings, string>;
  sessions!: Table<WorkoutSession, number>;
  sets!: Table<SetLog, number>;
  photos!: Table<PhotoEntry, number>;

  constructor(name = 'forgia') {
    super(name);
    this.version(1).stores({
      kv: 'key',
    });
    this.version(2).stores({
      mealLogs: '[date+slot], date',
      dayOptions: 'date',
      habits: 'date',
      weights: 'date',
      measurements: 'date',
    });
    this.version(3).stores({
      pantry: 'productId',
      prices: '++id, productId, date',
      shoppingLists: '++id, createdAt',
    });
    this.version(4).stores({
      productSettings: 'productId',
    });
    this.version(5).stores({
      sessions: '++id, date',
      sets: '++id, sessionId, exercise, date',
    });
    this.version(6).stores({
      photos: '++id, date',
    });
  }
}

export const db = new ForgiaDb();
