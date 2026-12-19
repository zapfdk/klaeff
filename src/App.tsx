import { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Download,
  Flame,
  Menu,
  Pause,
  Play,
  RotateCcw,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ExerciseCard, preferredPlayMode, type AnswerStatus } from './components/ExerciseCard';
import { GlobalSettingsPage } from './components/GlobalSettingsPage';
import { VoicingGuidePage } from './components/VoicingGuidePage';
import { SchedulePage, type SessionSummary } from './components/SchedulePage';
import { SettingsPanel } from './components/SettingsPanel';
import { Sidebar } from './components/Sidebar';
import { playQuestion, preloadPiano, resumeAudio, setVolume, type PlayMode } from './music/audio';
import { stopMicrophone } from './music/liveInput';
import {
  CATEGORIES,
  RHYTHM_LEVELS,
  RHYTHM_MEASURES,
  RHYTHM_METERS,
  RHYTHM_TEMPOS,
  categoryInfo,
  generateQuestion,
  generateQuestionFocused,
  hasAudio,
  parseChordInput,
  rhythmPatternName,
  weakSpotLabel,
  type Question,
} from './music/exercises';
import {
  ALL_KEYS,
  CLEF_IDS,
  DEFAULT_SETTINGS,
  INTERVALS,
  displayKeyName,
  displayNoteName,
  germanNoteRoot,
  KEYS,
  MAX_LEDGER_LINES,
  MIN_INTERVALS,
  PRESETS,
  keysForFlavor,
  normalizeIntervals,
  pitchClassOfNoteName,
  type CategoryId,
  type ChordPool,
  type ChordSet,
  type ChordSymbolStyle,
  type ClefId,
  type ClefSetting,
  type Direction,
  type GuitarComplexity,
  type GuitarStyle,
  type IntervalId,
  type IntervalPresetId,
  type KeyFlavor,
  type KeyMode,
  type NoteInputMode,
  type QuestionView,
  type RhythmLevel,
  type RhythmMeasures,
  type RhythmMeter,
  type Settings,
} from './music/theory';
import { sanitizeChordSymbolStyle } from './music/chordSymbols';
import { GUITAR_STYLES, evaluateGuitarVoicing, type GuitarVoicingNote } from './music/guitar';
import {
  applyModeOptions,
  defaultSchedule,
  sanitizeSchedule,
  templateToSchedule,
  type ScheduleTemplate,
  type TrainingSchedule,
} from './music/schedule';
import {
  formatReminderTime,
  getReminderLastDate,
  isReminderDue,
  nextReminderAt,
  notificationPermission,
  requestReminderPermission,
  setReminderLastDate,
  showReminderNotification,
  syncReminder,
} from './music/reminder';

const SETTINGS_KEY = 'clef-settings-v1';
const SCHEDULE_KEY = 'clef-schedule-v1';
const PROGRESS_KEY = 'clef-progress-v1';
const VOLUME_KEY = 'clef-volume-v1';
const UPDATE_FLAG_KEY = 'klaeff-updated';
const MAX_MISSED = 12;

interface CategoryProgress {
  answered: number;
  correct: number;
  streak: number;
  bestStreak: number;
  missed: string[];
}

type ProgressMap = Record<CategoryId, CategoryProgress>;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function emptyProgress(): CategoryProgress {
  return { answered: 0, correct: 0, streak: 0, bestStreak: 0, missed: [] };
}

function freshProgress(): ProgressMap {
  return Object.fromEntries(
    CATEGORIES.map((category) => [category.id, emptyProgress()]),
  ) as ProgressMap;
}

function loadProgress(): ProgressMap {
  const base = freshProgress();
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<CategoryId, Partial<CategoryProgress>>>;
    for (const category of CATEGORIES) {
      const saved = parsed[category.id];
      if (!saved) continue;
      base[category.id] = {
        answered: Number.isFinite(saved.answered) ? Math.max(0, Number(saved.answered)) : 0,
        correct: Number.isFinite(saved.correct) ? Math.max(0, Number(saved.correct)) : 0,
        streak: Number.isFinite(saved.streak) ? Math.max(0, Number(saved.streak)) : 0,
        bestStreak: Number.isFinite(saved.bestStreak) ? Math.max(0, Number(saved.bestStreak)) : 0,
        missed: Array.isArray(saved.missed)
          ? saved.missed.filter((id): id is string => typeof id === 'string').slice(0, MAX_MISSED)
          : [],
      };
    }
    return base;
  } catch {
    return base;
  }
}

function loadVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOLUME_KEY);
    const value = raw ? Number.parseFloat(raw) : Number.NaN;
    return Number.isFinite(value) && value >= 0 && value <= 1 ? value : 0.85;
  } catch {
    return 0.85;
  }
}

interface LastResult {
  correct: boolean;
  chosen: string;
  answer: string;
}

interface ActiveSession {
  runId: number;
  schedule: TrainingSchedule;
  modeIndex: number;
  sessionRemaining: number;
  slotRemaining: number;
  paused: boolean;
  finished: boolean;
  endedEarly: boolean;
  answered: number;
  correct: number;
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60);
  return `${minutes}:${String(safe % 60).padStart(2, '0')}`;
}

function loadSchedule(): TrainingSchedule {
  try {
    const raw = window.localStorage.getItem(SCHEDULE_KEY);
    if (!raw) return defaultSchedule();
    return sanitizeSchedule(JSON.parse(raw)) ?? defaultSchedule();
  } catch {
    return defaultSchedule();
  }
}

function choiceLabel(question: Question, choiceId: string): string {
  const choice = question.options.find((option) => option.id === choiceId);
  if (!choice) return choiceId;
  return choice.short ? `${choice.short} · ${choice.label}` : choice.label;
}

function rhythmAnswerLabel(question: Question): string {
  if (question.category !== 'rhythm') return '';
  const description = question.steps.map((step) => step.shortName).join(', ');
  const name = rhythmPatternName(question);
  return name ? `${name} · ${description}` : description;
}

