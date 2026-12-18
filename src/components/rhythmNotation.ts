import {
  Beam,
  Dot,
  Formatter,
  Renderer,
  Stave,
  StaveNote,
  StaveTie,
  Tuplet,
  Voice,
} from 'vexflow/bravura';
import type { RhythmStep } from '../music/exercises';

export interface RhythmNotation {
  notes: StaveNote[];
  beams: Beam[];
  ties: StaveTie[];
  tuplets: Tuplet[];
}

export function buildRhythmNotation(steps: RhythmStep[]): RhythmNotation {
  const notes = steps.map((step) => {
    if (step.rest) {
      return new StaveNote({
        keys: ['b/4'],
        duration: step.duration,
        clef: 'treble',
        autoStem: false,
      });
    }
    const note = new StaveNote({
      keys: [step.vexKey ?? 'b/4'],
      duration: step.duration,
      clef: 'treble',
      autoStem: true,
    });
    // VexFlow 5 sets the extra length from the 'd' suffix, but draws the dot only as a mark.
    if (step.duration.endsWith('d')) note.addModifier(new Dot(), 0);
    return note;
  });

  const tuplets: Tuplet[] = [];
  let index = 0;
  while (index < steps.length) {
    if (!steps[index].triplet) {
      index += 1;
      continue;
    }
    let end = index;
    while (end < steps.length && steps[end].triplet) end += 1;
    for (let start = index; start + 2 < end; start += 3) {
      tuplets.push(
        new Tuplet(notes.slice(start, start + 3), { numNotes: 3, notesOccupied: 2 }),
      );
    }
    index = end;
  }

  const ties: StaveTie[] = [];
  for (let i = 0; i < steps.length - 1; i += 1) {
    if (steps[i + 1].tied && !steps[i].rest && !steps[i + 1].rest) {
      ties.push(
        new StaveTie({
          firstNote: notes[i],
          lastNote: notes[i + 1],
          firstIndexes: [0],
          lastIndexes: [0],
        }),
      );
    }
  }

  const beatGroups = new Map<number, number[]>();
  steps.forEach((step, stepIndex) => {
    if (step.rest) return;
    const beamable =
      step.valueId === 'eighth' ||
      step.valueId === 'dotted-eighth' ||
      step.valueId === 'sixteenth' ||
      Boolean(step.triplet);
    if (!beamable) return;
    const beat = Math.floor(step.onset + 1e-6);
    const group = beatGroups.get(beat) ?? [];
    group.push(stepIndex);
    beatGroups.set(beat, group);
  });
  const beams: Beam[] = [];
  for (const group of beatGroups.values()) {
    if (group.length >= 2) beams.push(new Beam(group.map((noteIndex) => notes[noteIndex])));
  }

  return { notes, beams, ties, tuplets };
}

export function drawRhythmNotation(
  context: ReturnType<Renderer['getContext']>,
  stave: Stave,
  notation: RhythmNotation,
  beatsPerBar: number,
): void {
  const voice = new Voice({ numBeats: beatsPerBar, beatValue: 4 }).setMode(Voice.Mode.SOFT);
  voice.addTickables(notation.notes);
  const noteStart = stave.getNoteStartX();
  const noteEnd = stave.getNoteEndX();
  const usable = Math.max(40, noteEnd - noteStart - 14);
  new Formatter().joinVoices([voice]).format([voice], usable);
  voice.draw(context, stave);
  notation.beams.forEach((beam) => beam.setContext(context).draw());
  notation.tuplets.forEach((tuplet) => tuplet.setContext(context).draw());
  notation.ties.forEach((tie) => tie.setContext(context).draw());
}
