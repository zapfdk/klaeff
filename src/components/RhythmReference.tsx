import { useEffect, useRef, useState } from 'react';
import { Renderer, Stave } from 'vexflow/bravura';
import {
  getAvailableRhythmPatterns,
  getRhythmGroovesForMeter,
  normalizeRhythmTokens,
  rhythmNameForBars,
  rhythmStepsFromTokens,
} from '../music/exercises';
import type { RhythmLevel } from '../music/theory';
import { buildRhythmNotation, drawRhythmNotation } from './rhythmNotation';

function patternCaption(bars: string[][], beatsPerBar: number): string {
  const name = rhythmNameForBars(bars, beatsPerBar);
  if (name) return name;
  return bars
    .flatMap((bar) => rhythmStepsFromTokens(bar))
    .map((step) => step.shortName)
    .join(', ');
}

function PatternStave({
  bars,
  beatsPerBar,
  ariaLabel,
}: {
  bars: string[][];
  beatsPerBar: number;
  ariaLabel: string;
}) {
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
    const height = 112;
    // Draw at a comfortable minimum width, then let the SVG scale down on narrow
    // screens. This keeps every note inside the card.
    const renderWidth = Math.max(width, 240);
    const renderer = new Renderer(host, Renderer.Backends.SVG);
    renderer.resize(renderWidth, height);
    host.style.width = '';
    host.style.height = '';
    const context = renderer.getContext();

    const totalWidth = renderWidth - 4;
    const firstExtra = bars.length > 1 ? 26 : 0;
    const baseWidth = (totalWidth - firstExtra) / bars.length;
    let cursorX = 2;
    bars.forEach((bar, index) => {
      const barWidth = baseWidth + (index === 0 ? firstExtra : 0);
      // VexFlow measures the stave from the top of its glyph box, so a small
      // negative y centres the five lines and their notes in the card.
      const stave = new Stave(cursorX, -8, barWidth);
      if (index === 0) stave.addClef('treble').addTimeSignature(`${beatsPerBar}/4`);
      stave.setContext(context).draw();
      drawRhythmNotation(
        context,
        stave,
        buildRhythmNotation(rhythmStepsFromTokens(bar)),
        beatsPerBar,
      );
      cursorX += barWidth;
    });
  }, [bars, beatsPerBar, width]);

  return (
    <div
      ref={hostRef}
      className="rhythm-pattern-staff"
      role="img"
      aria-label={ariaLabel}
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
  const grooves = getRhythmGroovesForMeter(beatsPerBar).map((groove) => ({
    ...groove,
    bars: groove.bars.map((bar) => normalizeRhythmTokens(bar, beatsPerBar)),
  }));
  const patterns = getAvailableRhythmPatterns(level, beatsPerBar, { triplets, rests, ties }).map(
    (pattern) => normalizeRhythmTokens(pattern, beatsPerBar),
  );
  const grooveSignatures = new Set(
    grooves.filter((groove) => groove.bars.length === 1).map((groove) => groove.bars[0].join(' ')),
  );
  const levelPatterns =
    level === 8 ? [] : patterns.filter((pattern) => !grooveSignatures.has(pattern.join(' ')));
  const hasAny = grooves.length > 0 || levelPatterns.length > 0;

  return (
    <section className="rhythm-reference" id={id} aria-label="Common rhythms">
      <div className="rhythm-reference-head">
        <h3>Common rhythms</h3>
        <span>
          Level {level} · {beatsPerBar}/4 time
        </span>
      </div>
      {!hasAny ? (
        <p className="rhythm-reference-empty">No common rhythms for this level and time signature.</p>
      ) : (
        <>
          {grooves.length > 0 && (
            <div className="rhythm-reference-group">
              <h4>Named grooves</h4>
              <div className="rhythm-reference-list">
                {grooves.map((groove) => (
                  <div className="rhythm-pattern-card" key={groove.id}>
                    <PatternStave
                      bars={groove.bars}
                      beatsPerBar={beatsPerBar}
                      ariaLabel={`${groove.name}: ${groove.description}`}
                    />
                    <p className="rhythm-pattern-caption">
                      <strong>{groove.name}</strong> · {groove.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {levelPatterns.length > 0 && (
            <div className="rhythm-reference-group">
              <h4>Level {level} patterns</h4>
              <div className="rhythm-reference-list">
                {levelPatterns.map((pattern) => (
                  <div className="rhythm-pattern-card" key={pattern.join('-')}>
                    <PatternStave
                      bars={[pattern]}
                      beatsPerBar={beatsPerBar}
                      ariaLabel={`Rhythm: ${patternCaption([pattern], beatsPerBar)}`}
                    />
                    <p className="rhythm-pattern-caption">
                      {patternCaption([pattern], beatsPerBar)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
