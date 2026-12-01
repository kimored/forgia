import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { WorkoutStore } from '../../core/data/workout.store';
import { addDays, mondayOf, parseIsoDate, today, type IsoDate } from '../../core/domain/dates';
import { historyOf } from '../../core/domain/workout';
import type { SetLog, WorkoutSession } from '../../core/models/workout';
import { WorkoutTabs } from './workout-tabs';
import { RouterLink } from '@angular/router';
import { DayStore } from '../../core/data/day.store';

interface ExRow {
  id: string;
  name: string;
  sets: { kg: number; reps: number; note?: string }[];
  /** Confronto con la seduta precedente dello stesso esercizio. */
  trend: 'up' | 'down' | 'same' | null;
  prevLabel: string | null;
}

interface DayView {
  date: IsoDate;
  label: string;
  isToday: boolean;
  future: boolean;
  gym: boolean;
  plannedName: string | null;
  session: WorkoutSession | null;
  duration: string | null;
  volume: number;
  setCount: number;
  exercises: ExRow[];
  /** Scelte salvate in anticipo per questa data. */
  custom: boolean;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const setLabel = (s: { kg: number; reps: number }) => (s.kg ? `${fmt(s.kg)}×${s.reps}` : `${s.reps}`);

/** Settimana di allenamento: sedute fatte con carichi, ripetizioni e note, e confronto con la volta prima. */
@Component({
  selector: 'app-workout-week-page',
  imports: [DatePipe, DecimalPipe, WorkoutTabs, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-workout-tabs />

    <header class="head">
      <button type="button" class="icon-btn" aria-label="Settimana precedente" (click)="go(-1)">‹</button>
      <div class="title">
        <h1>Settimana</h1>
        <span class="muted">{{ range().from | date: 'd MMM' }} – {{ range().to | date: 'd MMM y' }}</span>
      </div>
      <button type="button" class="icon-btn" aria-label="Settimana successiva" (click)="go(1)">›</button>
    </header>
    @if (monday() !== thisMonday) {
      <button type="button" class="btn this-week" (click)="monday.set(thisMonday)">Questa settimana</button>
    }

    @let t = totals();
    <section class="card totals">
      <div><span class="v num">{{ t.sessions }}/{{ t.planned }}</span><span class="l">sedute</span></div>
      <div><span class="v num">{{ t.sets }}</span><span class="l">serie</span></div>
      <div>
        <span class="v num">{{ t.volume / 1000 | number: '1.1-1' }} t</span>
        <span class="l">volume
          @if (t.volumeDiff !== null) {
            <span [class.up]="t.volumeDiff > 0" [class.down]="t.volumeDiff < 0">{{ t.volumeDiff > 0 ? '+' : '' }}{{ t.volumeDiff | number: '1.0-0' }}%</span>
          }
        </span>
      </div>
    </section>

    <ol class="days">
      @for (d of days(); track d.date) {
        <li class="card day" [class.today]="d.isToday" [class.rest]="!d.session && !d.gym">
          <div class="d-head">
            <strong>{{ d.label }}</strong>
            @if (d.session) {
              <span class="badge ok">✓ {{ d.session.endedAt ? 'Fatta' : 'In corso' }}</span>
            } @else if (d.gym) {
              <span class="badge" [class.warn]="!d.future && !d.isToday">{{ d.future || d.isToday ? 'In programma' : 'Saltata' }}</span>
            } @else {
              <span class="muted small">Riposo</span>
            }
          </div>

          @if (d.session) {
            <p class="meta muted small num">
              {{ d.plannedName }} · {{ d.session.startedAt | date: 'HH:mm' }}@if (d.duration) { · {{ d.duration }} }
              · {{ d.setCount }} serie · {{ d.volume | number: '1.0-0' }} kg di volume
            </p>
            <ul class="ex">
              @for (e of d.exercises; track e.id) {
                <li>
                  <div class="ex-head">
                    <span class="name">{{ e.name }}</span>
                    @if (e.trend === 'up') { <span class="trend up" title="Meglio della volta prima">▲</span> }
                    @if (e.trend === 'down') { <span class="trend down" title="Meno della volta prima">▼</span> }
                    @if (e.trend === 'same') { <span class="trend same" title="Come la volta prima">=</span> }
                  </div>
                  <div class="sets num">
                    @for (s of e.sets; track $index) {
                      <span class="set">{{ fmtSet(s) }}</span>
                    }
                  </div>
                  @for (s of e.sets; track $index) {
                    @if (s.note) { <p class="note small">✎ Serie {{ $index + 1 }}: {{ s.note }}</p> }
                  }
                  @if (e.prevLabel) { <p class="prev muted small num">prima: {{ e.prevLabel }}</p> }
                </li>
              }
            </ul>
          } @else if (d.gym && d.plannedName) {
            <p class="meta muted small">{{ d.plannedName }}@if (d.custom) { · personalizzata }</p>
          }
          @if (d.session || d.gym || d.future) {
            <a class="open" [routerLink]="['/allenamento']" [queryParams]="{ d: d.isToday ? null : d.date }">
              {{ d.session ? 'Apri la seduta' : d.future ? (d.gym ? 'Pianifica gli esercizi' : 'Programma un allenamento') : d.isToday ? 'Vai alla seduta' : 'Apri' }} ›
            </a>
          }
        </li>
      }
    </ol>
  `,
  styles: `
    :host { display: grid; gap: 12px; }
    .head { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 8px; }
    .title { text-align: center; display: grid; }
    h1 { margin: 0; font-size: 1.3rem; }
    .this-week { justify-self: center; }
    .totals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; text-align: center; }
    .totals .v { display: block; font-size: 1.3rem; font-weight: 800; }
    .totals .l { font-size: 0.75rem; color: var(--text-2); }
    .up { color: var(--ok); }
    .down { color: var(--warn); }
    .days { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
    .day { display: grid; gap: 8px; }
    .day.today { border-color: var(--primary); }
    .day.rest { opacity: 0.7; padding-block: 10px; }
    .d-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .badge.ok { color: var(--ok); }
    .small { font-size: 0.78rem; }
    .meta { margin: 0; }
    .ex { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
    .ex li { display: grid; gap: 4px; padding-top: 8px; border-top: 1px solid var(--border); }
    .ex-head { display: flex; justify-content: space-between; gap: 8px; }
    .name { font-weight: 700; }
    .trend { font-weight: 800; font-size: 0.85rem; }
    .trend.up { color: var(--ok); }
    .trend.down { color: var(--warn); }
    .trend.same { color: var(--text-2); }
    .sets { display: flex; flex-wrap: wrap; gap: 4px; }
    .set { padding: 3px 8px; border-radius: 8px; background: var(--surface-2); font-weight: 700; font-size: 0.85rem; }
    .note, .prev { margin: 0; }
    .note { color: var(--primary); }
    .open { justify-self: start; color: var(--primary); font-weight: 700; text-decoration: none; font-size: 0.88rem; min-height: 32px; display: inline-flex; align-items: center; }
  `,
})
export class WorkoutWeekPage {
  private readonly store = inject(WorkoutStore);
  private readonly dayStore = inject(DayStore);
  protected readonly thisMonday = mondayOf(today());
  protected readonly monday = signal<IsoDate>(this.thisMonday);
  protected readonly fmtSet = setLabel;

  protected readonly range = computed(() => ({
    from: parseIsoDate(this.monday()),
    to: parseIsoDate(addDays(this.monday(), 6)),
  }));

  protected go(weeks: number): void {
    this.monday.update((m) => addDays(m, weeks * 7));
  }

  private name(id: string): string {
    try {
      return this.store.library.lookup(id).name;
    } catch {
      return id;
    }
  }

  private templateName(s: WorkoutSession): string {
    const plan = this.store.plan(s.date, { force: true, templateId: s.templateId });
    return plan?.template.name ?? s.templateId;
  }

  private dayView(date: IsoDate): DayView {
    const t = today();
    const gym = this.store.gymOn()(date);
    const session = this.store.sessionOn(date) ?? null;
    const logs = session?.id !== undefined ? this.store.setsOf(session.id) : [];
    const exercises = session ? this.exercises(session, logs) : [];
    const choice = this.dayStore.workoutPlan(date);
    const plannedName = session
      ? this.templateName(session)
      : gym || choice.templateId
        ? (this.store.plan(date, { templateId: choice.templateId, slotIndex: choice.slotIndex })?.template.name ?? null)
        : null;
    let duration: string | null = null;
    if (session?.endedAt) {
      const min = Math.round((Date.parse(session.endedAt) - Date.parse(session.startedAt)) / 60000);
      // Sedute chiuse il giorno dopo (dimenticate aperte): la durata non ha senso.
      if (min > 0 && min < 240) duration = min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
    }
    return {
      date,
      label: cap(new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'short' }).format(parseIsoDate(date))),
      isToday: date === t,
      future: date > t,
      gym,
      plannedName,
      session,
      duration,
      volume: logs.reduce((a, l) => a + l.kg * l.reps, 0),
      setCount: logs.length,
      exercises,
      custom: Object.keys(this.dayStore.workoutPlan(date)).length > 0,
    };
  }

  /** Esercizi nell'ordine in cui sono stati fatti, con il confronto con la seduta precedente. */
  private exercises(session: WorkoutSession, logs: SetLog[]): ExRow[] {
    const order: string[] = [];
    for (const l of [...logs].sort((a, b) => a.at.localeCompare(b.at))) if (!order.includes(l.exercise)) order.push(l.exercise);
    const all = this.store.sets();
    return order.map((id) => {
      const sets = logs
        .filter((l) => l.exercise === id)
        .sort((a, b) => a.set - b.set)
        .map((l) => ({ kg: l.kg, reps: l.reps, note: l.note }));
      // Seduta precedente: la più recente prima di questa data.
      const prev = historyOf(all, id, session.id).find((h) => h.date < session.date);
      let trend: ExRow['trend'] = null;
      if (prev?.sets.length) {
        const best = (xs: { kg: number; reps: number }[]) => Math.max(...xs.map((x) => x.kg));
        const vol = (xs: { kg: number; reps: number }[]) => xs.reduce((a, x) => a + (x.kg || 1) * x.reps, 0);
        const dk = best(sets) - best(prev.sets);
        const dv = vol(sets) - vol(prev.sets);
        trend = dk > 0 || (dk === 0 && dv > 0) ? 'up' : dk < 0 || dv < 0 ? 'down' : 'same';
      }
      return {
        id,
        name: this.name(id),
        sets,
        trend,
        prevLabel: prev ? `${new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' }).format(parseIsoDate(prev.date))} · ${prev.sets.map(setLabel).join(' · ')}` : null,
      };
    });
  }

  protected readonly days = computed(() => {
    // Legge i segnali: si aggiorna con sedute, serie e spostamenti.
    this.store.sessions();
    this.store.sets();
    this.store.gymOn();
    return Array.from({ length: 7 }, (_, i) => this.dayView(addDays(this.monday(), i)));
  });

  protected readonly totals = computed(() => {
    const days = this.days();
    const volumeOf = (monday: IsoDate) =>
      Array.from({ length: 7 }, (_, i) => this.store.sessionOn(addDays(monday, i)))
        .filter((s): s is WorkoutSession => !!s?.id)
        .reduce((a, s) => a + this.store.setsOf(s.id!).reduce((b, l) => b + l.kg * l.reps, 0), 0);
    const volume = days.reduce((a, d) => a + d.volume, 0);
    const prev = volumeOf(addDays(this.monday(), -7));
    return {
      sessions: days.filter((d) => d.session && d.setCount).length,
      planned: days.filter((d) => d.gym || d.session).length,
      sets: days.reduce((a, d) => a + d.setCount, 0),
      volume,
      volumeDiff: prev && volume ? ((volume - prev) / prev) * 100 : null,
    };
  });
}
