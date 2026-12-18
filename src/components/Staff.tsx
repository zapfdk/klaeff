import { useEffect, useRef, useState } from 'react';
import { Accidental, Beam, Dot, Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow/bravura';
import type { Question } from '../music/exercises';
import {
  accidentalToVex,
  shouldShowAccidental,
  type ClefId,
  type KeyDef,
  type Note,
} from '../music/theory';

const STAFF_HEIGHT = 236;

function makeNoteTickable(note: Note, clef: ClefId, key: KeyDef): StaveNote {
  const staveNote = new StaveNote({
    keys: [note.vexKey],
    duration: 'q',
    clef,
    autoStem: true,
  });
  if (shouldShowAccidental(note, key)) {
    staveNote.addModifier(new Accidental(accidentalToVex(note.accidental)), 0);
  }
  return staveNote;
}

function makeChordTickable(notes: Note[], clef: ClefId, key: KeyDef): StaveNote {
  const sorted = [...notes]
    .sort((a, b) => a.midi - b.midi)
    .filter((note, index, list) => list.findIndex((item) => item.vexKey === note.vexKey) === index);
  const staveNote = new StaveNote({
    keys: sorted.map((note) => note.vexKey),
    duration: 'q',
    clef,
    autoStem: true,
  });
  sorted.forEach((note, index) => {
    if (shouldShowAccidental(note, key)) {
      staveNote.addModifier(new Accidental(accidentalToVex(note.accidental)), index);
    }
  });
  return staveNote;
}

export function Staff({ question }: { question: Question }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const updateWidth = () => setWidth(Math.floor(host.clientWidth));
    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || width < 220) return;

    host.innerHTML = '';

    const renderer = new Renderer(host, Renderer.Backends.SVG);
    // A shorter staff on narrow screens keeps the exercise visible on a phone.
    const compact = width < 520;
    const height = compact ? 200 : STAFF_HEIGHT;
    renderer.resize(width, height);
    const context = renderer.getContext();

    const staveWidth = Math.max(240, width - 28);
    const x = (width - staveWidth) / 2;
    const y = compact ? 68 : 82;

    const stave = new Stave(x, y, staveWidth);

    if (question.category === 'key-signatures') {
      stave.addClef('treble').addKeySignature(question.key.vex);
      stave.setContext(context).draw();
      return;
    }

    if (question.category === 'rhythm') {
      stave.addClef('treble').addTimeSignature(`${question.beatsPerBar}/4`);
      stave.setContext(context).draw();
      const tickables = question.steps.map((step) => {
        const note = new StaveNote({
          keys: ['b/4'],
          duration: step.duration,
          clef: 'treble',
          autoStem: true,
        });
        // VexFlow 5 sets the extra length from the 'd' suffix, but draws the dot only as a mark.
        if (step.duration.endsWith('d')) note.addModifier(new Dot(), 0);
        return note;
      });
      const beams = Beam.generateBeams(tickables);
      drawTickables(
        context,
        stave,
        tickables,
        // Spread notes over the measure, but cap the width so sparse bars keep a tight gap.
        tickables.length * 80 + 30,
        question.beatsPerBar,
        () => beams.forEach((beam) => beam.setContext(context).draw()),
      );
      return;
    }

    if (question.category === 'guitar-voicings') return;

    stave.addClef(question.clef).addKeySignature(question.key.vex);
    stave.setContext(context).draw();

    let tickables: StaveNote[];
    if (question.category === 'note-reading') {
      tickables = [makeNoteTickable(question.note, question.clef, question.key)];
    } else if (question.category === 'chords') {
      tickables = [makeChordTickable(question.notes, question.clef, question.key)];
    } else if (question.direction === 'together') {
      tickables = [makeChordTickable([question.lower, question.upper], question.clef, question.key)];
    } else {
      tickables = question.notes.map((note) => makeNoteTickable(note, question.clef, question.key));
    }

    drawTickables(context, stave, tickables);
  }, [question, width]);

  return (
    <div
      ref={hostRef}
      className="staff-host"
      role="img"
      aria-label={question.staffAria}
    />
  );
}

function drawTickables(
  context: ReturnType<Renderer['getContext']>,
  stave: Stave,
  tickables: StaveNote[],
  maxWidth = 210,
  voiceBeats = 2,
  afterDraw?: () => void,
): void {
  const voice = new Voice({ numBeats: voiceBeats, beatValue: 4 }).setMode(Voice.Mode.SOFT);
  voice.addTickables(tickables);

  const noteStart = stave.getNoteStartX();
  const noteEnd = stave.getNoteEndX();
  const usable = Math.max(84, noteEnd - noteStart - 26);
  const formatWidth = tickables.length === 1 ? 1 : Math.min(maxWidth, usable);
  const leftPad = Math.max(0, (usable - formatWidth) / 2);
  stave.setNoteStartX(noteStart + leftPad);

  new Formatter().joinVoices([voice]).format([voice], formatWidth);
  voice.draw(context, stave);
  afterDraw?.();
}
