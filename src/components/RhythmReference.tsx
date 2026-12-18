import { useEffect, useRef, useState } from 'react';
import { Renderer, Stave } from 'vexflow/bravura';
import {
  getAvailableRhythmPatterns,
  rhythmNameForPattern,
  rhythmStepsFromTokens,
} from '../music/exercises';
import type { RhythmLevel } from '../music/theory';
import { buildRhythmNotation, drawRhythmNotation } from './rhythmNotation';

function patternCaption(valueIds: string[], beatsPerBar: number): string {
  const name = rhythmNameForPattern(valueIds, beatsPerBar);
  if (name) return name;
  return rhythmStepsFromTokens(valueIds)
    .map((step) => step.shortName)
    .join(', ');
}

function PatternStave({ valueIds, beatsPerBar }: { valueIds: string[]; beatsPerBar: number }) {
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
    if (!host || width < 140) return;

    host.innerHTML = '';
    const height = 96;
    const renderer = new Renderer(host, Renderer.Backends.SVG);
    renderer.resize(width, height);
    host.style.width = '';
    host.style.height = '';
    const context = renderer.getContext();

    const stave = new Stave(2, 18, width - 4);
    stave.addClef('treble').addTimeSignature(`${beatsPerBar}/4`);
    stave.setContext(context).draw();
    drawRhythmNotation(
      context,
      stave,
      buildRhythmNotation(rhythmStepsFromTokens(valueIds)),
      beatsPerBar,
    );
  }, [valueIds, beatsPerBar, width]);

  return (
    <div
      ref={hostRef}
      className="rhythm-pattern-staff"
      role="img"
      aria-label={`Rhythm: ${patternCaption(valueIds, beatsPerBar)}`}
    />
  );
}

interface RhythmReferenceProps {
  id: string;
  level: RhythmLevel;
  beatsPerBar: number;
  triplets?: boolean;
  rests?: boolean;
  ties?: boolean;
}

export function RhythmReference({
  id,
  level,
  beatsPerBar,
  triplets = false,
  rests = false,
  ties = false,
}: RhythmReferenceProps) {
  const patterns = getAvailableRhythmPatterns(level, beatsPerBar, { triplets, rests, ties });

  return (
    <section className="rhythm-reference" id={id} aria-label="Common rhythms">
      <div className="rhythm-reference-head">
        <h3>Common rhythms</h3>
        <span>
          Level {level} · {beatsPerBar}/4 time
        </span>
      </div>
      {patterns.length === 0 ? (
        <p className="rhythm-reference-empty">No common rhythms for this level and time signature.</p>
      ) : (
        <div className="rhythm-reference-list">
          {patterns.map((pattern) => (
            <div className="rhythm-pattern-card" key={pattern.join('-')}>
              <PatternStave valueIds={pattern} beatsPerBar={beatsPerBar} />
              <p className="rhythm-pattern-caption">{patternCaption(pattern, beatsPerBar)}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
