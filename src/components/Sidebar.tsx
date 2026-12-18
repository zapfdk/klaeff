import {
  AudioLines,
  Eye,
  KeyRound,
  Layers,
  Lightbulb,
  Timer,
  type LucideIcon,
} from 'lucide-react';

interface SidebarProps {
  onSoonClick: (label: string) => void;
}

const UPCOMING: { label: string; icon: LucideIcon }[] = [
  { label: 'Note reading', icon: Eye },
  { label: 'Chords', icon: Layers },
  { label: 'Rhythm', icon: Timer },
  { label: 'Key signatures', icon: KeyRound },
];

export function Sidebar({ onSoonClick }: SidebarProps) {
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
        <button type="button" className="nav-item is-active" aria-current="page">
          <AudioLines size={18} aria-hidden="true" />
          <span>Intervals</span>
        </button>
        {UPCOMING.map(({ label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            className="nav-item"
            onClick={() => onSoonClick(label)}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
            <span className="soon-badge">Soon</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-spacer" />

      <div className="tip-card">
        <div className="tip-icon" aria-hidden="true">
          <Lightbulb size={16} />
        </div>
        <p className="tip-label">Practice tip</p>
        <p className="tip-text">
          Find the lower note first. Then count the steps up to the upper note.
        </p>
      </div>

      <p className="sidebar-foot">No account. No server. Just practice.</p>
    </aside>
  );
}
