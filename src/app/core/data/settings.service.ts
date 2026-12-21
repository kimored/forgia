import { Injectable, inject, signal } from '@angular/core';
import { KvService } from './kv.service';

export interface AppSettings {
  /** Scala la dispensa quando un pasto viene segnato come fatto. */
  pantryAutoDeduct: boolean;
  /** Avviso quando un prodotto finisce entro N giorni. */
  alertDays: number;
  /** Nome della seconda parte della lista spesa (pasti preparati da altri, es. "Per la nonna"). */
  otherLabel: string;
  /** Fase di allenamento scelta a mano (vuoto = in base alla data di inizio). */
  workoutPhase?: string;
  /** Cambi di fase registrati: da quella data (lunedì) vale quella fase. */
  phaseStarts?: { phaseId: string; date: string }[];
  /** Esercizi che nella palestra dell'utente non si possono fare (manca l'attrezzo). */
  unavailableExercises?: string[];
  /** Calendario italiano: feste con pasti liberi (giorni rossi: pranzo e cena; vigilie: cena). */
  italianHolidays: boolean;
  /** Riscaldamento veloce mostrato in cima a ogni seduta (una voce per riga). */
  warmup?: string[];
  /** Suono e vibrazione a fine recupero. */
  restAlert: boolean;
  /** Notifiche locali (pasti, promemoria, fine recupero) mentre l'app è aperta. */
  notifications: boolean;
}

const KEY = 'settings';
/** Riscaldamento di default: veloce, per non partire a freddo. */
export const DEFAULT_WARMUP = [
  'Crunch: 2 serie al massimo',
  'Sospensione alla sbarra per sciogliere spalle e schiena (20–30 s)',
  'Trazioni: 1 serie al massimo',
];

const DEFAULTS: AppSettings = {
  italianHolidays: true, pantryAutoDeduct: true, alertDays: 3, otherLabel: 'Per chi cucina', restAlert: true, notifications: false };

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly kv = inject(KvService);
  private readonly state = signal<AppSettings>(DEFAULTS);
  readonly settings = this.state.asReadonly();

  async load(): Promise<void> {
    this.state.set({ ...DEFAULTS, ...(await this.kv.get<Partial<AppSettings>>(KEY)) });
  }

  async update(patch: Partial<AppSettings>): Promise<void> {
    const next = { ...this.state(), ...patch };
    this.state.set(next);
    await this.kv.set(KEY, next);
  }
}
