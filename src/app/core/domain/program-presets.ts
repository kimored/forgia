import type { ProgramExercise, RestRange, WorkoutProgram } from '../models/workout';

/** Schede pronte: si caricano nell'editor, si vedono e si salvano al posto di quella attuale. */
export interface ProgramPreset {
  id: string;
  title: string;
  hint: string;
  program: WorkoutProgram;
}

const HEAVY: RestRange = [150, 180];
const MID: RestRange = [120, 150];
const ACC: RestRange = [60, 90];

const ex = (exercise: string, sets: number, reps: string, rest: RestRange, alternatives?: string[], note?: string): ProgramExercise => ({
  exercise,
  sets,
  reps,
  rest,
  ...(alternatives?.length ? { alternatives } : {}),
  ...(note ? { note } : {}),
});

/**
 * Full body per la massa, 3 giorni: ogni muscolo 2–3 volte a settimana, ~20 serie a seduta
 * (60–70 minuti), multiarticolari pesanti in apertura, complementari dopo.
 * Attrezzi: multipower al posto dello squat libero, niente hack squat, trazioni a corpo libero.
 */
const FULL_BODY_MASSA: WorkoutProgram = {
  title: 'Full body massa · 3 giorni',
  notes: [
    'Multiarticolari (primi 3–4 esercizi): carico pieno, chiudi a 1–2 ripetizioni dal cedimento.',
    'Complementari: fino a 0–1 ripetizioni dal cedimento, tecnica pulita.',
    'Progressione: quando tutte le serie arrivano al massimo delle ripetizioni, aumenta il carico (+2,5 kg bilanciere/multipower, +1–2 kg manubri, +5 kg leg press).',
    'Ogni 6 settimane una settimana di scarico: metà serie, stessi carichi.',
    'Addominali: le 2 serie di crunch del riscaldamento bastano; aggiungine se vuoi a fine seduta.',
  ],
  phases: [
    {
      id: 'massa-fb',
      name: 'Full body massa',
      fromWeek: 1,
      duration: '60–70 min',
      deloadEvery: 6,
      rotation: ['A', 'B', 'C'],
      templates: [
        {
          id: 'A',
          name: 'Full body A · spinta pesante',
          exercises: [
            ex('leg-press', 4, '8-10', MID, ['squat-multipower'], 'Gambe pesanti senza caricare la schiena: piedi a metà pedana.'),
            ex('panca-piana', 4, '6-8', HEAVY, ['panca-manubri', 'chest-press']),
            ex('rematore', 4, '8-10', MID, ['pulley-basso']),
            ex('military-manubri', 3, '8-10', MID, ['shoulder-press']),
            ex('leg-curl', 3, '10-12', ACC),
            ex('curl-manubri', 3, '10-12', ACC, ['curl-martello']),
          ],
        },
        {
          id: 'B',
          name: 'Full body B · tirata e femorali',
          exercises: [
            ex('stacco-rumeno', 4, '8-10', HEAVY, [], 'Schiena neutra, scendi finché senti tirare i femorali.'),
            ex('trazioni', 4, '6-10', HEAVY, ['lat-machine', 'trazioni-assistite'], 'Quando fai 4×10 pulite, aggiungi zavorra.'),
            ex('panca-inclinata-manubri', 4, '8-10', MID, ['panca-manubri']),
            ex('alzate-laterali', 3, '12-15', ACC),
            ex('face-pull', 3, '12-15', ACC, [], 'Deltoidi posteriori: equilibrano tutta la spinta.'),
            ex('pushdown', 3, '10-12', ACC, ['french-press']),
          ],
        },
        {
          id: 'C',
          name: 'Full body C · squat',
          exercises: [
            ex('squat-multipower', 4, '6-8', HEAVY, ['leg-press', 'squat'], 'Piedi un po’ avanti, cosce almeno parallele.'),
            ex('panca-manubri', 3, '8-10', MID, ['dip', 'chest-press']),
            ex('lat-machine', 3, '10-12', MID, ['pulley-basso']),
            ex('leg-curl', 3, '10-12', ACC),
            ex('polpacci', 3, '12-15', ACC),
            ex('curl-martello', 3, '10-12', ACC, ['curl-manubri']),
          ],
        },
      ],
    },
  ],
};

export const PROGRAM_PRESETS: ProgramPreset[] = [
  {
    id: 'full-body-massa',
    title: 'Full body massa · 3 giorni',
    hint: 'Ogni muscolo 2–3 volte a settimana, ~20 serie a seduta (60–70 min). Multipower, leg press, trazioni libere.',
    program: FULL_BODY_MASSA,
  },
];
