import { GUITAR_STRINGS } from './theory';

export interface FretboardDot {
  stringIndex: number;
  fret: number;
  midi: number;
}

interface Candidate {
  stringIndex: number;
  fret: number;
}

const MAX_FRET = 12;

function candidatesForMidi(midi: number): Candidate[] {
  const found: Candidate[] = [];
  for (let stringIndex = 0; stringIndex < GUITAR_STRINGS.length; stringIndex += 1) {
    const fret = midi - GUITAR_STRINGS[stringIndex].openMidi;
    if (fret >= 0 && fret <= MAX_FRET) found.push({ stringIndex, fret });
  }
  return found;
}

// Pick one spot on the fretboard for each note. The notes keep their exact
// pitch differences, shifted by whole octaves so the shape fits the guitar.
// The shape prefers low frets, a small fret span and no two notes on one string.
export function fretboardShapeForNotes(midis: number[]): FretboardDot[] {
  if (midis.length === 0) return [];
  const base = midis.map((midi) => Math.round(midi));
  let best: { dots: FretboardDot[]; score: number } | null = null;

  for (let octaveShift = -3; octaveShift <= 5; octaveShift += 1) {
    const shifted = base.map((midi) => midi - octaveShift * 12);
    const candidateLists = shifted.map(candidatesForMidi);
    if (candidateLists.some((list) => list.length === 0)) continue;

    const current: FretboardDot[] = [];
    const visited = new Set<number>();
    const search = (index: number) => {
      if (index === shifted.length) {
        const usedStrings = current.map((dot) => dot.stringIndex);
        if (new Set(usedStrings).size !== usedStrings.length) return;
        const frets = current.map((dot) => dot.fret).filter((fret) => fret > 0);
        const span = frets.length > 1 ? Math.max(...frets) - Math.min(...frets) : 0;
        const maxFret = frets.length > 0 ? Math.max(...frets) : 0;
        const sumFrets = current.reduce((sum, dot) => sum + dot.fret, 0);
        // Penalise a wide stretch and high positions. Keep shapes near the nut.
        const score =
          Math.max(0, span - 3) * 500 +
          maxFret * 12 +
          sumFrets * 2 +
          Math.abs(octaveShift) * 8;
        if (!best || score < best.score) {
          best = { dots: current.map((dot) => ({ ...dot })), score };
        }
        return;
      }
      for (const candidate of candidateLists[index]) {
        const midi = GUITAR_STRINGS[candidate.stringIndex].openMidi + candidate.fret;
        const key = candidate.stringIndex * 100 + candidate.fret;
        if (visited.has(key)) continue;
        visited.add(key);
        current.push({
          stringIndex: candidate.stringIndex,
          fret: candidate.fret,
          midi,
        });
        search(index + 1);
        current.pop();
        visited.delete(key);
      }
    };
    search(0);
  }

  if (best) {
    // Order the dots from low pitch to high pitch so the drawing reads clearly.
    return (best as { dots: FretboardDot[]; score: number }).dots.sort((a, b) => a.midi - b.midi);
  }

  // Fallback: one note per string by pitch class. This should almost never run.
  const fallback: FretboardDot[] = [];
  const used = new Set<number>();
  for (const midi of base) {
    const pc = ((midi % 12) + 12) % 12;
    for (let stringIndex = GUITAR_STRINGS.length - 1; stringIndex >= 0; stringIndex -= 1) {
      if (used.has(stringIndex)) continue;
      const openPc = ((GUITAR_STRINGS[stringIndex].openMidi % 12) + 12) % 12;
      const fret = ((pc - openPc) % 12 + 12) % 12;
      used.add(stringIndex);
      fallback.push({
        stringIndex,
        fret,
        midi: GUITAR_STRINGS[stringIndex].openMidi + fret,
      });
      break;
    }
  }
  return fallback.sort((a, b) => a.midi - b.midi);
}
