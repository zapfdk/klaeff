import { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Flame,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ExerciseCard, type AnswerStatus } from './components/ExerciseCard';
import { SettingsPanel } from './components/SettingsPanel';
import { Sidebar } from './components/Sidebar';
import { playInterval, type PlayMode } from './music/audio';
import {
  CLEFS,
  CLEF_IDS,
  DEFAULT_SETTINGS,
  INTERVALS,
  INTERVAL_ORDER,
  KEYS,
  MIN_INTERVALS,
  PRESETS,
  generateQuestion,
  normalizeIntervals,
  type ClefId,
  type ClefSetting,
  type Direction,
  type IntervalId,
  type IntervalPresetId,
  type KeyMode,
  type Question,
  type Settings,
} from './music/theory';

const SETTINGS_KEY = 'clef-settings-v1';
const BEST_STREAK_KEY = 'clef-best-streak-v1';

function freshDefaultSettings(): Settings {
  return { ...DEFAULT_SETTINGS, intervals: [...DEFAULT_SETTINGS.intervals] };
}

function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return freshDefaultSettings();

    const parsed = JSON.parse(raw) as Partial<Settings>;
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

    return {
      keyMode,
      fixedKey,
      clef,
      intervals: safeIntervals,
      direction,
      staffOnly: typeof parsed.staffOnly === 'boolean' ? parsed.staffOnly : DEFAULT_SETTINGS.staffOnly,
      autoPlay: typeof parsed.autoPlay === 'boolean' ? parsed.autoPlay : DEFAULT_SETTINGS.autoPlay,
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
  const [selected, setSelected] = useState<IntervalId | null>(null);
  const [status, setStatus] = useState<AnswerStatus>('idle');
  const [stats, setStats] = useState({ answered: 0, correct: 0, streak: 0 });
  const [bestStreak, setBestStreak] = useState<number>(() => loadBestStreak());
  const [soundOn, setSoundOn] = useState(true);
  const [poolNotice, setPoolNotice] = useState<{ id: number; message: string } | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const answerLock = useRef(false);
  const lastAutoPlayedQuestion = useRef<number | null>(null);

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
    if (!settings.autoPlay) {
      lastAutoPlayedQuestion.current = null;
      return;
    }
    if (!soundOn) return;
    if (lastAutoPlayedQuestion.current === question.id) return;

    const timer = window.setTimeout(() => {
      lastAutoPlayedQuestion.current = question.id;
      playInterval(question, question.direction === 'together' ? 'harmonic' : 'melodic');
    }, 320);

    return () => window.clearTimeout(timer);
  }, [question, settings.autoPlay, soundOn]);

  function showToast(message: string) {
    setToast({ id: Date.now(), message });
  }

  function showPoolNotice(message: string) {
    setPoolNotice({ id: Date.now(), message });
  }

  function resetAnswerState() {
    answerLock.current = false;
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

  function handleAnswer(option: IntervalId) {
    if (answerLock.current || status !== 'idle') return;
    answerLock.current = true;
    setSelected(option);

    const correct = option === question.interval.id;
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
    playInterval(question, mode);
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
      showToast('Auto-play is on. Turn sound on to hear each interval.');
    }
  }

  function handleSoundToggle() {
    setSoundOn((current) => !current);
  }

  function handleResetStats() {
    setStats({ answered: 0, correct: 0, streak: 0 });
    setBestStreak(0);
    showToast('Session stats reset.');
  }

  function handleSoonClick(label: string) {
    showToast(`${label} is coming soon. Intervals are ready to practice.`);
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

      if (status === 'idle' && /^[1-4]$/.test(event.key)) {
        const option = question.options[Number(event.key) - 1];
        if (option) {
          event.preventDefault();
          handleAnswer(option);
        }
        return;
      }

      if (event.code === 'Space' && status === 'idle') {
        if (tag === 'BUTTON') return;
        event.preventDefault();
        handlePlay(question.direction === 'together' ? 'harmonic' : 'melodic');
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
      <Sidebar onSoonClick={handleSoonClick} />

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <span className="topbar-kicker">Sight reading</span>
            <ChevronRight size={14} aria-hidden="true" />
            <span className="topbar-current">Intervals</span>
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
              <h1>Interval recognition</h1>
              <p className="intro-text">
                Read the two notes on the staff, then choose the interval between them.
              </p>
            </div>
            <div className="intro-badge">
              <Sparkles size={15} aria-hidden="true" />
              Runs in your browser · No account
            </div>
          </div>

          <div className="workspace">
            <ExerciseCard
              key={question.id}
              question={question}
              selected={selected}
              status={status}
              soundOn={soundOn}
              onAnswer={handleAnswer}
              onNext={handleNext}
              onSkip={handleSkip}
              onPlay={handlePlay}
            />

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
