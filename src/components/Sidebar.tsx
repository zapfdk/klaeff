import {
  AudioLines,
  BookOpen,
  CalendarClock,
  Eye,
  Guitar,
  KeyRound,
  Layers,
  Lightbulb,
  SlidersHorizontal,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import { CATEGORIES, categoryInfo } from '../music/exercises';
import type { CategoryId } from '../music/theory';

interface SidebarProps {
  activeCategory: CategoryId;
  scheduleActive: boolean;
  settingsActive: boolean;
  guideActive: boolean;
  onCategoryChange: (category: CategoryId) => void;
  onScheduleClick: () => void;
  onSettingsClick: () => void;
  onGuideClick: () => void;
}

const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  intervals: AudioLines,
  'note-reading': Eye,
  chords: Layers,
  'guitar-voicings': Guitar,
  rhythm: Timer,
  'key-signatures': KeyRound,
};

export function Sidebar({
  activeCategory,
  scheduleActive,
  settingsActive,
  guideActive,
  onCategoryChange,
  onScheduleClick,
  onSettingsClick,
  onGuideClick,
}: SidebarProps) {
  const tip = categoryInfo(activeCategory).tip;

  return (
    <aside className="sidebar">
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
          <div className="brand-sub">Sight reading studio</div>
        </div>
      </div>

      <nav className="nav" aria-label="Training categories">
        <p className="nav-label">Training</p>
        {CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICONS[category.id];
          const active =
            !scheduleActive && !settingsActive && !guideActive && category.id === activeCategory;
          return (
            <button
              key={category.id}
              type="button"
              className={`nav-item ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onCategoryChange(category.id)}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{category.label}</span>
            </button>
          );
        })}
      </nav>

      <nav className="nav" aria-label="Plan and settings">
        <p className="nav-label">Plan</p>
        <button
          type="button"
          className={`nav-item ${scheduleActive ? 'is-active' : ''}`}
          aria-current={scheduleActive ? 'page' : undefined}
          onClick={onScheduleClick}
        >
          <CalendarClock size={18} aria-hidden="true" />
          <span>Schedule</span>
        </button>
        <button
          type="button"
          className={`nav-item ${settingsActive ? 'is-active' : ''}`}
          aria-current={settingsActive ? 'page' : undefined}
          onClick={onSettingsClick}
        >
          <SlidersHorizontal size={18} aria-hidden="true" />
          <span>Global settings</span>
        </button>
      </nav>

      <nav className="nav" aria-label="Help">
        <p className="nav-label">Help</p>
        <button
          type="button"
          className={`nav-item ${guideActive ? 'is-active' : ''}`}
          aria-current={guideActive ? 'page' : undefined}
          onClick={onGuideClick}
        >
          <BookOpen size={18} aria-hidden="true" />
          <span>Voicing guide</span>
        </button>
      </nav>

      <div className="sidebar-spacer" />

      <div className="tip-card">
        <div className="tip-icon" aria-hidden="true">
          <Lightbulb size={16} />
        </div>
        <p className="tip-label">Practice tip</p>
        <p className="tip-text">{tip}</p>
      </div>

      <p className="sidebar-credit">
        Piano sound: Salamander Grand Piano by Alexander Holm, CC BY 3.0
      </p>
    </aside>
  );
}
