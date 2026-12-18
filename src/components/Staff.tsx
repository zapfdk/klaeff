import { useEffect, useRef, useState } from 'react';
import { Accidental, Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow/bravura';
import {
  CLEFS,
  accidentalToVex,
  shouldShowAccidental,
  type Note,
  type Question,
} from '../music/theory';

const STAFF_HEIGHT = 236;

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
    renderer.resize(width, STAFF_HEIGHT);
    const context = renderer.getContext();

    const staveWidth = Math.max(240, width - 28);
    const x = (width - staveWidth) / 2;
    const y = 82;

    const stave = new Stave(x, y, staveWidth);
    stave.addClef(question.clef).addKeySignature(question.key.vex);
    stave.setContext(context).draw();

    const addAccidental = (staveNote: StaveNote, note: Note, index: number) => {
      if (shouldShowAccidental(note, question.key)) {
        staveNote.addModifier(new Accidental(accidentalToVex(note.accidental)), index);
      }
    };

    const notes =
      question.direction === 'together'
        ? (() => {
            const chordNotes =
              question.upper.midi === question.lower.midi
                ? [question.lower]
                : [question.lower, question.upper];
            const chord = new StaveNote({
              keys: chordNotes.map((note) => note.vexKey),
              duration: 'q',
              clef: question.clef,
              autoStem: true,
            });
            chordNotes.forEach((note, index) => addAccidental(chord, note, index));
            return [chord];
          })()
        : question.notes.map((note) => {
            const staveNote = new StaveNote({
              keys: [note.vexKey],
              duration: 'q',
              clef: question.clef,
              autoStem: true,
            });
            addAccidental(staveNote, note, 0);
            return staveNote;
          });

    const voice = new Voice({ numBeats: 2, beatValue: 4 }).setMode(Voice.Mode.SOFT);
    voice.addTickables(notes);

    const noteStart = stave.getNoteStartX();
    const noteEnd = stave.getNoteEndX();
    const usable = Math.max(84, noteEnd - noteStart - 26);
    const formatWidth = Math.min(210, usable);
    const leftPad = Math.max(0, (usable - formatWidth) / 2);
    stave.setNoteStartX(noteStart + leftPad);

    new Formatter().joinVoices([voice]).format([voice], formatWidth);
    voice.draw(context, stave);
  }, [question, width]);

  const clef = CLEFS[question.clef];

  return (
    <div
      ref={hostRef}
      className="staff-host"
      role="img"
      aria-label={
        question.direction === 'together'
          ? `Music staff with two notes sounded together in ${clef.name.toLowerCase()} clef, key of ${question.key.name}.`
          : `Music staff with two notes in ${clef.name.toLowerCase()} clef, key of ${question.key.name}.`
      }
    />
  );
}
