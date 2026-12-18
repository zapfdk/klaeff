import { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Flame,
  RotateCcw,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ExerciseCard, preferredPlayMode, type AnswerStatus } from './components/ExerciseCard';
import { SettingsPanel } from './components/SettingsPanel';
import { Sidebar } from './components/Sidebar';
import { playQuestion, preloadPiano, type PlayMode } from './music/audio';
import {
  CATEGORIES,
  RHYTHM_LEVELS,
  RHYTHM_METERS,
  RHYTHM_TEMPOS,
  categoryInfo,
  generateQuestion,
  hasAudio,
  type Question,
} from './music/exercises';
import {
  CLEF_IDS,
  DEFAULT_SETTINGS,
  INTERVALS,
  KEYS,
  MIN_INTERVALS,
  PRESETS,
  normalizeIntervals,
  type CategoryId,
  type ClefId,
  type ClefSetting,
  type Direction,
  type IntervalId,
  type IntervalPresetId,
  type KeyMode,
  type RhythmLevel,
  type RhythmMeter,
  type Settings,
} from './music/theory';

const SETTINGS_KEY = 'clef-settings-v1';
const BEST_STREAK_KEY = 'clef-best-streak-v1';

interface LastResult {
  correct: boolean;
  chosen: string;
  answer: string;
}

function choiceLabel(question: Question, choiceId: string): string {
  const choice = question.options.find((option) => option.id === choiceId);
  if (!choice) return choiceId;
  return choice.short ? `${choice.short} · ${choice.label}` : choice.label;
}

function rhythmAnswerLabel(question: Question): string {
  return question.category === 'rhythm'
    ? question.steps.map((step) => step.shortName).join(', ')
    : '';
}

function freshDefaultSettings(): Settings {
  return { ...DEFAULT_SETTINGS, intervals: [...DEFAULT_SETTINGS.intervals] };
}

function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return freshDefaultSettings();

    const parsed = JSON.parse(raw) as Partial<Settings>;
    const category: CategoryId =
      typeof parsed.category === 'string' && CATEGORIES.some((item) => item.id === parsed.category)
        ? (parsed.category as CategoryId)
        : DEFAULT_SETTINGS.category;
    const keyMode: KeyMode = parsed.keyMode === 'random' ? 'random' : 'fixed';
    const fixedKey =
      typeof parsed.fixedKey === 'string' && KEYS.some((key) => key.id === parsed.fixedKey)
        ? parsed.fixedKey
        : DEFAULT_SETTINGS.fixedKey;
    const clef: ClefSetting =
      parsed.clef === 'mixed' || CLEF_IDS.includes(parsed.clef as ClefId)
        ? (parsed.clef as ClefSetting)
        : DEFAULT_SETTINGS.clef;
    const intervals = Array.isArray(parsed.intervals)
      ? normalizeIntervals(
          parsed.intervals.filter(
            (id): id is IntervalId => typeof id === 'string' && id in INTERVALS,
          ),
        )
      : [...DEFAULT_SETTINGS.intervals];
    const safeIntervals = intervals.length >= MIN_INTERVALS ? intervals : [...DEFAULT_SETTINGS.intervals];
    const direction: Direction =
      parsed.direction === 'up' ||
      parsed.direction === 'down' ||
      parsed.direction === 'mixed' ||
      parsed.direction === 'together'
        ? parsed.direction
        : DEFAULT_SETTINGS.direction;
    const rhythmLevel: RhythmLevel = RHYTHM_LEVELS.some((level) => level.id === parsed.rhythmLevel)
      ? (parsed.rhythmLevel as RhythmLevel)
      : DEFAULT_SETTINGS.rhythmLevel;
    const rhythmBpm = RHYTHM_TEMPOS.some((item) => item.bpm === parsed.rhythmBpm)
      ? (parsed.rhythmBpm as number)
      : DEFAULT_SETTINGS.rhythmBpm;
    const rhythmMeter: RhythmMeter = RHYTHM_METERS.some((item) => item.id === parsed.rhythmMeter)
      ? (parsed.rhythmMeter as RhythmMeter)
      : DEFAULT_SETTINGS.rhythmMeter;
    const rhythmClick =
      typeof parsed.rhythmClick === 'boolean' ? parsed.rhythmClick : DEFAULT_SETTINGS.rhythmClick;
    const rhythmSwing =
      typeof parsed.rhythmSwing === 'boolean' ? parsed.rhythmSwing : DEFAULT_SETTINGS.rhythmSwing;

    return {
      category,
      keyMode,
      fixedKey,
      clef,
      intervals: safeIntervals,
      direction,
      staffOnly: typeof parsed.staffOnly === 'boolean' ? parsed.staffOnly : DEFAULT_SETTINGS.staffOnly,
      autoPlay: typeof parsed.autoPlay === 'boolean' ? parsed.autoPlay : DEFAULT_SETTINGS.autoPlay,
      rhythmLevel,
      rhythmBpm,
      rhythmMeter,
      rhythmClick,
      rhythmSwing,
    };
  } catch {
    return freshDefaultSettings();
  }
}

