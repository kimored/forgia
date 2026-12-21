import { describe, expect, it } from 'vitest';
import { PROGRAM_PRESETS } from './program-presets';
import { EXERCISES, plannedSession } from './workout';

describe('schede pronte', () => {
  const ids = new Set(EXERCISES.map((e) => e.id));
  it.each(PROGRAM_PRESETS.map((p) => [p.id, p]))('%s: esercizi e alternative esistono', (_, p) => {
    for (const ph of p.program.phases)
      for (const t of ph.templates)
        for (const e of t.exercises) {
          expect(ids.has(e.exercise), e.exercise).toBe(true);
          for (const a of e.alternatives ?? []) expect(ids.has(a), a).toBe(true);
        }
  });
  it('full body massa: rotazione A/B/C sui 3 giorni, niente hack squat', () => {
    const program = PROGRAM_PRESETS[0].program;
    const input = { startDate: '2026-12-21', gymDays: [0, 2, 4] as (0 | 2 | 4)[] };
    expect(['2026-12-28', '2026-12-30', '2027-01-01'].map((d) => plannedSession(d, input, program)!.template.id)).toEqual(['A', 'B', 'C']);
    expect(JSON.stringify(program)).not.toContain('hack-squat');
  });
});
