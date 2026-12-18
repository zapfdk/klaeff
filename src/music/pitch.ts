// Basic monophonic pitch detection for microphone input.
// Uses normalized autocorrelation to find the main period of the sound.

export function detectPitch(buffer: Float32Array, sampleRate: number): number | null {
  const size = buffer.length;
  if (size < 512) return null;

  // Skip quiet sounds so background noise does not count as a note.
  let energy = 0;
  for (let i = 0; i < size; i += 1) energy += buffer[i] * buffer[i];
  const rms = Math.sqrt(energy / size);
  if (rms < 0.012) return null;

  const minFreq = 60;
  const maxFreq = 1500;
  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxLag = Math.min(size - 2, Math.floor(sampleRate / minFreq));
  if (maxLag <= minLag) return null;

  const correlations = new Float32Array(maxLag + 1);
  let bestLag = -1;
  let bestCorrelation = 0;
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let correlation = 0;
    let energyA = 0;
    let energyB = 0;
    const limit = size - lag;
    for (let i = 0; i < limit; i += 1) {
      const a = buffer[i];
      const b = buffer[i + lag];
      correlation += a * b;
      energyA += a * a;
      energyB += b * b;
    }
    if (energyA <= 0 || energyB <= 0) continue;
    const normalized = correlation / Math.sqrt(energyA * energyB);
    correlations[lag] = normalized;
    if (normalized > bestCorrelation) {
      bestCorrelation = normalized;
      bestLag = lag;
    }
  }

  if (bestLag < 0 || bestCorrelation < 0.82) return null;

  // Prefer the first strong local peak so a harmonic does not report a lower octave.
  let chosenLag = bestLag;
  const threshold = Math.max(0.82, bestCorrelation * 0.9);
  for (let lag = minLag + 1; lag < bestLag; lag += 1) {
    const previous = correlations[lag - 1];
    const current = correlations[lag];
    const next = correlations[lag + 1];
    if (current >= threshold && current >= previous && current > next) {
      chosenLag = lag;
      break;
    }
  }

  // Smooth the peak between samples so the pitch is closer to the true note.
  let refinedLag = chosenLag;
  if (chosenLag > minLag && chosenLag < maxLag) {
    const before = correlations[chosenLag - 1];
    const at = correlations[chosenLag];
    const after = correlations[chosenLag + 1];
    const denominator = before - 2 * at + after;
    if (Math.abs(denominator) > 1e-9) {
      const offset = (0.5 * (before - after)) / denominator;
      if (Math.abs(offset) <= 1) refinedLag = chosenLag + offset;
    }
  }

  return sampleRate / refinedLag;
}

// MIDI note number for a frequency, or null when it is far from a note.
export function frequencyToMidi(frequency: number): number | null {
  if (!Number.isFinite(frequency) || frequency <= 0) return null;
  const midiFloat = 69 + 12 * Math.log2(frequency / 440);
  if (midiFloat < 24 || midiFloat > 108) return null;
  const midi = Math.round(midiFloat);
  const cents = Math.abs((midiFloat - midi) * 100);
  // Allow slightly out-of-tune playing and singing.
  return cents <= 45 ? midi : null;
}
