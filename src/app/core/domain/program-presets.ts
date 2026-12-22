import type { ProgramExercise, RestRange, WorkoutProgram } from '../models/workout';

/** Schede pronte: si caricano nell'editor, si vedono e si salvano al posto di quella attuale. */
export interface ProgramPreset {
  id: string;
  title: string;
  hint: string;
  program: WorkoutProgram;
}

/** Recuperi pensati per stare in ~60 minuti: pesanti 2–2,5 min, complementari 60–75 s. */
const HEAVY: RestRange = [120, 150];
const MID: RestRange = [90, 120];
const ACC: RestRange = [60, 75];

const ex = (
  exercise: string,
  sets: number,
  reps: string,
  rest: RestRange,
  alternatives?: string[],
  note?: string,
  superset?: string,
): ProgramExercise => ({
  exercise,
  sets,
  reps,
  rest,
  ...(alternatives?.length ? { alternatives } : {}),
  ...(note ? { note } : {}),
  ...(superset ? { superset } : {}),
});

/**
 * Full body per la massa, 3 giorni, pensata per ~60 minuti con riscaldamento: ogni muscolo
 * 3 volte a settimana, 3 serie sui multiarticolari (9–12 serie settimanali per muscolo),
 * complementari in superserie, serie di avvicinamento solo sul primo esercizio pesante.
 * Attrezzi: multipower al posto dello squat libero, niente hack squat, trazioni a corpo libero.
 */
const FULL_BODY_MASSA: WorkoutProgram = {
  title: 'Full body massa · 3 giorni',
  notes: [
    'Serie di avvicinamento (1–2, leggere) solo sul primo esercizio pesante di ogni movimento; sugli altri parti diretto.',
    'Multiarticolari: 3 serie con carico pieno, a 1–2 ripetizioni dal cedimento. Conta più una serie tirata bene di due di riempimento.',
    'Complementari in superserie: alterna i due esercizi, recupero dopo la coppia.',
    'Progressione: quando tutte le serie arrivano al massimo delle ripetizioni, aumenta il carico (+2,5 kg bilanciere/multipower, +1–2 kg manubri, +5 kg leg press).',
    'Ogni 6 settimane una settimana di scarico: metà serie, stessi carichi.',
    'Plank e dead bug (2–3 serie) a casa nei giorni di riposo: 5 minuti, per l\'addome che tiene il bacino.',
    'Quando c\'è tempo in più, puoi riportare a 4 serie il primo esercizio della seduta.',
  ],
  phases: [
    {
      id: 'massa-fb',
      name: 'Full body massa',
      fromWeek: 1,
      duration: '55–60 min',
      deloadEvery: 6,
      rotation: ['A', 'B', 'C'],
      templates: [
        {
          id: 'A',
          name: 'Full body A · spinta pesante',
          exercises: [
            ex('leg-press', 3, '8-10', MID, ['squat-multipower'], 'Prima 1–2 serie di avvicinamento leggere (non vanno registrate). Piedi a metà pedana.'),
            ex('panca-piana', 3, '6-8', HEAVY, ['panca-manubri', 'chest-press'], 'Prima 1–2 serie di avvicinamento leggere (non vanno registrate).'),
            ex('rematore', 3, '8-10', MID, ['pulley-basso']),
            ex('military-manubri', 3, '8-10', MID, ['shoulder-press']),
            ex('leg-extension', 3, '10-12', ACC, ['leg-curl'], 'In superserie con il curl.', 'a1'),
            ex('curl-manubri', 3, '10-12', ACC, ['curl-martello'], undefined, 'a1'),
          ],
        },
        {
          id: 'B',
          name: 'Full body B · tirata e femorali',
          exercises: [
            ex('stacco-rumeno', 3, '8-10', HEAVY, [], 'Prima 1–2 serie di avvicinamento leggere (non vanno registrate). Schiena neutra, scendi finché senti tirare i femorali.'),
            ex('trazioni', 3, '6-10', HEAVY, ['lat-machine', 'trazioni-assistite'], 'Quando fai 3×10 pulite, aggiungi zavorra.'),
            ex('panca-inclinata-manubri', 3, '8-10', MID, ['panca-manubri'], 'Prima 1 serie leggera. Panca a circa 30°.'),
            ex('alzate-laterali', 3, '12-15', ACC, [], 'In superserie con il face pull.', 'b1'),
            ex('face-pull', 3, '12-15', ACC, [], 'Deltoidi posteriori: equilibrano tutta la spinta.', 'b1'),
            ex('pushdown', 3, '10-12', ACC, ['french-press']),
          ],
        },
        {
          id: 'C',
          name: 'Full body C · squat',
          exercises: [
            ex('squat-multipower', 3, '6-8', HEAVY, ['leg-press', 'squat'], 'Prima 1–2 serie di avvicinamento leggere (non vanno registrate). Piedi un po’ avanti, cosce almeno parallele.'),
            ex('panca-manubri', 3, '8-10', MID, ['dip', 'chest-press'], 'Prima 1 serie leggera.'),
            ex('lat-machine', 3, '10-12', MID, ['pulley-basso']),
            ex('leg-curl', 3, '10-12', ACC, [], 'In superserie con i polpacci.', 'c1'),
            ex('polpacci', 3, '12-15', ACC, [], undefined, 'c1'),
            ex('curl-martello', 3, '10-12', ACC, ['curl-manubri'], 'In superserie con la French press.', 'c2'),
            ex('french-press', 3, '10-12', ACC, ['pushdown', 'dip'], undefined, 'c2'),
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
    hint: 'Ogni muscolo 3 volte a settimana, 3 serie sui multiarticolari e complementari in superserie: ~55–60 min con riscaldamento. Multipower, leg press, trazioni libere.',
    program: FULL_BODY_MASSA,
  },
];
