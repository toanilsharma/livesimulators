import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Zap,
  ArrowRight,
  Terminal,
  Volume2,
  VolumeX,
  Monitor,
  Download,
  Code2,
  Layers,
  FlaskConical,
  CornerDownLeft,
  Sparkles,
  Cpu,
  Sliders,
  Building2,
  Atom
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { ALL_AVAILABLE_SIMULATORS } from '../data/simulators';
import { LABS } from '../config/labs';
import { SimulatorItem } from '../types';
import { MathView } from './MathView';
import { soundEngine } from '../utils/audio';
import { navigateTo } from '../utils/routes';
import { trackSimulatorLaunch } from '../utils/analytics';

interface SearchModalProps {
  isOpen: boolean;
  initialQuery?: string;
  onClose: () => void;
  onSelectSimulator: (sim: SimulatorItem) => void;
}

type PaletteCategory = 'all' | 'simulators' | 'labs' | 'commands';

interface CommandAction {
  id: string;
  command: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  action: () => void;
}

interface DisciplineTheme {
  label: string;
  dotColor: string;
  icon: React.ComponentType<{ className?: string }>;
  lightBadge: string;
  darkBadge: string;
  lightTag: string;
  darkTag: string;
  selectedLight: string;
  selectedDark: string;
}

const DISCIPLINE_THEMES: Record<string, DisciplineTheme> = {
  electrical: {
    label: 'Electrical',
    dotColor: '#06b6d4',
    icon: Zap,
    lightBadge: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    darkBadge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    lightTag: 'bg-cyan-100/80 text-cyan-900 border-cyan-300',
    darkTag: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40',
    selectedLight: 'bg-cyan-50/70 border-cyan-400 shadow-sm',
    selectedDark: 'bg-cyan-950/35 border-cyan-400/60 shadow-[0_0_16px_rgba(6,182,212,0.16)]',
  },
  mechanical: {
    label: 'Mechanical',
    dotColor: '#f59e0b',
    icon: Cpu,
    lightBadge: 'bg-amber-50 text-amber-800 border-amber-200',
    darkBadge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    lightTag: 'bg-amber-100/80 text-amber-900 border-amber-300',
    darkTag: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
    selectedLight: 'bg-amber-50/70 border-amber-400 shadow-sm',
    selectedDark: 'bg-amber-950/35 border-amber-400/60 shadow-[0_0_16px_rgba(245,158,11,0.16)]',
  },
  control: {
    label: 'Control',
    dotColor: '#10b981',
    icon: Sliders,
    lightBadge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    darkBadge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    lightTag: 'bg-emerald-100/80 text-emerald-900 border-emerald-300',
    darkTag: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
    selectedLight: 'bg-emerald-50/70 border-emerald-400 shadow-sm',
    selectedDark: 'bg-emerald-950/35 border-emerald-400/60 shadow-[0_0_16px_rgba(16,185,129,0.16)]',
  },
  civil: {
    label: 'Civil',
    dotColor: '#ec4899',
    icon: Building2,
    lightBadge: 'bg-pink-50 text-pink-800 border-pink-200',
    darkBadge: 'bg-pink-500/15 text-pink-300 border-pink-500/35',
    lightTag: 'bg-pink-100/80 text-pink-900 border-pink-300',
    darkTag: 'bg-pink-500/20 text-pink-200 border-pink-500/40',
    selectedLight: 'bg-pink-50/70 border-pink-400 shadow-sm',
    selectedDark: 'bg-pink-950/35 border-pink-400/60 shadow-[0_0_16px_rgba(236,72,153,0.16)]',
  },
  chemical: {
    label: 'Chemical',
    dotColor: '#8b5cf6',
    icon: FlaskConical,
    lightBadge: 'bg-violet-50 text-violet-800 border-violet-200',
    darkBadge: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    lightTag: 'bg-violet-100/80 text-violet-900 border-violet-300',
    darkTag: 'bg-violet-500/20 text-violet-200 border-violet-500/40',
    selectedLight: 'bg-violet-50/70 border-violet-400 shadow-sm',
    selectedDark: 'bg-violet-950/35 border-violet-400/60 shadow-[0_0_16px_rgba(139,92,246,0.16)]',
  },
  physics: {
    label: 'Physics',
    dotColor: '#0ea5e9',
    icon: Atom,
    lightBadge: 'bg-sky-50 text-sky-800 border-sky-200',
    darkBadge: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    lightTag: 'bg-sky-100/80 text-sky-900 border-sky-300',
    darkTag: 'bg-sky-500/20 text-sky-200 border-sky-500/40',
    selectedLight: 'bg-sky-50/70 border-sky-400 shadow-sm',
    selectedDark: 'bg-sky-950/35 border-sky-400/60 shadow-[0_0_16px_rgba(14,165,233,0.16)]',
  },
};