function loadBestStreak(): number {
  try {
    const raw = window.localStorage.getItem(BEST_STREAK_KEY);
    const value = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [question, setQuestion] = useState<Question>(() => generateQuestion(loadSettings()));
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<AnswerStatus>('idle');
  const [typedPrefix, setTypedPrefix] = useState<'b' | '#' | null>(null);
  const [stats, setStats] = useState({ answered: 0, correct: 0, streak: 0 });
  const [bestStreak, setBestStreak] = useState<number>(() => loadBestStreak());
  const [soundOn, setSoundOn] = useState(true);
  const [poolNotice, setPoolNotice] = useState<{ id: number; message: string } | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const [lastResult, setLastResult] = useState<LastResult | null>(null);

  const answerLock = useRef(false);
  const lastAutoPlayedQuestion = useRef<number | null>(null);
  const prefixTimer = useRef<number | null>(null);

  const meta = categoryInfo(settings.category);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Storage can be unavailable in private browsing. The app still works.
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BEST_STREAK_KEY, String(bestStreak));
    } catch {
      // Ignore storage failures.
    }
  }, [bestStreak]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!poolNotice) return;
    const timer = window.setTimeout(() => setPoolNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [poolNotice]);

  useEffect(() => {
    const warmPiano = () => preloadPiano();
    window.addEventListener('pointerdown', warmPiano, { once: true });
    window.addEventListener('keydown', warmPiano, { once: true });
    return () => {
      window.removeEventListener('pointerdown', warmPiano);
      window.removeEventListener('keydown', warmPiano);
    };
  }, []);

  useEffect(() => {
    if (!settings.autoPlay) {
      lastAutoPlayedQuestion.current = null;
      return;
    }
    // The rhythm trainer plays only when the learner asks for it.
    if (!soundOn || !hasAudio(question) || question.category === 'rhythm') return;
    if (lastAutoPlayedQuestion.current === question.id) return;

    const timer = window.setTimeout(() => {
      lastAutoPlayedQuestion.current = question.id;
      playQuestion(question, preferredPlayMode(question), settings.rhythmBpm);
    }, 320);

    return () => window.clearTimeout(timer);
  }, [question, settings.autoPlay, soundOn, settings.rhythmBpm]);

  // After a correct answer, move to the next question at once.
  useEffect(() => {
    if (status !== 'correct') return;
    startNewQuestion(settings);
  }, [status, question.id, settings]);

  function showToast(message: string) {
    setToast({ id: Date.now(), message });
  }

  function showPoolNotice(message: string) {
    setPoolNotice({ id: Date.now(), message });
  }

  function clearPrefixTimer() {
    if (prefixTimer.current !== null) {
      window.clearTimeout(prefixTimer.current);
      prefixTimer.current = null;
    }
  }

  function resetAnswerState() {
    answerLock.current = false;
    clearPrefixTimer();
    setTypedPrefix(null);
    setSelected(null);
    setStatus('idle');
  }

  function startNewQuestion(nextSettings: Settings = settings) {
    const next = generateQuestion(nextSettings, question);
    setQuestion(next);
    resetAnswerState();
  }

  function applySettings(patch: Partial<Settings>, restart = true) {
    const next = { ...settings, ...patch };
    setSettings(next);
    if (restart) startNewQuestion(next);
  }

  function handleAnswer(choiceId: string) {
    if (answerLock.current || status !== 'idle') return;
    answerLock.current = true;
    clearPrefixTimer();
    setTypedPrefix(null);
    setSelected(choiceId);

    const correct = choiceId === question.correctId;
    setLastResult({
      correct,
      chosen: choiceLabel(question, choiceId),
      answer: choiceLabel(question, question.correctId),
    });
    if (correct) {
      const newStreak = stats.streak + 1;
      setStats({
        answered: stats.answered + 1,
        correct: stats.correct + 1,
        streak: newStreak,
      });
      if (newStreak > bestStreak) setBestStreak(newStreak);
      setStatus('correct');
    } else {
      setStats({
        answered: stats.answered + 1,
        correct: stats.correct,
        streak: 0,
      });
      setStatus('wrong');
    }
  }

  function handleRhythmResult(correct: boolean) {
    if (answerLock.current || status !== 'idle') return;
    answerLock.current = true;
    setLastResult({ correct, chosen: 'Your taps', answer: rhythmAnswerLabel(question) });

    if (correct) {
      const newStreak = stats.streak + 1;
      setStats({
        answered: stats.answered + 1,
        correct: stats.correct + 1,
        streak: newStreak,
      });
      if (newStreak > bestStreak) setBestStreak(newStreak);
      setStatus('correct');
    } else {
      setStats({
        answered: stats.answered + 1,
        correct: stats.correct,
        streak: 0,
      });
      setStatus('wrong');
    }
  }

  function handleRhythmRetry() {
    if (status !== 'wrong') return;
    answerLock.current = false;
    setStatus('idle');
  }

  function handleNext() {
    startNewQuestion(settings);
  }

  function handleSkip() {
    startNewQuestion(settings);
  }

  function handlePlay(mode: PlayMode) {
    if (!soundOn) {
      showToast('Sound is off. Turn it on in the top bar.');
      return;
    }
    if (!hasAudio(question)) return;
    playQuestion(question, mode, settings.rhythmBpm);
  }

  function handleCategoryChange(category: CategoryId) {
    if (category === settings.category) return;
    setPoolNotice(null);
    setLastResult(null);
    applySettings({ category });
  }

  function handleKeyModeChange(mode: KeyMode) {
    if (mode === settings.keyMode) return;
    applySettings({ keyMode: mode });
  }

  function handleFixedKeyChange(id: string) {
    if (id === settings.fixedKey) return;
    applySettings({ fixedKey: id });
  }

  function handleClefChange(clef: ClefSetting) {
    if (clef === settings.clef) return;
    applySettings({ clef });
  }

  function handlePresetChange(preset: IntervalPresetId) {
    applySettings({ intervals: [...PRESETS[preset]] });
    setPoolNotice(null);
  }

  function handleToggleInterval(id: IntervalId) {
    const current = normalizeIntervals(settings.intervals);
    if (current.includes(id)) {
      if (current.length <= MIN_INTERVALS) {
        showPoolNotice('Keep at least 3 intervals in the pool.');
        return;
      }
      applySettings({ intervals: current.filter((item) => item !== id) });
    } else {
      applySettings({ intervals: normalizeIntervals([...current, id]) });
    }
    setPoolNotice(null);
  }

  function handleDirectionChange(direction: Direction) {
    if (direction === settings.direction) return;
    applySettings({ direction });
  }

  function handleStaffOnlyChange(value: boolean) {
    if (value === settings.staffOnly) return;
    applySettings({ staffOnly: value });
  }

  function handleAutoPlayChange(value: boolean) {
    applySettings({ autoPlay: value }, false);
    if (value && !soundOn) {
      showToast('Auto-play is on. Turn sound on to hear each question.');
    }
  }

  function handleRhythmLevelChange(level: RhythmLevel) {
    if (level === settings.rhythmLevel) return;
    applySettings({ rhythmLevel: level });
  }

  function handleRhythmBpmChange(bpm: number) {
    if (bpm === settings.rhythmBpm) return;
    applySettings({ rhythmBpm: bpm });
  }

  function handleRhythmMeterChange(meter: RhythmMeter) {
    if (meter === settings.rhythmMeter) return;
    applySettings({ rhythmMeter: meter });
  }

  function handleRhythmClickChange(value: boolean) {
    if (value === settings.rhythmClick) return;
    applySettings({ rhythmClick: value }, false);
  }

  function handleRhythmSwingChange(value: boolean) {
    if (value === settings.rhythmSwing) return;
    applySettings({ rhythmSwing: value });
  }

  function handleSoundToggle() {
    setSoundOn((current) => !current);
  }

  function handleResetStats() {
    setStats({ answered: 0, correct: 0, streak: 0 });
    setBestStreak(0);
    showToast('Session stats reset.');
  }

  function optionForTyped(typed: string): string | null {
    const lower = typed.toLowerCase();
    // Typed accidentals come first ("#f", "bb"); option names put them last ("f#", "bb").
    const normalized = lower.length === 2 ? `${lower[1]}${lower[0]}` : lower;
    const option = question.options.find(
      (choice) =>
        choice.id.replace('♯', '#').replace('♭', 'b').toLowerCase() === normalized,
    );
    return option ? option.id : null;
  }

  function handleNoteKey(letter: string, sharp: boolean) {
    if (question.category !== 'note-reading' || status !== 'idle') return;

    const hasFlats = question.options.some((choice) => choice.id.includes('♭'));
    const hasSharps = question.options.some((choice) => choice.id.includes('♯'));

    if (sharp) {
      if (hasSharps) {
        setTypedPrefix('#');
      } else {
        setTypedPrefix(null);
        showToast('This key has no sharps.');
      }
      return;
    }

    // "b" starts a flat when the key has flats. Otherwise it is the note B.
    if (letter === 'b' && hasFlats && typedPrefix === null) {
      setTypedPrefix('b');
      return;
    }

    if (typedPrefix) {
      const match = optionForTyped(`${typedPrefix}${letter}`);
      setTypedPrefix(null);
      if (match) {
        handleAnswer(match);
      } else {
        const symbol = typedPrefix === 'b' ? '♭' : '♯';
        showToast(`${letter.toUpperCase()}${symbol} is not an option here.`);
      }
      return;
    }

    const match = optionForTyped(letter);
    if (match) {
      handleAnswer(match);
      return;
    }

    // The key signature alters this letter. Tell the learner how to type it.
    const altered = question.options.find(
      (choice) => choice.id[0].toLowerCase() === letter,
    );
    if (altered) {
      const isFlat = altered.id.includes('♭');
      const symbol = isFlat ? '♭' : '♯';
      const prefix = isFlat ? 'b' : '#';
      showToast(
        `In ${question.key.name}, ${letter.toUpperCase()} is ${letter.toUpperCase()}${symbol}. Type ${prefix}${letter.toUpperCase()}.`,
      );
    }
  }

  function handleKeySignatureKey(letter: string, sharp: boolean) {
    if (question.category !== 'key-signatures' || status !== 'idle') return;

    if (sharp) {
      clearPrefixTimer();
      setTypedPrefix('#');
      return;
    }

    // "b" starts a flat key name. Alone it becomes B major after a short pause.
    if (letter === 'b' && typedPrefix === null) {
      clearPrefixTimer();
      setTypedPrefix('b');
      prefixTimer.current = window.setTimeout(() => {
        prefixTimer.current = null;
        setTypedPrefix(null);
        handleAnswer('B');
      }, 800);
      return;
    }

    clearPrefixTimer();

    if (typedPrefix) {
      const match = optionForTyped(`${typedPrefix}${letter}`);
      setTypedPrefix(null);
      if (match) {
        handleAnswer(match);
      } else {
        const symbol = typedPrefix === 'b' ? '♭' : '♯';
        showToast(`${letter.toUpperCase()}${symbol} major is not one of the answers.`);
      }
      return;
    }

    const match = optionForTyped(letter);
    setTypedPrefix(null);
    if (match) handleAnswer(match);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (question.category === 'note-reading' && status === 'idle') {
        const lower = event.key.toLowerCase();
        if (event.key === '#') {
          event.preventDefault();
          handleNoteKey('', true);
          return;
        }
        if (/^[a-g]$/.test(lower)) {
          event.preventDefault();
          handleNoteKey(lower, false);
          return;
        }
      }

      if (question.category === 'key-signatures' && status === 'idle') {
        const lower = event.key.toLowerCase();
        if (event.key === '#') {
          event.preventDefault();
          handleKeySignatureKey('', true);
          return;
        }
        if (/^[a-g]$/.test(lower)) {
          event.preventDefault();
          handleKeySignatureKey(lower, false);
          return;
        }
        if (event.key === 'Enter' && typedPrefix === 'b') {
          event.preventDefault();
          clearPrefixTimer();
          setTypedPrefix(null);
          handleAnswer('B');
          return;
        }
      }

      if (status === 'idle' && /^[1-9]$/.test(event.key)) {
        const option = question.options[Number(event.key) - 1];
        if (option) {
          event.preventDefault();
          handleAnswer(option.id);
        }
        return;
      }

      if (event.code === 'Space' && status === 'idle') {
        // The rhythm trainer handles Space itself for Start and taps.
        if (tag === 'BUTTON' || !hasAudio(question) || question.category === 'rhythm') return;
        event.preventDefault();
        handlePlay(preferredPlayMode(question));
        return;
      }

      if (event.key === 'Enter' && status !== 'idle') {
        if (tag === 'BUTTON') return;
        event.preventDefault();
        handleNext();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const accuracy =
    stats.answered === 0 ? null : Math.round((stats.correct / stats.answered) * 100);

  return (
    <div className="app-shell">
      <Sidebar activeCategory={settings.category} onCategoryChange={handleCategoryChange} />

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <span className="topbar-kicker">Sight reading</span>
            <ChevronRight size={14} aria-hidden="true" />
            <span className="topbar-current">{meta.label}</span>
          </div>

          <div className="topbar-right">
            <div className="stats" aria-label="Session statistics">
              <div className="stat">
                <Target size={15} aria-hidden="true" />
                <div>
                  <span className="stat-label">Accuracy</span>
                  <span className="stat-value">{accuracy === null ? '—' : `${accuracy}%`}</span>
                </div>
              </div>
              <div className="stat">
                <Flame size={15} aria-hidden="true" />
                <div>
                  <span className="stat-label">Streak</span>
                  <span className="stat-value">{stats.streak}</span>
                </div>
              </div>
              <div className="stat">
                <Trophy size={15} aria-hidden="true" />
                <div>
                  <span className="stat-label">Best</span>
                  <span className="stat-value">{bestStreak}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="icon-button"
              onClick={handleSoundToggle}
              aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
              aria-pressed={soundOn}
              title={soundOn ? 'Sound on' : 'Sound off'}
            >
              {soundOn ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={handleResetStats}
              aria-label="Reset session stats"
              title="Reset session stats"
            >
              <RotateCcw size={17} aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="content">
          <div className="content-intro">
            <div>
              <h1>{meta.title}</h1>
              <p className="intro-text">{meta.intro}</p>
            </div>
          </div>

          <div className="workspace">
            <div className="workspace-main">
              <ExerciseCard
                key={question.id}
                question={question}
                selected={selected}
                status={status}
                typedPrefix={typedPrefix}
                soundOn={soundOn}
                rhythmBpm={settings.rhythmBpm}
                rhythmClick={settings.rhythmClick}
                rhythmSwing={settings.rhythmSwing}
                onAnswer={handleAnswer}
                onRhythmResult={handleRhythmResult}
                onRhythmRetry={handleRhythmRetry}
                onNext={handleNext}
                onSkip={handleSkip}
                onPlay={handlePlay}
              />

              {lastResult && (
                <section
                  className="last-result"
                  aria-label="Last question result"
                  role="status"
                  aria-live="polite"
                >
                  <div className="last-result-head">
                    <p className="last-result-label">Last question</p>
                    <span
                      className={`last-result-badge ${lastResult.correct ? 'is-correct' : 'is-wrong'}`}
                    >
                      {lastResult.correct ? 'Correct' : 'Wrong'}
                    </span>
                  </div>
                  <dl className="last-result-rows">
                    <div>
                      <dt>Chosen answer</dt>
                      <dd className={lastResult.correct ? 'is-correct' : 'is-wrong'}>
                        {lastResult.chosen}
                      </dd>
                    </div>
                    <div>
                      <dt>Correct answer</dt>
                      <dd>{lastResult.answer}</dd>
                    </div>
                  </dl>
                </section>
              )}
            </div>

            <SettingsPanel
              settings={settings}
              poolNotice={poolNotice?.message ?? null}
              onKeyModeChange={handleKeyModeChange}
              onFixedKeyChange={handleFixedKeyChange}
              onClefChange={handleClefChange}
              onPresetChange={handlePresetChange}
              onToggleInterval={handleToggleInterval}
              onDirectionChange={handleDirectionChange}
              onStaffOnlyChange={handleStaffOnlyChange}
              onAutoPlayChange={handleAutoPlayChange}
              onRhythmLevelChange={handleRhythmLevelChange}
              onRhythmBpmChange={handleRhythmBpmChange}
              onRhythmMeterChange={handleRhythmMeterChange}
              onRhythmClickChange={handleRhythmClickChange}
              onRhythmSwingChange={handleRhythmSwingChange}
            />
          </div>
        </main>
      </div>

      {toast && (
        <div key={toast.id} className="toast" role="status" aria-live="polite">
          {toast.message}
        </div>
      )}
    </div>
  );
}