function freshDefaultSettings(): Settings {
  return {
    ...DEFAULT_SETTINGS,
    intervals: [...DEFAULT_SETTINGS.intervals],
    chordSymbolStyle: { ...DEFAULT_SETTINGS.chordSymbolStyle },
  };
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
      typeof parsed.fixedKey === 'string' && ALL_KEYS.some((key) => key.id === parsed.fixedKey)
        ? parsed.fixedKey
        : DEFAULT_SETTINGS.fixedKey;
    const keyFlavor: KeyFlavor =
      parsed.keyFlavor === 'minor' || parsed.keyFlavor === 'both'
        ? parsed.keyFlavor
        : DEFAULT_SETTINGS.keyFlavor;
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
    const rhythmMeasures: RhythmMeasures = RHYTHM_MEASURES.some(
      (item) => item.id === parsed.rhythmMeasures,
    )
      ? (parsed.rhythmMeasures as RhythmMeasures)
      : DEFAULT_SETTINGS.rhythmMeasures;
    const rhythmClick =
      typeof parsed.rhythmClick === 'boolean' ? parsed.rhythmClick : DEFAULT_SETTINGS.rhythmClick;
    const rhythmSwing =
      typeof parsed.rhythmSwing === 'boolean' ? parsed.rhythmSwing : DEFAULT_SETTINGS.rhythmSwing;
    const rhythmDifferentNotes =
      typeof parsed.rhythmDifferentNotes === 'boolean'
        ? parsed.rhythmDifferentNotes
        : DEFAULT_SETTINGS.rhythmDifferentNotes;
    const rhythmTriplets =
      typeof parsed.rhythmTriplets === 'boolean'
        ? parsed.rhythmTriplets
        : DEFAULT_SETTINGS.rhythmTriplets;
    const rhythmRests =
      typeof parsed.rhythmRests === 'boolean'
        ? parsed.rhythmRests
        : DEFAULT_SETTINGS.rhythmRests;
    const rhythmTies =
      typeof parsed.rhythmTies === 'boolean'
        ? parsed.rhythmTies
        : DEFAULT_SETTINGS.rhythmTies;
    const chordSet: ChordSet =
      parsed.chordSet === 'triads' || parsed.chordSet === 'sevenths'
        ? parsed.chordSet
        : DEFAULT_SETTINGS.chordSet;
    const chordPool: ChordPool =
      parsed.chordPool === 'both' || parsed.chordPool === 'non-diatonic'
        ? parsed.chordPool
        : DEFAULT_SETTINGS.chordPool;
    const guitarComplexity: GuitarComplexity =
      parsed.guitarComplexity === 'sevenths' || parsed.guitarComplexity === 'extensions'
        ? parsed.guitarComplexity
        : DEFAULT_SETTINGS.guitarComplexity;
    const guitarStyle: GuitarStyle = GUITAR_STYLES.some(
      (item) => item.id === parsed.guitarStyle,
    )
      ? (parsed.guitarStyle as GuitarStyle)
      : DEFAULT_SETTINGS.guitarStyle;
    const rawFretStart = Number(parsed.fretboardStart);
    const rawFretEnd = Number(parsed.fretboardEnd);
    const fretboardStart =
      Number.isInteger(rawFretStart) && rawFretStart >= 0 && rawFretStart <= 11
        ? rawFretStart
        : DEFAULT_SETTINGS.fretboardStart;
    const fretboardEnd =
      Number.isInteger(rawFretEnd) && rawFretEnd > fretboardStart && rawFretEnd <= 12
        ? rawFretEnd
        : Math.min(12, fretboardStart + 5);

    return {
      category,
      keyMode,
      fixedKey,
      keyFlavor,
      clef,
      intervals: safeIntervals,
      direction,
      maxLedgerLines:
        typeof parsed.maxLedgerLines === 'number' &&
        Number.isInteger(parsed.maxLedgerLines) &&
        parsed.maxLedgerLines >= 0 &&
        parsed.maxLedgerLines <= MAX_LEDGER_LINES
          ? parsed.maxLedgerLines
          : DEFAULT_SETTINGS.maxLedgerLines,
      noteAccidentals:
        typeof parsed.noteAccidentals === 'boolean'
          ? parsed.noteAccidentals
          : DEFAULT_SETTINGS.noteAccidentals,
      questionView:
        parsed.questionView === 'fretboard' ? 'fretboard' : DEFAULT_SETTINGS.questionView,
      fretboardKeyOnly:
        typeof parsed.fretboardKeyOnly === 'boolean'
          ? parsed.fretboardKeyOnly
          : DEFAULT_SETTINGS.fretboardKeyOnly,
      noteInput:
        parsed.noteInput === 'piano' ||
        parsed.noteInput === 'fretboard' ||
        parsed.noteInput === 'midi' ||
        parsed.noteInput === 'audio'
          ? parsed.noteInput
          : DEFAULT_SETTINGS.noteInput,
      noteOctave:
        typeof parsed.noteOctave === 'boolean' ? parsed.noteOctave : DEFAULT_SETTINGS.noteOctave,
      pianoNoteNames:
        typeof parsed.pianoNoteNames === 'boolean'
          ? parsed.pianoNoteNames
          : DEFAULT_SETTINGS.pianoNoteNames,
      fretboardNoteNames:
        typeof parsed.fretboardNoteNames === 'boolean'
          ? parsed.fretboardNoteNames
          : DEFAULT_SETTINGS.fretboardNoteNames,
      chordSet,
      chordPool,
      chordSymbolStyle: sanitizeChordSymbolStyle(parsed.chordSymbolStyle),
      germanNoteNames:
        typeof parsed.germanNoteNames === 'boolean'
          ? parsed.germanNoteNames
          : DEFAULT_SETTINGS.germanNoteNames,
      guitarComplexity,
      guitarStyle,
      fretboardStart,
      fretboardEnd,
      autoPlay: typeof parsed.autoPlay === 'boolean' ? parsed.autoPlay : DEFAULT_SETTINGS.autoPlay,
      rhythmLevel,
      rhythmBpm,
      rhythmMeter,
      rhythmMeasures,
      rhythmClick,
      rhythmSwing,
      rhythmDifferentNotes,
      rhythmTriplets,
      rhythmRests,
      rhythmTies,
      dailyReminder:
        typeof parsed.dailyReminder === 'boolean'
          ? parsed.dailyReminder
          : DEFAULT_SETTINGS.dailyReminder,
      reminderTime:
        typeof parsed.reminderTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.reminderTime)
          ? parsed.reminderTime
          : DEFAULT_SETTINGS.reminderTime,
    };
  } catch {
    return freshDefaultSettings();
  }
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [question, setQuestion] = useState<Question>(() => generateQuestion(loadSettings()));
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<AnswerStatus>('idle');
  const [typedPrefix, setTypedPrefix] = useState<string | null>(null);
  const [germanBuffer, setGermanBuffer] = useState('');
  const germanBufferRef = useRef('');
  const germanBufferTimer = useRef<number | null>(null);
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());
  const [volume, setVolumeState] = useState<number>(() => loadVolume());
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [poolNotice, setPoolNotice] = useState<{ id: number; message: string } | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const [lastResult, setLastResult] = useState<LastResult | null>(null);
  const [voicingFeedback, setVoicingFeedback] = useState<string[] | null>(null);
  const [refocusChordInput, setRefocusChordInput] = useState(false);
  const [view, setView] = useState<'practice' | 'schedule' | 'settings'>('practice');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [schedule, setSchedule] = useState<TrainingSchedule>(() => loadSchedule());
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [sessionSummary, setSessionSummary] = useState<SessionSummary | null>(null);
  const [reminderPermission, setReminderPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => notificationPermission());

  const answerLock = useRef(false);
  const lastAutoPlayedQuestion = useRef<number | null>(null);
  const prefixTimer = useRef<number | null>(null);

  const meta = categoryInfo(settings.category);
  const stats = progress[settings.category] ?? emptyProgress();
  const bestStreak = stats.bestStreak;

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Storage can be unavailable in private browsing. The app still works.
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SCHEDULE_KEY, JSON.stringify(schedule));
    } catch {
      // Storage can be unavailable.
    }
  }, [schedule]);

  // Keep the service worker and the page reminder timer in step with settings.
  useEffect(() => {
    void syncReminder(settings.dailyReminder, settings.reminderTime);
    if (!settings.dailyReminder) return;
    let stopped = false;
    let showing = false;
    let timer: number | undefined;

    const check = () => {
      if (stopped || showing) return;
      const now = new Date();
      if (!isReminderDue(settings.reminderTime, getReminderLastDate(), now)) return;
      showing = true;
      void showReminderNotification().then((shown) => {
        showing = false;
        if (shown) setReminderLastDate(now);
      });
    };

    const arm = () => {
      if (stopped) return;
      if (timer !== undefined) window.clearTimeout(timer);
      const next = nextReminderAt(settings.reminderTime, new Date());
      const delay = Math.max(1000, next.getTime() - Date.now() + 1000);
      timer = window.setTimeout(() => {
        check();
        arm();
      }, delay);
    };

    // Timers can be delayed or paused in the background. Check again as soon as
    // the app comes back to the foreground.
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      check();
      arm();
    };

    check();
    arm();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('pageshow', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      stopped = true;
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('pageshow', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [settings.dailyReminder, settings.reminderTime]);

  // Session clock: counts down the session and each mode slot.
  useEffect(() => {
    if (!session || session.finished || session.paused) return;
    const timer = window.setInterval(() => {
      setSession((prev) => {
        if (!prev || prev.finished || prev.paused) return prev;
        const sessionRemaining = prev.sessionRemaining - 1;
        if (sessionRemaining <= 0) {
          return { ...prev, sessionRemaining: 0, slotRemaining: 0, finished: true, endedEarly: false };
        }
        const slotRemaining = prev.slotRemaining - 1;
        if (slotRemaining <= 0) {
          const nextIndex = (prev.modeIndex + 1) % prev.schedule.modes.length;
          return {
            ...prev,
            sessionRemaining,
            modeIndex: nextIndex,
            slotRemaining: prev.schedule.modes[nextIndex].minutes * 60,
          };
        }
        return { ...prev, sessionRemaining, slotRemaining };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session?.runId, session?.paused, session?.finished]);

  // Put the current session mode into practice whenever a slot starts.
  useEffect(() => {
    if (!session || session.finished) return;
    const mode = session.schedule.modes[session.modeIndex];
    if (!mode) return;
    const nextSettings = applyModeOptions(settings, mode.category, mode.options);
    if (nextSettings.category !== 'note-reading' || nextSettings.noteInput !== 'audio') {
      stopMicrophone();
    }
    setSettings(nextSettings);
    setPoolNotice(null);
    setLastResult(null);
    setVoicingFeedback(null);
    answerLock.current = false;
    clearPrefixTimer();
    setTypedPrefix(null);
    setSelected(null);
    setStatus('idle');
    const missed = progress[nextSettings.category]?.missed ?? [];
    setQuestion(generateQuestionFocused(nextSettings, question, missed));
  }, [session?.runId, session?.modeIndex]);

  // Leave the practice view and show the summary when a session ends.
  useEffect(() => {
    if (!session?.finished) return;
    const endedEarly = session.endedEarly;
    setSessionSummary({
      scheduleName: session.schedule.name,
      answered: session.answered,
      correct: session.correct,
      endedEarly,
    });
    stopMicrophone();
    setSession(null);
    setView('schedule');
    setToast({ id: Date.now(), message: endedEarly ? 'Session ended.' : 'Session complete.' });
  }, [session?.finished, session?.runId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage failures.
    }
  }, [progress]);

  useEffect(() => {
    setVolume(volume);
    try {
      window.localStorage.setItem(VOLUME_KEY, String(volume));
    } catch {
      // Ignore storage failures.
    }
  }, [volume]);

  // Show a short note after the service worker loads a new version.
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(UPDATE_FLAG_KEY) === '1') {
        window.sessionStorage.removeItem(UPDATE_FLAG_KEY);
        setToast({ id: Date.now(), message: 'New version loaded.' });
      }
    } catch {
      // Session storage can be unavailable.
    }
  }, []);

  // Offer an install button when the browser says the app can be installed.
  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setToast({ id: Date.now(), message: 'Klæff is installed.' });
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Close the mobile menu on Escape and keep the page behind it from scrolling.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!poolNotice) return;
    const timer = window.setTimeout(() => setPoolNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [poolNotice]);

  useEffect(() => {
    const warmPiano = () => preloadPiano();
    // pointerdown and keydown cover desktop; touchend and click unlock audio on iOS.
    const events = ['pointerdown', 'touchend', 'keydown', 'click'] as const;
    events.forEach((name) => window.addEventListener(name, warmPiano, { once: true }));
    return () => {
      events.forEach((name) => window.removeEventListener(name, warmPiano));
    };
  }, []);

  // Installed apps on iOS can go silent after the app returns from the background.
  useEffect(() => {
    const wake = () => {
      if (document.visibilityState === 'visible') resumeAudio();
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('focus', wake);
    window.addEventListener('pageshow', wake);
    return () => {
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('focus', wake);
      window.removeEventListener('pageshow', wake);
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
    const missed = progress[nextSettings.category]?.missed ?? [];
    const next = generateQuestionFocused(nextSettings, question, missed);
    setQuestion(next);
    setVoicingFeedback(null);
    resetAnswerState();
  }

  function recordResult(correct: boolean, correctId: string) {
    const category = question.category;
    setSession((current) =>
      current && !current.finished
        ? {
            ...current,
            answered: current.answered + 1,
            correct: current.correct + (correct ? 1 : 0),
          }
        : current,
    );
    setProgress((current) => {
      const entry = current[category] ?? emptyProgress();
      const nextStreak = correct ? entry.streak + 1 : 0;
      let missed = entry.missed;
      if (category !== 'rhythm') {
        if (correct) {
          missed = missed.filter((id) => id !== correctId);
        } else {
          missed = [correctId, ...missed.filter((id) => id !== correctId)].slice(0, MAX_MISSED);
        }
      }
      return {
        ...current,
        [category]: {
          answered: entry.answered + 1,
          correct: entry.correct + (correct ? 1 : 0),
          streak: nextStreak,
          bestStreak: Math.max(entry.bestStreak, nextStreak),
          missed,
        },
      };
    });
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

    // Piano and fretboard octave answers use the note display (for example "E4"),
    // which is not one of the pitch-class choices.
    const octaveAnswer =
      question.category === 'note-reading' &&
      !question.options.some((option) => option.id === choiceId);
    const correct =
      choiceId === question.correctId ||
      Boolean(question.validIds?.includes(choiceId)) ||
      (question.category === 'note-reading' && choiceId === question.note.display);
    setLastResult({
      correct,
      chosen: octaveAnswer ? choiceId : choiceLabel(question, choiceId),
      answer: octaveAnswer ? question.note.display : choiceLabel(question, question.correctId),
    });
    recordResult(correct, question.correctId);
    setStatus(correct ? 'correct' : 'wrong');
  }

  function handleRhythmResult(correct: boolean) {
    if (answerLock.current || status !== 'idle') return;
    answerLock.current = true;
    setLastResult({
      correct,
      chosen: 'Your taps',
      answer: rhythmAnswerLabel(question),
    });
    recordResult(correct, question.correctId);
    setStatus(correct ? 'correct' : 'wrong');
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

  function handleLiveRecognized(text: string) {
    showToast(text);
  }

  function handleCategoryChange(category: CategoryId) {
    setMobileMenuOpen(false);
    if (session && !session.finished) {
      showToast('End the session before switching modes.');
      return;
    }
    if (category === settings.category) {
      setView('practice');
      return;
    }
    if (category !== 'note-reading') stopMicrophone();
    setPoolNotice(null);
    setLastResult(null);
    setRefocusChordInput(false);
    setView('practice');
    applySettings({ category });
  }

  function handleScheduleClick() {
    setMobileMenuOpen(false);
    if (session && !session.finished) {
      showToast('End the session before opening the schedule.');
      return;
    }
    stopMicrophone();
    setView('schedule');
  }

  function handleSettingsClick() {
    setMobileMenuOpen(false);
    if (session && !session.finished) {
      showToast('End the session before opening global settings.');
      return;
    }
    stopMicrophone();
    setView('settings');
  }

  function handleScheduleChange(next: TrainingSchedule) {
    setSchedule(next);
  }

  function handleUseTemplate(template: ScheduleTemplate) {
    setSchedule(templateToSchedule(template));
    showToast(`${template.name} loaded.`);
  }

  function handleStartSession() {
    if (session) return;
    const modes = schedule.modes.filter((mode) => mode.minutes >= 1);
    if (modes.length === 0) {
      showToast('Choose at least one mode to train.');
      return;
    }
    const normalized: TrainingSchedule = { ...schedule, modes };
    setView('practice');
    setSessionSummary(null);
    setSession({
      runId: Date.now(),
      schedule: normalized,
      modeIndex: 0,
      sessionRemaining: Math.max(1, normalized.sessionMinutes) * 60,
      slotRemaining: modes[0].minutes * 60,
      paused: false,
      finished: false,
      endedEarly: false,
      answered: 0,
      correct: 0,
    });
  }

  function handleToggleSessionPause() {
    setSession((prev) => (prev && !prev.finished ? { ...prev, paused: !prev.paused } : prev));
  }

  function handleSkipSessionMode() {
    setSession((prev) => {
      if (!prev || prev.finished) return prev;
      const nextIndex = (prev.modeIndex + 1) % prev.schedule.modes.length;
      return {
        ...prev,
        modeIndex: nextIndex,
        slotRemaining: prev.schedule.modes[nextIndex].minutes * 60,
      };
    });
  }

  function handleEndSession() {
    setSession((prev) =>
      prev && !prev.finished ? { ...prev, finished: true, endedEarly: true } : prev,
    );
  }

  async function handleReminderToggle(enabled: boolean) {
    if (!enabled) {
      applySettings({ dailyReminder: false }, false);
      setReminderPermission(notificationPermission());
      showToast('Daily reminder off.');
      return;
    }
    const permission = await requestReminderPermission();
    setReminderPermission(permission);
    if (permission === 'unsupported') {
      showToast('This browser does not support notifications.');
      return;
    }
    if (permission !== 'granted') {
      showToast('Notifications are blocked. Allow them in your browser settings.');
      return;
    }
    applySettings({ dailyReminder: true }, false);
    showToast(`Daily reminder set for ${formatReminderTime(settings.reminderTime)}.`);
  }

  function handleReminderTimeChange(time: string) {
    const formatted = formatReminderTime(time);
    if (formatted === settings.reminderTime) return;
    applySettings({ reminderTime: formatted }, false);
  }

  function handleKeyModeChange(mode: KeyMode) {
    if (mode === settings.keyMode) return;
    applySettings({ keyMode: mode });
  }

  function handleFixedKeyChange(id: string) {
    if (id === settings.fixedKey) return;
    applySettings({ fixedKey: id });
  }

  function handleKeyFlavorChange(flavor: KeyFlavor) {
    if (flavor === settings.keyFlavor) return;
    const pool = keysForFlavor(flavor);
    const fixedKey = pool.some((key) => key.id === settings.fixedKey)
      ? settings.fixedKey
      : pool[0].id;
    applySettings({ keyFlavor: flavor, fixedKey });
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

  function handleChordSetChange(chordSet: ChordSet) {
    if (chordSet === settings.chordSet) return;
    applySettings({ chordSet });
  }

  function handleChordPoolChange(chordPool: ChordPool) {
    if (chordPool === settings.chordPool) return;
    applySettings({ chordPool });
  }

  function handleGuitarComplexityChange(guitarComplexity: GuitarComplexity) {
    if (guitarComplexity === settings.guitarComplexity) return;
    applySettings({ guitarComplexity });
  }

  function handleGuitarStyleChange(guitarStyle: GuitarStyle) {
    if (guitarStyle === settings.guitarStyle) return;
    applySettings({ guitarStyle });
  }

  function handleChordSymbolStyleChange(chordSymbolStyle: ChordSymbolStyle) {
    if (
      (Object.keys(chordSymbolStyle) as (keyof ChordSymbolStyle)[]).every(
        (key) => chordSymbolStyle[key] === settings.chordSymbolStyle[key],
      )
    ) {
      return;
    }
    applySettings({ chordSymbolStyle });
  }

  function handleGermanNoteNamesChange(value: boolean) {
    if (value === settings.germanNoteNames) return;
    applySettings({ germanNoteNames: value });
  }

  function handleGuitarCheck(notes: GuitarVoicingNote[]) {
    if (question.category !== 'guitar-voicings' || status !== 'idle' || answerLock.current) return;
    const result = evaluateGuitarVoicing(
      question.root,
      question.chord,
      notes,
      settings.chordSymbolStyle,
      settings.germanNoteNames,
      question.style,
    );
    answerLock.current = true;
    clearPrefixTimer();
    setTypedPrefix(null);
    setSelected(null);
    setVoicingFeedback(result.issues);
    setLastResult({
      correct: result.valid,
      chosen: result.notes.length > 0 ? result.notes.map((note) => note.display).join(' · ') : 'No notes',
      answer: question.chordSymbol,
    });
    recordResult(result.valid, question.correctId);
    setStatus(result.valid ? 'correct' : 'wrong');
  }

  function handleChordSymbolSubmit(text: string) {
    if (question.category !== 'chords' || status !== 'idle') return;
    const german = settings.germanNoteNames;
    const parsed = parseChordInput(text, german);
    if (!parsed) {
      showToast(
        german
          ? 'Type a chord name like Dm7, H7, Cism7 or Ges7, or a type like m7.'
          : 'Type a chord name like Dm7 or G7, or a type like m7.',
      );
      return;
    }
    const option = question.options.find((choice) => choice.id === parsed.quality);
    if (!option) {
      showToast('That chord type is not an option here.');
      return;
    }

    const rootName = question.notes[0].name;
    const parsedPc = parsed.root ? pitchClassOfNoteName(parsed.root) : null;
    const rootPc = pitchClassOfNoteName(rootName);
    const sameRoot = parsed.root === rootName || (parsedPc !== null && parsedPc === rootPc);
    if (parsed.root && !sameRoot) {
      if (answerLock.current) return;
      answerLock.current = true;
      clearPrefixTimer();
      setTypedPrefix(null);
      setSelected(null);
      const correctLabel =
        question.options.find((choice) => choice.id === question.correctId)?.label ??
        question.correctId;
      // Option labels already carry the question root, for example "Caug".
      const rootDisplay = displayNoteName(rootName, german);
      const suffix = option.label.startsWith(rootDisplay)
        ? option.label.slice(rootDisplay.length)
        : option.label;
      setLastResult({
        correct: false,
        chosen: `${displayNoteName(parsed.root, german)}${suffix}`,
        answer: correctLabel,
      });
      recordResult(false, question.correctId);
      setStatus('wrong');
      return;
    }
    if (option.id === question.correctId) setRefocusChordInput(true);
    handleAnswer(option.id);
  }

  function handleMaxLedgerLinesChange(value: number) {
    if (value === settings.maxLedgerLines) return;
    applySettings({ maxLedgerLines: value });
  }

  function handleNoteAccidentalsChange(value: boolean) {
    if (value === settings.noteAccidentals) return;
    applySettings({ noteAccidentals: value });
  }

  function handleNoteInputChange(mode: NoteInputMode) {
    if (mode === settings.noteInput) return;
    if (mode !== 'audio') stopMicrophone();
    // With exact octaves, a new note must fit the chosen piano or fretboard view.
    const restart =
      settings.category === 'note-reading' &&
      settings.noteOctave &&
      (mode === 'piano' || mode === 'fretboard');
    applySettings({ noteInput: mode }, restart);
  }

  function handleQuestionViewChange(view: QuestionView) {
    if (view === settings.questionView) return;
    applySettings({ questionView: view });
  }

  function handleFretboardKeyOnlyChange(value: boolean) {
    if (value === settings.fretboardKeyOnly) return;
    applySettings({ fretboardKeyOnly: value });
  }

  function handleNoteOctaveChange(value: boolean) {
    if (value === settings.noteOctave) return;
    applySettings({ noteOctave: value });
  }

  function handleNoteNamesChange(value: boolean) {
    if (settings.noteInput === 'piano') {
      if (value !== settings.pianoNoteNames) applySettings({ pianoNoteNames: value }, false);
    } else if (settings.noteInput === 'fretboard') {
      if (value !== settings.fretboardNoteNames) applySettings({ fretboardNoteNames: value }, false);
    }
  }

  function handleFretboardStartChange(start: number) {
    const nextStart = Math.max(0, Math.min(11, Math.floor(start)));
    // Keep the same number of frets in view when the section moves.
    const span = Math.max(1, settings.fretboardEnd - settings.fretboardStart);
    const nextEnd = Math.min(12, nextStart + span);
    if (nextStart === settings.fretboardStart && nextEnd === settings.fretboardEnd) return;
    // With exact octaves, pick a new note that has a spot in the new section.
    const restart =
      settings.category === 'note-reading' &&
      settings.noteInput === 'fretboard' &&
      settings.noteOctave;
    applySettings({ fretboardStart: nextStart, fretboardEnd: nextEnd }, restart);
  }

  function handleFretboardEndChange(end: number) {
    const nextEnd = Math.max(settings.fretboardStart + 1, Math.min(12, Math.floor(end)));
    if (nextEnd === settings.fretboardEnd) return;
    const restart =
      settings.category === 'note-reading' &&
      settings.noteInput === 'fretboard' &&
      settings.noteOctave;
    applySettings({ fretboardEnd: nextEnd }, restart);
  }

  function handleAutoPlayChange(value: boolean) {
    applySettings({ autoPlay: value }, false);
    if (value && !soundOn) {
      showToast('Auto-play is on. Turn sound on to hear each question.');
    }
  }

  function handleRhythmMeasuresChange(rhythmMeasures: RhythmMeasures) {
    if (rhythmMeasures === settings.rhythmMeasures) return;
    applySettings({ rhythmMeasures });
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

  function handleRhythmDifferentNotesChange(value: boolean) {
    if (value === settings.rhythmDifferentNotes) return;
    applySettings({ rhythmDifferentNotes: value });
  }

  function handleRhythmTripletsChange(value: boolean) {
    if (value === settings.rhythmTriplets) return;
    applySettings({ rhythmTriplets: value });
  }

  function handleRhythmRestsChange(value: boolean) {
    if (value === settings.rhythmRests) return;
    applySettings({ rhythmRests: value });
  }

  function handleRhythmTiesChange(value: boolean) {
    if (value === settings.rhythmTies) return;
    applySettings({ rhythmTies: value });
  }

  function handleSoundToggle() {
    setSoundOn((current) => !current);
  }

  function handleResetStats() {
    const category = settings.category;
    setProgress((current) => ({ ...current, [category]: emptyProgress() }));
    showToast(`${meta.label} progress reset.`);
  }

  function handleClearMissed() {
    const category = settings.category;
    setProgress((current) => ({
      ...current,
      [category]: { ...(current[category] ?? emptyProgress()), missed: [] },
    }));
    showToast('Weak spots cleared.');
  }

  function handleVolumeChange(value: number) {
    setVolumeState(Math.min(1, Math.max(0, value)));
  }

  async function handleInstall() {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch {
      // The browser may reject the prompt. The button simply goes away.
    }
    setInstallPrompt(null);
  }

  function keyTonicName(id: string): string {
    const base = id.endsWith('m') ? id.slice(0, -1) : id;
    return base.replace('#', '♯').replace('b', '♭');
  }

  function optionForTyped(typed: string): string | null {
    const lower = typed.toLowerCase();
    if (settings.germanNoteNames) {
      let tonic: string | null = germanNoteRoot(lower);
      if (!tonic && lower.length === 2) {
        const [prefix, second] = lower;
        if (prefix === 'b') tonic = `${second.toUpperCase()}♭`;
        else if (prefix === '#') tonic = `${second.toUpperCase()}♯`;
      }
      if (!tonic) return null;
      if (question.category === 'key-signatures') {
        const option = question.options.find((choice) => keyTonicName(choice.id) === tonic);
        return option ? option.id : null;
      }
      if (question.category === 'note-reading') {
        const option = question.options.find((choice) => choice.id === tonic);
        return option ? option.id : null;
      }
    }
    // Typed accidentals come first ("#f", "bb"); option names put them last ("f#", "bb").
    const normalized = lower.length === 2 ? `${lower[1]}${lower[0]}` : lower;
    const option = question.options.find((choice) => {
      let id = choice.id.replace('♯', '#').replace('♭', 'b').toLowerCase();
      // Minor key ids end with "m" ("Am", "F#m"); the typed name leaves it out.
      if (question.category === 'key-signatures' && id.endsWith('m')) id = id.slice(0, -1);
      return id === normalized;
    });
    return option ? option.id : null;
  }

  function cancelGermanBuffer() {
    if (germanBufferTimer.current !== null) {
      window.clearTimeout(germanBufferTimer.current);
      germanBufferTimer.current = null;
    }
    germanBufferRef.current = '';
    setGermanBuffer('');
  }

  function resolveGermanInput(value: string) {
    if (status !== 'idle') return;
    const option = optionForTyped(value);
    if (option) {
      handleAnswer(option);
      return;
    }
    const tonic = germanNoteRoot(value);
    if (question.category === 'key-signatures') {
      const modeWord = question.options.some((choice) => choice.label.endsWith('minor'))
        ? 'minor'
        : 'major';
      showToast(
        `${displayNoteName(tonic ?? value, settings.germanNoteNames)} ${modeWord} is not one of the answers.`,
      );
      return;
    }
    showToast(
      `${displayNoteName(tonic ?? value, settings.germanNoteNames)} is not an option here.`,
    );
  }

  function handleGermanNoteKey(letter: string) {
    if (
      status !== 'idle' ||
      (question.category !== 'note-reading' && question.category !== 'key-signatures')
    ) {
      return;
    }
    const syllables = ['ces', 'cis', 'des', 'dis', 'es', 'eis', 'fes', 'fis', 'ges', 'gis', 'as', 'ais'];
    const next = `${germanBufferRef.current}${letter}`.toLowerCase();
    if (syllables.includes(next)) {
      cancelGermanBuffer();
      resolveGermanInput(next);
      return;
    }
    if (next.length === 1 && (next === 'h' || next === 'b')) {
      cancelGermanBuffer();
      resolveGermanInput(next);
      return;
    }
    const isPrefix =
      /^[cdefga]$/.test(next) || syllables.some((syllable) => syllable.startsWith(next));
    if (!isPrefix) {
      cancelGermanBuffer();
      showToast('Type a note name like C, Cis or Ges.');
      return;
    }
    germanBufferRef.current = next;
    setGermanBuffer(next);
    if (germanBufferTimer.current !== null) {
      window.clearTimeout(germanBufferTimer.current);
    }
    germanBufferTimer.current = window.setTimeout(() => {
      germanBufferTimer.current = null;
      const buffer = germanBufferRef.current;
      germanBufferRef.current = '';
      setGermanBuffer('');
      if (/^[cdefga]$/.test(buffer)) resolveGermanInput(buffer);
    }, 650);
  }

  function handleNoteKey(letter: string, sharp: boolean) {
    if (question.category !== 'note-reading' || status !== 'idle') return;

    const german = settings.germanNoteNames;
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
    // With German names, B is B♭ and H is B natural.
    if (letter === 'b' && hasFlats && typedPrefix === null && !german) {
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

    if (german) {
      const canonical = letter === 'h' ? 'B' : letter === 'b' ? 'B♭' : letter.toUpperCase();
      showToast(`${displayNoteName(canonical, true)} is not an option here.`);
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

  function intervalMatch(buffer: string): string | null {
    const normalize = (text: string) => {
      const head = text[0] === 'M' ? 'M' : text[0].toLowerCase();
      return head + text.slice(1).toLowerCase();
    };
    const target = normalize(buffer);
    const option = question.options.find(
      (choice) => choice.short && normalize(choice.short) === target,
    );
    return option ? option.id : null;
  }

  function handleIntervalKey(key: string) {
    if (question.category !== 'intervals' || status !== 'idle') return;
    if (typedPrefix) {
      const buffer = `${typedPrefix}${key}`;
      const match = intervalMatch(buffer);
      setTypedPrefix(null);
      if (match) {
        handleAnswer(match);
      } else {
        showToast(`${buffer} is not one of the answers.`);
      }
      return;
    }
    if (/^[mMpPtT]$/.test(key)) setTypedPrefix(key);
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
        const single = optionForTyped('b');
        if (single) handleAnswer(single);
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
        const modeWord = question.options.some((choice) => choice.label.endsWith('minor'))
          ? 'minor'
          : 'major';
        const noteLabel = displayNoteName(
          `${letter.toUpperCase()}${symbol}`,
          settings.germanNoteNames,
        );
        showToast(`${noteLabel} ${modeWord} is not one of the answers.`);
      }
      return;
    }

    const match = optionForTyped(letter);
    setTypedPrefix(null);
    if (match) handleAnswer(match);
  }

  useEffect(() => {
    cancelGermanBuffer();
  }, [question.id, settings.germanNoteNames]);

  useEffect(
    () => () => {
      if (germanBufferTimer.current !== null) {
        window.clearTimeout(germanBufferTimer.current);
      }
    },
    [],
  );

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
      if (view !== 'practice') return;

      const octaveOnly =
        settings.category === 'note-reading' &&
        settings.noteOctave &&
        settings.noteInput !== 'buttons';
      const germanNoteTyping =
        settings.germanNoteNames &&
        status === 'idle' &&
        ((question.category === 'note-reading' && !octaveOnly) ||
          question.category === 'key-signatures');
      if (germanNoteTyping && germanBufferRef.current) {
        const lower = event.key.toLowerCase();
        if (event.key === 'Escape' || event.key === 'Backspace') {
          event.preventDefault();
          cancelGermanBuffer();
          return;
        }
        if (typedPrefix === null && /^[a-z]$/.test(lower)) {
          event.preventDefault();
          handleGermanNoteKey(lower);
          return;
        }
      }
      if (question.category === 'note-reading' && status === 'idle' && !octaveOnly) {
        const lower = event.key.toLowerCase();
        if (event.key === '#' || lower === 's') {
          event.preventDefault();
          handleNoteKey('', true);
          return;
        }
        const noteKeys = settings.germanNoteNames ? /^[a-h]$/ : /^[a-g]$/;
        if (noteKeys.test(lower)) {
          event.preventDefault();
          if (settings.germanNoteNames && typedPrefix === null) {
            handleGermanNoteKey(lower);
          } else {
            handleNoteKey(lower, false);
          }
          return;
        }
      }

      if (question.category === 'intervals' && status === 'idle') {
        if (typedPrefix) {
          if (/^[mMpPtT1-8]$/.test(event.key)) {
            event.preventDefault();
            handleIntervalKey(event.key);
            return;
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            setTypedPrefix(null);
            return;
          }
        } else if (/^[mMpPtT]$/.test(event.key)) {
          event.preventDefault();
          handleIntervalKey(event.key);
          return;
        }
      }

      if (question.category === 'key-signatures' && status === 'idle') {
        const lower = event.key.toLowerCase();
        if (event.key === '#' || lower === 's') {
          event.preventDefault();
          handleKeySignatureKey('', true);
          return;
        }
        if (settings.germanNoteNames && typedPrefix === null && /^[a-h]$/.test(lower)) {
          event.preventDefault();
          handleGermanNoteKey(lower);
          return;
        }
        const keyKeys = settings.germanNoteNames ? /^[a-h]$/ : /^[a-g]$/;
        if (keyKeys.test(lower)) {
          event.preventDefault();
          handleKeySignatureKey(lower, false);
          return;
        }
        if (event.key === 'Enter' && typedPrefix === 'b') {
          event.preventDefault();
          clearPrefixTimer();
          setTypedPrefix(null);
          const single = optionForTyped('b');
          if (single) handleAnswer(single);
          return;
        }
      }

      const usesButtons =
        question.category !== 'note-reading' || settings.noteInput === 'buttons';
      if (status === 'idle' && usesButtons && /^[1-9]$/.test(event.key)) {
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
  const activeSessionMode =
    session && !session.finished ? session.schedule.modes[session.modeIndex] : null;
  const nextSessionMode =
    session && !session.finished && session.schedule.modes.length > 1
      ? session.schedule.modes[(session.modeIndex + 1) % session.schedule.modes.length]
      : null;
  const sessionProgress =
    session && session.schedule.sessionMinutes > 0
      ? Math.max(
          0,
          Math.min(
            100,
            (1 - session.sessionRemaining / (session.schedule.sessionMinutes * 60)) * 100,
          ),
        )
      : 0;

  function renderTopbarControls() {
    return (
      <div className="topbar-right">
        <div className="stats" aria-label={`Progress for ${meta.label}`}>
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

        {installPrompt && (
          <button
            type="button"
            className="icon-button"
            onClick={handleInstall}
            aria-label="Install app"
            title="Install app"
          >
            <Download size={18} aria-hidden="true" />
          </button>
        )}
        <label className="volume-control" title={`Volume ${Math.round(volume * 100)}%`}>
          <span className="sr-only">Volume</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(event) => handleVolumeChange(Number(event.target.value))}
            aria-label="Volume"
          />
        </label>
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
          aria-label={`Reset progress for ${meta.label}`}
          title={`Reset progress for ${meta.label}`}
        >
          <RotateCcw size={17} aria-hidden="true" />
        </button>
      </div>
    );
  }

  const currentViewLabel =
    view === 'schedule' ? 'Schedule' : view === 'settings' ? 'Global settings' : meta.label;

  return (
    <div className="app-shell">
      <Sidebar
        activeCategory={settings.category}
        scheduleActive={view === 'schedule'}
        settingsActive={view === 'settings'}
        onCategoryChange={handleCategoryChange}
        onScheduleClick={handleScheduleClick}
        onSettingsClick={handleSettingsClick}
      />

      <div className="main">
        <header className="mobile-header">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 36 36" role="presentation">
                <rect width="36" height="36" rx="11" fill="#E76F51" />
                <path
                  d="M14 24V10l13-3v14"
                  fill="none"
                  stroke="#1B2A24"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <ellipse cx="11" cy="25" rx="4.2" ry="3.1" fill="#1B2A24" transform="rotate(-18 11 25)" />
                <ellipse cx="24" cy="22" rx="4.2" ry="3.1" fill="#1B2A24" transform="rotate(-18 24 22)" />
              </svg>
            </div>
            <div>
              <div className="brand-name">Klæff</div>
              <div className="mobile-header-current">{currentViewLabel}</div>
            </div>
          </div>
          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
        </header>

        <header className="topbar">
          <div className="topbar-left">
            <span className="topbar-kicker">Sight reading</span>
            <ChevronRight size={14} aria-hidden="true" />
            <span className="topbar-current">
              {view === 'schedule' ? 'Schedule' : view === 'settings' ? 'Global settings' : meta.label}
            </span>
          </div>

          {renderTopbarControls()}
        </header>

        {mobileMenuOpen && (
          <div
            className="mobile-drawer"
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <button
              type="button"
              className="mobile-drawer-backdrop"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
            />
            <Sidebar
              activeCategory={settings.category}
              scheduleActive={view === 'schedule'}
              settingsActive={view === 'settings'}
              onCategoryChange={handleCategoryChange}
              onScheduleClick={handleScheduleClick}
              onSettingsClick={handleSettingsClick}
              onClose={() => setMobileMenuOpen(false)}
            >
              <div className="mobile-menu-controls">{renderTopbarControls()}</div>
            </Sidebar>
          </div>
        )}

        <main className="content">
          {view === 'settings' ? (
            <>
              <div className="content-intro">
                <div>
                  <h1>Global settings</h1>
                  <p className="intro-text">
                    Set how chord symbols look and how note names are written across every
                    practice mode.
                  </p>
                </div>
              </div>
              <GlobalSettingsPage
                settings={settings}
                onChordSymbolStyleChange={handleChordSymbolStyleChange}
                onGermanNoteNamesChange={handleGermanNoteNamesChange}
              />
            </>
          ) : view === 'schedule' ? (
            <>
              <div className="content-intro">
                <div>
                  <h1>Training schedule</h1>
                  <p className="intro-text">
                    Plan a timed session across modes, set options for each mode, and start when
                    you are ready. Pick a template below for a quick start.
                  </p>
                </div>
              </div>
              <SchedulePage
                schedule={schedule}
                sessionRunning={Boolean(session && !session.finished)}
                summary={sessionSummary}
                currentSettings={settings}
                reminderEnabled={settings.dailyReminder}
                reminderTime={settings.reminderTime}
                reminderPermission={reminderPermission}
                onScheduleChange={handleScheduleChange}
                onUseTemplate={handleUseTemplate}
                onStart={handleStartSession}
                onReminderToggle={handleReminderToggle}
                onReminderTimeChange={handleReminderTimeChange}
              />
            </>
          ) : (
            <>
          <div className="content-intro">
            <div>
              <h1>{meta.title}</h1>
              <p className="intro-text">{meta.intro}</p>
            </div>
          </div>

          <div className="workspace">
            <div className="workspace-main">
              {session && !session.finished && activeSessionMode && (
                <section className="session-bar" aria-label="Training session">
                  <div className="session-bar-top">
                    <div className="session-bar-mode">
                      <span className="session-bar-kicker">
                        Training session · {session.schedule.name}
                      </span>
                      <strong>{categoryInfo(activeSessionMode.category).label}</strong>
                      <span className="session-bar-slot">
                        {formatClock(session.slotRemaining)} in this mode
                      </span>
                    </div>
                    <div className="session-bar-total">
                      <span>Time left</span>
                      <strong>{formatClock(session.sessionRemaining)}</strong>
                    </div>
                    <div className="session-bar-actions">
                      <button
                        type="button"
                        className="session-bar-btn"
                        onClick={handleToggleSessionPause}
                      >
                        {session.paused ? (
                          <Play size={13} aria-hidden="true" />
                        ) : (
                          <Pause size={13} aria-hidden="true" />
                        )}
                        {session.paused ? 'Resume' : 'Pause'}
                      </button>
                      <button
                        type="button"
                        className="session-bar-btn"
                        onClick={handleSkipSessionMode}
                      >
                        Skip mode
                      </button>
                      <button
                        type="button"
                        className="session-bar-btn is-end"
                        onClick={handleEndSession}
                      >
                        End
                      </button>
                    </div>
                  </div>
                  <div className="session-bar-progress" aria-hidden="true">
                    <span style={{ width: `${sessionProgress}%` }} />
                  </div>
                  <p className="session-bar-meta">
                    {session.paused ? 'Paused · ' : ''}
                    {session.answered} answered · {session.correct} correct
                    {nextSessionMode
                      ? ` · Next: ${categoryInfo(nextSessionMode.category).label}`
                      : ''}
                  </p>
                </section>
              )}
              <ExerciseCard
                key={question.id}
                question={question}
                selected={selected}
                status={status}
                typedPrefix={typedPrefix ?? (germanBuffer || null)}
                noteInput={settings.noteInput}
                onNoteInputChange={handleNoteInputChange}
                questionView={settings.questionView}
                onQuestionViewChange={handleQuestionViewChange}
                fretboardKeyOnly={settings.fretboardKeyOnly}
                onFretboardKeyOnlyChange={handleFretboardKeyOnlyChange}
                onChordSubmit={handleChordSymbolSubmit}
                refocusChordInput={refocusChordInput}
                onChordInputFocused={() => setRefocusChordInput(false)}
                voicingFeedback={voicingFeedback}
                onGuitarCheck={handleGuitarCheck}
                onLiveRecognized={handleLiveRecognized}
                octaveRequired={settings.noteOctave}
                onOctaveChange={handleNoteOctaveChange}
                showNoteNames={
                  settings.noteInput === 'piano'
                    ? settings.pianoNoteNames
                    : settings.noteInput === 'fretboard'
                      ? settings.fretboardNoteNames
                      : false
                }
                onNoteNamesChange={handleNoteNamesChange}
                maxLedgerLines={settings.maxLedgerLines}
                fretboardStart={settings.fretboardStart}
                fretboardEnd={settings.fretboardEnd}
                onFretboardStartChange={handleFretboardStartChange}
                onFretboardEndChange={handleFretboardEndChange}
                soundOn={soundOn}
                rhythmBpm={settings.rhythmBpm}
                rhythmClick={settings.rhythmClick}
                rhythmSwing={settings.rhythmSwing}
                rhythmTriplets={settings.rhythmTriplets}
                rhythmRests={settings.rhythmRests}
                rhythmTies={settings.rhythmTies}
                onAnswer={handleAnswer}
                onRhythmResult={handleRhythmResult}
                onRhythmRetry={handleRhythmRetry}
                onNext={handleNext}
                onSkip={handleSkip}
                onPlay={handlePlay}
              />

              {settings.category === 'guitar-voicings' && (
                <section className="voicing-guide-embedded" aria-labelledby="voicing-guide-title">
                  <div className="voicing-guide-head">
                    <p className="eyebrow">Voicing reference</p>
                    <h2 id="voicing-guide-title">Voicing guide</h2>
                    <p className="voicing-guide-intro">
                      See how shell, drop 2, drop 3, close voicings and close triads sit on
                      the fretboard. Every dot marks a chord tone: R root, 3 third, 5 fifth
                      and 7 seventh.
                    </p>
                  </div>
                  <VoicingGuidePage germanNoteNames={settings.germanNoteNames} />
                </section>
              )}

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
              progress={{
                answered: stats.answered,
                correct: stats.correct,
                bestStreak: stats.bestStreak,
                missedCount: stats.missed.length,
              }}
              missedLabels={stats.missed.map((id) =>
                weakSpotLabel(
                  settings.category,
                  id,
                  settings.chordSymbolStyle,
                  settings.germanNoteNames,
                )
              )}
              onKeyModeChange={handleKeyModeChange}
              onFixedKeyChange={handleFixedKeyChange}
              onKeyFlavorChange={handleKeyFlavorChange}
              onClearMissed={handleClearMissed}
              onClefChange={handleClefChange}
              onPresetChange={handlePresetChange}
              onToggleInterval={handleToggleInterval}
              onDirectionChange={handleDirectionChange}
              onChordSetChange={handleChordSetChange}
              onChordPoolChange={handleChordPoolChange}
              onGuitarComplexityChange={handleGuitarComplexityChange}
              onGuitarStyleChange={handleGuitarStyleChange}
              onMaxLedgerLinesChange={handleMaxLedgerLinesChange}
              onNoteAccidentalsChange={handleNoteAccidentalsChange}
              onAutoPlayChange={handleAutoPlayChange}
              onRhythmLevelChange={handleRhythmLevelChange}
              onRhythmMeasuresChange={handleRhythmMeasuresChange}
              onRhythmBpmChange={handleRhythmBpmChange}
              onRhythmMeterChange={handleRhythmMeterChange}
              onRhythmClickChange={handleRhythmClickChange}
              onRhythmSwingChange={handleRhythmSwingChange}
              onRhythmDifferentNotesChange={handleRhythmDifferentNotesChange}
              onRhythmTripletsChange={handleRhythmTripletsChange}
              onRhythmRestsChange={handleRhythmRestsChange}
              onRhythmTiesChange={handleRhythmTiesChange}
            />
          </div>
            </>
          )}

          <footer className="legal-footnote">
            <p>
              Piano sound: Salamander Grand Piano by Alexander Holm,{' '}
              <a
                href="https://creativecommons.org/licenses/by/3.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY 3.0
              </a>
              .
            </p>
          </footer>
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