const FALLBACK_DISC_THEME = DISCIPLINE_THEMES.electrical;

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  initialQuery = '',
  onClose,
  onSelectSimulator,
}) => {
  const { isLight } = useTheme();
  const [query, setQuery] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState<PaletteCategory>('all');
  const [activeDiscipline, setActiveDiscipline] = useState<string>('all');
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
    setSelectedIndex(0);
    setActionFeedback(null);
  }, [initialQuery, isOpen]);

  const commands: CommandAction[] = [
    {
      id: 'cmd-audio',
      command: '/audio',
      title: 'Toggle Audio Synthesizer FX',
      description: soundEngine.getMuted() ? 'Turn ON synthesized relay and arc flash sounds' : 'Mute all physics audio effects',
      icon: soundEngine.getMuted() ? <Volume2 className="w-4 h-4 text-emerald-500" /> : <VolumeX className="w-4 h-4 text-rose-500" />,
      action: () => {
        const nextMuted = soundEngine.toggleMute();
        setActionFeedback(nextMuted ? 'Audio FX Muted' : 'Audio FX Enabled (Unmuted)');
        setTimeout(() => setActionFeedback(null), 2000);
      }
    },
    {
      id: 'cmd-crt',
      command: '/crt',
      title: 'Toggle CRT Phosphor Persistence',
      description: 'Switch scope displays between modern digital and green CRT phosphor trail',
      icon: <Monitor className="w-4 h-4 text-cyan-500" />,
      action: () => {
        const current = localStorage.getItem('livesimulators_crt_mode') === 'true';
        localStorage.setItem('livesimulators_crt_mode', current ? 'false' : 'true');
        window.dispatchEvent(new CustomEvent('livesimulators:crt_change', { detail: { enabled: !current } }));
        setActionFeedback(!current ? 'CRT Phosphor Mode Activated' : 'Digital Vector Mode Activated');
        setTimeout(() => setActionFeedback(null), 2000);
      }
    },
    {
      id: 'cmd-fault',
      command: '/fault',
      title: 'Jump to Industrial Labs Section',
      description: 'Scroll directly to Enterprise Industrial Simulation Suites',
      icon: <Zap className="w-4 h-4 text-amber-500" />,
      action: () => {
        onClose();
        navigateTo('/');
        setTimeout(() => {
          const el = document.getElementById('industrial-labs');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      }
    },
    {
      id: 'cmd-pwa',
      command: '/pwa',
      title: 'Install Offline Desktop App (PWA)',
      description: 'Register offline service worker for standalone app experience',
      icon: <Download className="w-4 h-4 text-blue-500" />,
      action: () => {
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.register('/sw.js').then(() => {
            setActionFeedback('Offline PWA Service Worker Active');
          }).catch(() => {
            setActionFeedback('PWA installation ready via browser address bar');
          });
        }
        setTimeout(() => setActionFeedback(null), 2500);
      }
    },
    {
      id: 'cmd-embed',
      command: '/embed',
      title: 'Open University LMS Embed Guide',
      description: 'Generate iframe snippet for Canvas, Moodle, and Blackboard',
      icon: <Code2 className="w-4 h-4 text-purple-500" />,
      action: () => {
        onClose();
        navigateTo('/simulator/rlc-resonance/');
        setActionFeedback('Opening simulator workbench for embed code...');
      }
    }
  ];

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();
  const isCommandMode = q.startsWith('/') || activeCategory === 'commands';

  const filteredCommands = commands.filter((c) => {
    if (!q || q === '/') return true;
    const cleanQ = q.startsWith('/') ? q.slice(1) : q;
    return (
      c.command.toLowerCase().includes(cleanQ) ||
      c.title.toLowerCase().includes(cleanQ) ||
      c.description.toLowerCase().includes(cleanQ)
    );
  });

  const filteredSimulators = ALL_AVAILABLE_SIMULATORS.filter((s) => {
    if (activeCategory === 'commands' || activeCategory === 'labs') return false;
    if (activeCategory === 'simulators' && activeDiscipline !== 'all' && s.discipline !== activeDiscipline) {
      return false;
    }
    if (!q || isCommandMode) return activeCategory !== 'commands';
    return (
      s.title.toLowerCase().includes(q) ||
      s.tagline.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.governingEquation.toLowerCase().includes(q) ||
      s.discipline.toLowerCase().includes(q) ||
      s.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const filteredLabs = LABS.filter((l) => {
    if (activeCategory === 'commands' || activeCategory === 'simulators') return false;
    if (!q || isCommandMode) return activeCategory === 'all' || activeCategory === 'labs';
    return (
      l.name.toLowerCase().includes(q) ||
      l.tagline.toLowerCase().includes(q) ||
      l.dept.toLowerCase().includes(q) ||
      l.standardBadge.toLowerCase().includes(q)
    );
  });

  const unifiedItems: Array<
    | { type: 'cmd'; item: CommandAction }
    | { type: 'lab'; item: typeof LABS[0] }
    | { type: 'sim'; item: SimulatorItem }
  > = [];

  if (isCommandMode || activeCategory === 'commands') {
    filteredCommands.forEach((c) => unifiedItems.push({ type: 'cmd', item: c }));
  }

  if (!isCommandMode || activeCategory === 'all') {
    if (activeCategory === 'all' || activeCategory === 'labs') {
      filteredLabs.forEach((l) => unifiedItems.push({ type: 'lab', item: l }));
    }
    if (activeCategory === 'all' || activeCategory === 'simulators') {
      filteredSimulators.forEach((s) => unifiedItems.push({ type: 'sim', item: s }));
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, unifiedItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + unifiedItems.length) % Math.max(1, unifiedItems.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const current = unifiedItems[selectedIndex];
      if (current) {
        if (current.type === 'cmd') {
          current.item.action();
        } else if (current.type === 'lab') {
          onClose();
          navigateTo(current.item.url);
        } else {
          trackSimulatorLaunch(current.item.title);
          onSelectSimulator(current.item);
          onClose();
        }
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const tabBaseCls = isLight
    ? 'text-slate-600 hover:text-slate-950 hover:bg-slate-200/70 border border-transparent'
    : 'text-slate-400 hover:text-white hover:bg-white/[0.06] border border-transparent';

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-start justify-center pt-8 sm:pt-16 p-3 sm:p-4 backdrop-blur-md overflow-y-auto ${
        isLight ? 'bg-slate-900/45' : 'bg-slate-950/80'
      }`}
      onClick={onClose}
    >
      <div
        className={`w-full max-w-2xl max-h-[85dvh] rounded-2xl border shadow-2xl overflow-hidden flex flex-col font-sans animate-in fade-in zoom-in-95 duration-150 ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900 shadow-slate-900/20'
            : 'bg-[#070b14] border-slate-700/90 text-slate-100 shadow-[0_24px_70px_rgba(0,0,0,0.85)]'
        }`}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Command Search Input Header */}
        <div
          className={`p-3.5 sm:p-4 border-b flex items-center gap-3 ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#04070e] border-slate-800'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
              isCommandMode
                ? isLight
                  ? 'bg-amber-50 border-amber-300 text-amber-600'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : isLight
                  ? 'bg-sky-50 border-sky-200 text-sky-600'
                  : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400'
            }`}
          >
            {isCommandMode ? <Terminal className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </div>
          <input
            type="text"
            placeholder={`Search ${ALL_AVAILABLE_SIMULATORS.length} simulators, ${LABS.length} labs, or type / for commands...`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            autoFocus
            className={`w-full bg-transparent text-sm focus:outline-none ${
              isLight ? 'text-slate-900 placeholder-slate-400' : 'text-white placeholder-slate-500'
            }`}
            id="modal-search-input"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); setSelectedIndex(0); }}
              className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                isLight ? 'text-slate-500 hover:bg-slate-200' : 'text-slate-400 hover:bg-white/10'
              }`}
            >
              Clear
            </button>
          )}
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              isLight ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-200' : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feedback Ribbon */}
        {actionFeedback && (
          <div
            className={`px-4 py-2 border-b text-xs font-mono flex items-center gap-2 ${
              isLight
                ? 'bg-sky-50 border-sky-200 text-sky-800'
                : 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{actionFeedback}</span>
          </div>
        )}

        {/* Section Tabs Strip */}
        <div
          className={`px-3 py-2 border-b flex items-center gap-1.5 text-xs overflow-x-auto ${
            isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-[#050811] border-slate-800/80'
          }`}
        >
          <button
            type="button"
            onClick={() => { setActiveCategory('all'); setSelectedIndex(0); }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all shrink-0 ${
              activeCategory === 'all' && !q.startsWith('/')
                ? isLight
                  ? 'bg-slate-900 text-white border border-slate-900'
                  : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                : tabBaseCls
            }`}
          >
            All Items
          </button>

          <button
            type="button"
            onClick={() => { setActiveCategory('commands'); setSelectedIndex(0); setQuery('/'); }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all shrink-0 ${
              activeCategory === 'commands' || q.startsWith('/')
                ? isLight
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                : tabBaseCls
            }`}
          >
            <Terminal className="w-3 h-3 text-amber-500" />
            <span>Commands (/)</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveCategory('labs'); setSelectedIndex(0); if (q.startsWith('/')) setQuery(''); }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all shrink-0 ${
              activeCategory === 'labs'
                ? isLight
                  ? 'bg-purple-100 text-purple-900 border border-purple-300'
                  : 'bg-purple-500/20 text-purple-200 border border-purple-400/40'
                : tabBaseCls
            }`}
          >
            <FlaskConical className="w-3 h-3 text-purple-500" />
            <span>Industrial Labs ({LABS.length})</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveCategory('simulators'); setSelectedIndex(0); if (q.startsWith('/')) setQuery(''); }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all shrink-0 ${
              activeCategory === 'simulators'
                ? isLight
                  ? 'bg-sky-100 text-sky-900 border border-sky-300'
                  : 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                : tabBaseCls
            }`}
          >
            <Layers className="w-3 h-3 text-sky-500" />
            <span>Simulators ({ALL_AVAILABLE_SIMULATORS.length})</span>
          </button>
        </div>

        {/* Discipline Quick-Filter Chips (shown when browsing Simulators) */}
        {activeCategory === 'simulators' && (
          <div
            className={`px-3 py-2 border-b flex items-center gap-1.5 overflow-x-auto ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#070b14] border-slate-800/80'
            }`}
          >
            <button
              type="button"
              onClick={() => { setActiveDiscipline('all'); setSelectedIndex(0); }}
              className={`px-2 py-0.5 rounded-md text-[11px] font-mono border transition-colors shrink-0 ${
                activeDiscipline === 'all'
                  ? isLight
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white/15 text-white border-white/25'
                  : isLight
                    ? 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    : 'bg-white/[0.03] text-slate-400 border-white/[0.08] hover:text-white'
              }`}
            >
              All Disciplines
            </button>
            {Object.entries(DISCIPLINE_THEMES).map(([id, theme]) => (
              <button
                key={id}
                type="button"
                onClick={() => { setActiveDiscipline(id); setSelectedIndex(0); }}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono border transition-colors shrink-0 ${
                  activeDiscipline === id
                    ? isLight
                      ? theme.lightTag
                      : theme.darkTag
                    : isLight
                      ? 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      : 'bg-white/[0.03] text-slate-300 border-white/[0.08] hover:bg-white/[0.08]'
                }`}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: theme.dotColor }} />
                <span>{theme.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Unified Results List */}
        <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {unifiedItems.length === 0 ? (
            <div className={`p-8 text-center text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              No matching commands or models found for &quot;{query}&quot;. Try &quot;/audio&quot;, &quot;/crt&quot;, &quot;RLC&quot;, or &quot;UPS&quot;.
            </div>
          ) : (
            unifiedItems.map((entry, idx) => {
              const isSelected = idx === selectedIndex;

              if (entry.type === 'cmd') {
                const cmd = entry.item;
                return (
                  <button
                    key={cmd.id}
                    onClick={() => cmd.action()}
                    className={`w-full p-3 rounded-xl text-left transition-all flex items-center justify-between group border border-l-4 ${
                      isSelected
                        ? isLight
                          ? 'bg-amber-50/70 border-amber-300 border-l-amber-500 shadow-sm'
                          : 'bg-amber-950/30 border-amber-500/40 border-l-amber-400'
                        : isLight
                          ? 'bg-white hover:bg-slate-50 border-slate-200 border-l-amber-400'
                          : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/[0.07] border-l-amber-500/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 pr-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                          isLight ? 'bg-amber-50 border-amber-200' : 'bg-amber-500/15 border-amber-500/30'
                        }`}
                      >
                        {cmd.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`font-semibold text-xs ${isLight ? 'text-slate-900' : 'text-white'}`}>
                            {cmd.title}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                              isLight
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                            }`}
                          >
                            {cmd.command}
                          </span>
                        </div>
                        <p className={`text-[11px] line-clamp-1 mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          {cmd.description}
                        </p>
                      </div>
                    </div>
                    <div className={`flex items-center gap-1 text-xs font-mono shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-400'} opacity-0 group-hover:opacity-100 transition-opacity`}>
                      <span>Run</span>
                      <CornerDownLeft className="w-3.5 h-3.5" />
                    </div>
                  </button>
                );
              }

              if (entry.type === 'lab') {
                const lab = entry.item;
                return (
                  <button
                    key={lab.id}
                    onClick={() => {
                      onClose();
                      navigateTo(lab.url);
                    }}
                    style={{ borderLeftColor: lab.accent }}
                    className={`w-full p-3 rounded-xl text-left transition-all flex items-center justify-between group border border-l-4 ${
                      isSelected
                        ? isLight
                          ? 'bg-purple-50/70 border-purple-300 shadow-sm'
                          : 'bg-purple-950/30 border-purple-500/45'
                        : isLight
                          ? 'bg-white hover:bg-slate-50 border-slate-200'
                          : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center gap-3 pr-3 min-w-0">
                      <div
                        className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${lab.accent}18`,
                          borderColor: `${lab.accent}45`,
                          color: lab.accent,
                        }}
                      >
                        <FlaskConical className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`font-semibold text-xs sm:text-sm ${isLight ? 'text-slate-900' : 'text-white'}`}>
                            {lab.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${
                              isLight
                                ? 'bg-purple-100 text-purple-900 border-purple-300'
                                : 'bg-purple-500/20 text-purple-200 border-purple-400/40'
                            }`}
                          >
                            PRO SUITE • {lab.modules} MODS
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                              isLight
                                ? 'bg-slate-100 text-slate-700 border-slate-200'
                                : 'bg-white/[0.05] text-slate-300 border-white/[0.1]'
                            }`}
                          >
                            {lab.standardBadge}
                          </span>
                        </div>
                        <p className={`text-xs line-clamp-1 mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          {lab.tagline}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${isLight ? 'text-slate-400 group-hover:text-purple-700' : 'text-slate-500 group-hover:text-purple-300'}`} />
                  </button>
                );
              }

              // Simulator item (Color-coded by engineering discipline)
              const sim = entry.item;
              const dTheme = DISCIPLINE_THEMES[sim.discipline] || FALLBACK_DISC_THEME;
              const DeptIcon = dTheme.icon;

              return (
                <button
                  key={sim.id}
                  onClick={() => {
                    trackSimulatorLaunch(sim.title);
                    onSelectSimulator(sim);
                    onClose();
                  }}
                  style={{ borderLeftColor: dTheme.dotColor }}
                  className={`w-full p-3 rounded-xl text-left transition-all flex items-center justify-between group border border-l-4 ${
                    isSelected
                      ? isLight
                        ? dTheme.selectedLight
                        : dTheme.selectedDark
                      : isLight
                        ? 'bg-white hover:bg-slate-50 border-slate-200'
                        : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/[0.07]'
                  }`}
                >
                  <div className="flex items-start gap-3 pr-4 min-w-0">
                    <div
                      className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: `${dTheme.dotColor}18`,
                        borderColor: `${dTheme.dotColor}45`,
                        color: dTheme.dotColor,
                      }}
                    >
                      <DeptIcon className="w-4 h-4" />
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-display text-xs sm:text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          {sim.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${
                            isLight ? dTheme.lightTag : dTheme.darkTag
                          }`}
                        >
                          {dTheme.label}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-medium border ${
                            isLight
                              ? 'bg-slate-100 text-slate-700 border-slate-200'
                              : 'bg-white/[0.05] text-slate-300 border-white/[0.1]'
                          }`}
                        >
                          {sim.difficulty}
                        </span>
                      </div>
                      <p className={`text-xs line-clamp-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                        {sim.tagline}
                      </p>
                      <div className={`text-[11px] truncate ${isLight ? 'text-slate-800' : 'text-cyan-300/90'}`}>
                        <MathView math={sim.governingEquation} />
                      </div>
                    </div>
                  </div>

                  <div
                    className={`p-1.5 rounded-lg transition-all shrink-0 ${
                      isLight
                        ? 'bg-slate-100 text-slate-500 group-hover:bg-slate-900 group-hover:text-white'
                        : 'bg-white/[0.06] text-slate-400 group-hover:bg-cyan-400 group-hover:text-slate-950'
                    }`}
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer with Keyboard Hotkey Shortcuts */}
        <div
          className={`px-4 py-2.5 border-t text-[11px] font-mono flex items-center justify-between ${
            isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-[#04070e] border-slate-800 text-slate-400'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className={`px-1.5 py-0.5 rounded border text-[10px] ${isLight ? 'bg-white border-slate-300 text-slate-700' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>↑↓</kbd>
              <span>Navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className={`px-1.5 py-0.5 rounded border text-[10px] ${isLight ? 'bg-white border-slate-300 text-slate-700' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>↵</kbd>
              <span>Select</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className={`px-1.5 py-0.5 rounded border text-[10px] ${isLight ? 'bg-white border-slate-300 text-slate-700' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>ESC</kbd>
              <span>Close</span>
            </span>
          </div>
          <div>
            {unifiedItems.length} {unifiedItems.length === 1 ? 'result' : 'results'}
          </div>
        </div>
      </div>
    </div>
  );
};
