import { useEffect, useRef, useState } from 'react';
import { Accidental, Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow/bravura';
import type { Question, RhythmStep } from '../music/exercises';
import { buildRhythmNotation, drawRhythmNotation } from './rhythmNotation';
import {
  accidentalToVex,
  shouldShowAccidental,
  type ClefId,
  type KeyDef,
  type Note,
} from '../music/theory';

const STAFF_HEIGHT = 236;
const RHYTHM_CLEF_WIDTH_FIRST = 54;
const RHYTHM_CLEF_WIDTH_NEXT = 34;

interface RhythmBarLayout {
  steps: RhythmStep[];
  minWidth: number;
}

function rhythmBarMinWidth(steps: RhythmStep[]): number {
  const density = steps.reduce(
    (sum, step) => sum + (step.beats <= 0.25 ? 30 : step.beats <= 0.5 ? 26 : 22),
    0,
  );
  return Math.max(128, 54 + density);
}

// Split the bars into lines that fit the width, preferring fewer lines and no single-bar last line.
function planRhythmSystems(bars: RhythmBarLayout[], contentWidth: number): number[][] {
  const count = bars.length;
  if (count === 0) return [];

  let best: { groups: number[][]; score: number } | null = null;
  const partitions = 1 << Math.max(0, count - 1);
  for (let mask = 0; mask < partitions; mask += 1) {
    const groups: number[][] = [];
    let group: number[] = [];
    for (let index = 0; index < count; index += 1) {
      group.push(index);
      if (index === count - 1 || (mask & (1 << index)) !== 0) {
        groups.push(group);
        group = [];
      }
    }
    let fits = true;
    let slackScore = 0;
    for (const item of groups) {
      const clefWidth = item.includes(0) ? RHYTHM_CLEF_WIDTH_FIRST : RHYTHM_CLEF_WIDTH_NEXT;
      const required =
        item.reduce((sum, barIndex) => sum + bars[barIndex].minWidth, 0) + clefWidth;
      // One dense bar still gets its own line, scaled down to the available width.
      if (item.length > 1 && required > contentWidth) {
        fits = false;
        break;
      }
      const slack = Math.max(0, contentWidth - required) / contentWidth;
      slackScore += slack * slack;
    }
    if (!fits) continue;
    const widowPenalty =
      groups.length > 1 && groups[groups.length - 1].length === 1 ? 0.15 : 0;
    const score = groups.length * 10 + slackScore + widowPenalty;
    if (!best || score < best.score) best = { groups, score };
  }
  return best?.groups ?? [bars.map((_, index) => index)];
}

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
    const contentWidth = Math.max(240, width - 28);
    const x = (width - contentWidth) / 2;
    const y = compact ? 68 : 82;
    const systemGap = compact ? 96 : 108;

    const rhythmBars: RhythmBarLayout[] | null =
      question.category === 'rhythm'
        ? Array.from({ length: question.measures ?? 1 }, (_, bar) => {
            const barStart = bar * question.beatsPerBar;
            const barEnd = barStart + question.beatsPerBar;
            const steps = question.steps.filter(
              (step) => step.onset >= barStart && step.onset < barEnd,
            );
            return { steps, minWidth: rhythmBarMinWidth(steps) };
          })
        : null;
    const rhythmSystems = rhythmBars ? planRhythmSystems(rhythmBars, contentWidth) : [];
    const baseHeight = compact ? 200 : STAFF_HEIGHT;
    const height = baseHeight + Math.max(0, rhythmSystems.length - 1) * systemGap;
    renderer.resize(width, height);
    // VexFlow writes a fixed pixel width on the host; remove it so the host can shrink on resize.
    host.style.width = '';
    host.style.height = '';
    const context = renderer.getContext();

    if (question.category === 'key-signatures') {
      const stave = new Stave(x, y, contentWidth);
      stave.addClef('treble').addKeySignature(question.key.vex);
      stave.setContext(context).draw();
      return;
    }

    if (question.category === 'rhythm') {
      if (!rhythmBars) return;
      const beatsPerBar = question.beatsPerBar;
      let systemY = y;
      rhythmSystems.forEach((group, systemIndex) => {
        const groupBars = group.map((index) => rhythmBars[index]);
        const clefWidth =
          systemIndex === 0 ? RHYTHM_CLEF_WIDTH_FIRST : RHYTHM_CLEF_WIDTH_NEXT;
        const baseWeights = groupBars.map(
          (bar, index) => bar.minWidth + (index === 0 ? clefWidth : 0),
        );
        const baseTotal = baseWeights.reduce((sum, weight) => sum + weight, 0);
        const slack = Math.max(0, contentWidth - baseTotal);
        const widths = baseWeights.map((weight) => weight + (slack * weight) / baseTotal);

        let cursorX = x;
        groupBars.forEach((bar, barPosition) => {
          const isLastInSystem = barPosition === groupBars.length - 1;
          const barWidth = isLastInSystem
            ? x + contentWidth - cursorX
            : widths[barPosition];
          const barStave = new Stave(cursorX, systemY, barWidth);
          if (barPosition === 0) barStave.addClef('treble');
          if (systemIndex === 0 && barPosition === 0) {
            barStave.addTimeSignature(`${beatsPerBar}/4`);
          }
          barStave.setContext(context).draw();

          if (bar.steps.length > 0) {
            drawRhythmNotation(
              context,
              barStave,
              buildRhythmNotation(bar.steps),
              beatsPerBar,
            );
          }
          cursorX += barWidth;
        });
        systemY += systemGap;
      });
      return;
    }

    if (question.category === 'guitar-voicings') return;

    const stave = new Stave(x, y, contentWidth);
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
