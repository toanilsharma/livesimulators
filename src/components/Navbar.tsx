import React, { useState, useEffect, useRef } from 'react';
import {
  Activity,
  Search,
  Menu,
  X,
  ArrowRight,
  ArrowUp,
  Sliders,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  FlaskConical,
  Volume2,
  VolumeX,
  Zap,
  Cpu,
  Building2,
  Atom,
  Sun,
  Moon,
  GraduationCap,
  Layers
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { LABS, trackLabLaunch } from '../config/labs';
import { navigateTo } from '../utils/routes';
import { soundEngine } from '../utils/audio';
import { trackSimulatorOpen, trackSimulatorLaunch } from '../utils/analytics';
import {
  FEATURED_ELECTRICAL_SIMULATORS,
  FEATURED_MECHANICAL_SIMULATORS,
  FEATURED_INSTRUMENTATION_SIMULATORS,
  FEATURED_CIVIL_SIMULATORS,
  FEATURED_CHEMICAL_SIMULATORS,
  FEATURED_SEMICONDUCTOR_SIMULATORS
} from '../data/simulators';
import { SimulatorItem } from '../types';

interface NavbarProps {
  onOpenSearch: () => void;
  onQuickLaunch: () => void;
  onSelectDiscipline: (disciplineId: string) => void;
  onLaunchSimulator?: (simulatorId: string) => void;
  onGoHome?: () => void;
  onNavigateToAbout?: () => void;
  onNavigateToContact?: () => void;
}

interface NavDepartment {
  id: string;
  label: string;
  fullName: string;
  code: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
  simulators: SimulatorItem[];
}

const ALL_NAV_DEPARTMENTS: NavDepartment[] = [
  {
    id: 'electrical',
    label: 'Electrical',
    fullName: 'Electrical & Electronic Systems',
    code: 'EE-200',
    icon: Zap,
    accentColor: '#06b6d4',
    simulators: FEATURED_ELECTRICAL_SIMULATORS,
  },
  {
    id: 'mechanical',
    label: 'Mechanical',
    fullName: 'Mechanical & Thermal Dynamics',
    code: 'ME-400',
    icon: Cpu,
    accentColor: '#f59e0b',
    simulators: FEATURED_MECHANICAL_SIMULATORS,
  },
  {
    id: 'control',
    label: 'Instrumentation',
    fullName: 'Control Systems & Robotics',
    code: 'CS-300',
    icon: Sliders,
    accentColor: '#10b981',
    simulators: FEATURED_INSTRUMENTATION_SIMULATORS,
  },
  {
    id: 'civil',
    label: 'Civil',
    fullName: 'Civil & Structural Mechanics',
    code: 'CE-320',
    icon: Building2,
    accentColor: '#ec4899',
    simulators: FEATURED_CIVIL_SIMULATORS,
  },
  {
    id: 'chemical',
    label: 'Chemical',
    fullName: 'Chemical & Process Engineering',
    code: 'CH-250',
    icon: FlaskConical,
    accentColor: '#8b5cf6',
    simulators: FEATURED_CHEMICAL_SIMULATORS,
  },
  {
    id: 'physics',
    label: 'Semiconductor',
    fullName: 'Quantum & Semiconductor Physics',
    code: 'PH-500',
    icon: Atom,
    accentColor: '#38bdf8',
    simulators: FEATURED_SEMICONDUCTOR_SIMULATORS,
  },
];

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSearch,
  onSelectDiscipline,
  onLaunchSimulator,
  onGoHome,
  onNavigateToAbout,
  onNavigateToContact,
}) => {
  const { isLight, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileDept, setExpandedMobileDept] = useState<string | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [hoveredDeptId, setHoveredDeptId] = useState<string>('electrical');
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(() => soundEngine.getMuted());
  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  const [headerHidden, setHeaderHidden] = useState<boolean>(false);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false);
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastScrollYRef = useRef<number>(0);

  const handleMouseEnter = (dropdownId: string) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setActiveDropdown(dropdownId);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 180);
  };

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 16);
      setShowBackToTop(y > 500);

      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0);

      if (y <= 80 || activeDropdown || mobileMenuOpen) {
        setHeaderHidden(false);
      } else if (y > lastScrollYRef.current + 6) {
        setHeaderHidden(true);
      } else if (y < lastScrollYRef.current - 4) {
        setHeaderHidden(false);
      }
      lastScrollYRef.current = y;
    };
    const onPathChange = () => setCurrentPath(window.location.pathname);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('popstate', onPathChange);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onPathChange);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [activeDropdown, mobileMenuOpen]);

  useEffect(() => {
    const handleAudioChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ isMuted: boolean }>;
      if (customEvent.detail) {
        setIsAudioMuted(customEvent.detail.isMuted);
      }
    };
    window.addEventListener('livesimulators:audio_change', handleAudioChange);
    return () => window.removeEventListener('livesimulators:audio_change', handleAudioChange);
  }, []);

  const handleToggleAudio = () => {
    const nextMuted = soundEngine.toggleMute();
    setIsAudioMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.playRelayClick();
    }
  };

  const handleGoHome = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setActiveDropdown(null);
    setMobileMenuOpen(false);
    setCurrentPath('/');
    if (onGoHome) {
      onGoHome();
    }
  };

  const scrollToSection = (id: string) => {
    setActiveDropdown(null);
    setMobileMenuOpen(false);
    if (onGoHome) onGoHome();
    setTimeout(() => {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  const handleDisciplineNav = (disciplineId: string) => {
    setActiveDropdown(null);
    setMobileMenuOpen(false);
    soundEngine.playRelayClick();
    setCurrentPath(`/department/${disciplineId}/`);
    onSelectDiscipline(disciplineId);
  };

  const handleSimulatorClick = (simulatorId: string, disciplineId: string, simulatorTitle?: string) => {
    setActiveDropdown(null);
    setMobileMenuOpen(false);
    soundEngine.playRelayClick();
    trackSimulatorOpen(disciplineId, simulatorId);
    if (simulatorTitle) {
      trackSimulatorLaunch(simulatorTitle);
    }
    setCurrentPath(`/simulator/${simulatorId}/`);
    if (onLaunchSimulator) {
      onLaunchSimulator(simulatorId);
    } else {
      navigateTo(`/simulator/${simulatorId}/`);
    }
  };

  const toggleMobileDept = (deptId: string) => {
    soundEngine.playRelayClick();
    setExpandedMobileDept((prev) => (prev === deptId ? null : deptId));
  };

  const activeDept = ALL_NAV_DEPARTMENTS.find((d) => d.id === hoveredDeptId) || ALL_NAV_DEPARTMENTS[0];
  const ActiveDeptIcon = activeDept.icon;

  const isSimRoute = currentPath.startsWith('/department') || currentPath.startsWith('/simulator');
  const isLabRoute = currentPath.startsWith('/lab');
  const isAboutRoute = currentPath.startsWith('/about') || currentPath.startsWith('/comparison');
  const isContactRoute = currentPath.startsWith('/contact');

  const navLinkBase = isLight
    ? 'text-slate-600 hover:text-slate-950 hover:bg-slate-900/5'
    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]';

  const navLinkActive = isLight
    ? 'text-slate-950 bg-slate-900/[0.07] font-semibold'
    : 'text-white bg-white/[0.09] font-semibold';

  return (
    <>
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-200 ${
        headerHidden ? '-translate-y-full' : 'translate-y-0'
      } ${
        isLight
          ? isScrolled
            ? 'bg-white/95 backdrop-blur-2xl shadow-[0_1px_0_rgba(15,23,42,0.08),0_10px_30px_-12px_rgba(15,23,42,0.12)]'
            : 'bg-white/80 backdrop-blur-xl'
          : isScrolled
            ? 'bg-[#03060c]/95 backdrop-blur-2xl shadow-[0_1px_0_rgba(255,255,255,0.04),0_14px_34px_-12px_rgba(0,0,0,0.85)]'
            : 'bg-[#04070e]/80 backdrop-blur-xl'
      }`}
    >
      {/* Main Command Instrument Bar */}
      <div className="w-full max-w-[1720px] 2xl:max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 h-14 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <a
          href="/"
          onClick={handleGoHome}
          className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 rounded-lg shrink-0"
          id="brand-logo"
        >
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all ${
              isLight
                ? 'bg-slate-900 border-slate-800 text-cyan-400 group-hover:bg-slate-800'
                : 'bg-[#0a1220] border-cyan-500/35 text-cyan-400 group-hover:border-cyan-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
            }`}
          >
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex flex-col leading-none">
            <span
              className={`font-display text-base sm:text-[17px] font-extrabold tracking-tight flex items-center gap-1 ${
                isLight ? 'text-slate-950' : 'text-white'
              }`}
            >
              LIVE<span className={isLight ? 'text-sky-600' : 'text-cyan-400'}>SIMULATORS</span>
            </span>
            <span
              className={`hidden sm:block text-[10px] font-mono tracking-[0.16em] uppercase mt-0.5 ${
                isLight ? 'text-slate-500' : 'text-slate-500'
              }`}
            >
              First-Principles Lab
            </span>
          </div>
        </a>

        {/* Center Desktop Navigation (4 Clean Anchors) */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
          {/* 1. Unified Simulators Mega-Menu */}
          <div
            className="relative"
            onMouseEnter={() => handleMouseEnter('simulators')}
            onMouseLeave={handleMouseLeave}
          >
            <a
              href="/#engineering-departments"
              onClick={(e) => {
                e.preventDefault();
                setActiveDropdown(activeDropdown === 'simulators' ? null : 'simulators');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                activeDropdown === 'simulators' || isSimRoute ? navLinkActive : navLinkBase
              }`}
              id="nav-home"
              aria-expanded={activeDropdown === 'simulators'}
              aria-haspopup="true"
            >
              <Layers className={`w-3.5 h-3.5 ${isLight ? 'text-sky-600' : 'text-cyan-400'}`} />
              <span>Simulators</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                  isLight ? 'bg-slate-200/80 text-slate-700' : 'bg-white/[0.07] text-slate-300'
                }`}
              >
                52
              </span>
              <ChevronDown
                className={`w-3 h-3 transition-transform duration-150 ${
                  activeDropdown === 'simulators' ? 'rotate-180' : 'opacity-60'
                }`}
              />
            </a>

            {activeDropdown === 'simulators' && (
              <div
                className="absolute left-0 top-full pt-2.5 z-50 animate-in fade-in zoom-in-95 duration-150"
                onMouseEnter={() => handleMouseEnter('simulators')}
                onMouseLeave={handleMouseLeave}
              >
                <div
                  className={`w-[720px] max-w-[calc(100vw-32px)] rounded-2xl border shadow-2xl overflow-hidden grid grid-cols-12 backdrop-blur-2xl ${
                    isLight
                      ? 'bg-white/95 border-slate-200 shadow-slate-900/15'
                      : 'bg-[#070b14]/98 border-slate-800 shadow-[0_24px_60px_rgba(0,0,0,0.85)]'
                  }`}
                >
                  {/* Left Rail: 6 Disciplines */}
                  <div
                    className={`col-span-5 p-2.5 border-r space-y-1 ${
                      isLight ? 'bg-slate-50/90 border-slate-200' : 'bg-[#04070e]/90 border-slate-800/80'
                    }`}
                  >
                    <div
                      className={`px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.14em] ${
                        isLight ? 'text-slate-500' : 'text-slate-500'
                      }`}
                    >
                      Engineering Disciplines
                    </div>
                    {ALL_NAV_DEPARTMENTS.map((dept) => {
                      const DeptIcon = dept.icon;
                      const isSelected = hoveredDeptId === dept.id;
                      return (
                        <a
                          key={dept.id}
                          href={`/department/${dept.id}/`}
                          id={`nav-${dept.id}`}
                          onMouseEnter={() => setHoveredDeptId(dept.id)}
                          onClick={(e) => {
                            e.preventDefault();
                            handleDisciplineNav(dept.id);
                          }}
                          className={`flex items-center justify-between px-2.5 py-2 rounded-xl transition-all group ${
                            isSelected
                              ? isLight
                                ? 'bg-white shadow-sm border border-slate-200 text-slate-950'
                                : 'bg-white/[0.07] border border-white/[0.08] text-white'
                              : isLight
                                ? 'border border-transparent text-slate-600 hover:bg-white/60'
                                : 'border border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-7 h-7 rounded-lg flex items-center justify-center border shrink-0"
                              style={{
                                backgroundColor: `${dept.accentColor}15`,
                                borderColor: `${dept.accentColor}35`,
                                color: dept.accentColor,
                              }}
                            >
                              <DeptIcon className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{dept.label}</div>
                              <div className="text-[10px] font-mono text-slate-500">{dept.code}</div>
                            </div>
                          </div>
                          <ChevronRight
                            className={`w-3.5 h-3.5 transition-transform ${
                              isSelected ? 'translate-x-0.5 opacity-90' : 'opacity-30'
                            }`}
                          />
                        </a>
                      );
                    })}
                  </div>

                  {/* Right Rail: Featured Simulators for Active Discipline */}
                  <div className="col-span-7 p-3.5 flex flex-col justify-between">
                    <div>
                      <div
                        className={`flex items-center justify-between pb-2.5 mb-2.5 border-b ${
                          isLight ? 'border-slate-200' : 'border-slate-800/80'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <ActiveDeptIcon className="w-4 h-4" />
                          <span className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                            {activeDept.fullName}
                          </span>
                        </div>
                        <a
                          href={`/department/${activeDept.id}/`}
                          onClick={(e) => {
                            e.preventDefault();
                            handleDisciplineNav(activeDept.id);
                          }}
                          className={`text-[11px] font-mono flex items-center gap-1 ${
                            isLight ? 'text-sky-600 hover:text-sky-700' : 'text-cyan-400 hover:text-cyan-300'
                          }`}
                        >
                          <span>All {activeDept.label}</span>
                          <ArrowRight className="w-3 h-3" />
                        </a>
                      </div>

                      {activeDept.id === 'mechanical' && (
                        <a
                          href="https://mech.livesimulators.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`mb-2.5 flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                            isLight
                              ? 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100/80'
                              : 'bg-amber-500/10 border-amber-500/35 text-amber-200 hover:bg-amber-500/15'
                          }`}
                        >
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                            <span>Mechanical Digital Twins (API / ASME)</span>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                        </a>
                      )}

                      <div className="grid grid-cols-1 gap-1.5 max-h-[270px] overflow-y-auto pr-1">
                        {activeDept.simulators.slice(0, 6).map((sim) => (
                          <a
                            key={sim.id}
                            href={`/simulator/${sim.id}/`}
                            onClick={(e) => {
                              e.preventDefault();
                              handleSimulatorClick(sim.id, sim.discipline, sim.title);
                            }}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all group ${
                              isLight
                                ? 'bg-slate-50/70 hover:bg-slate-100 border-slate-200/70 text-slate-800'
                                : 'bg-white/[0.02] hover:bg-white/[0.06] border-white/[0.05] hover:border-white/[0.12] text-slate-200'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{sim.title}</div>
                              <div className="text-[11px] text-slate-500 truncate">{sim.tagline}</div>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>

                    <div
                      className={`mt-3 pt-2.5 border-t space-y-2 ${
                        isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800/80 text-slate-500'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-mono uppercase tracking-wider mr-1">Popular:</span>
                        {[
                          { id: 'rlc-resonance', label: 'RLC Circuit', disc: 'electrical' },
                          { id: 'pid-tuning', label: 'PID Tuning', disc: 'control' },
                          { id: 'solar-pv', label: 'Solar PV', disc: 'electrical' },
                          { id: 'beam-bending', label: 'Beam Bending', disc: 'civil' },
                        ].map((q) => (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => handleSimulatorClick(q.id, q.disc, q.label)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono border transition-colors ${
                              isLight
                                ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                                : 'bg-white/[0.04] hover:bg-white/[0.1] border-white/[0.08] text-slate-300'
                            }`}
                          >
                            {q.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span>52 Interactive Simulators • Zero Install</span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveDropdown(null);
                            onOpenSearch();
                          }}
                          className={isLight ? 'text-sky-600 hover:underline' : 'text-cyan-400 hover:underline'}
                        >
                          Search All 52 →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. Industrial Labs Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => handleMouseEnter('labs')}
            onMouseLeave={handleMouseLeave}
          >
            <button
              onClick={() => setActiveDropdown(activeDropdown === 'labs' ? null : 'labs')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                activeDropdown === 'labs' || isLabRoute ? navLinkActive : navLinkBase
              }`}
              id="nav-labs-dropdown-btn"
              aria-expanded={activeDropdown === 'labs'}
              aria-haspopup="true"
            >
              <FlaskConical className={`w-3.5 h-3.5 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
              <span>Industrial Labs</span>
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-bold tracking-wider ${
                  isLight
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                }`}
              >
                PRO
              </span>
              <ChevronDown
                className={`w-3 h-3 transition-transform duration-150 ${
                  activeDropdown === 'labs' ? 'rotate-180' : 'opacity-60'
                }`}
              />
            </button>

            {activeDropdown === 'labs' && (
              <div
                className="absolute left-0 top-full pt-2.5 z-50 animate-in fade-in zoom-in-95 duration-150"
                onMouseEnter={() => handleMouseEnter('labs')}
                onMouseLeave={handleMouseLeave}
              >
                <div
                  className={`w-80 rounded-2xl border shadow-2xl p-2 backdrop-blur-2xl ${
                    isLight
                      ? 'bg-white/95 border-slate-200 shadow-slate-900/15'
                      : 'bg-[#070b14]/98 border-slate-800 shadow-[0_24px_60px_rgba(0,0,0,0.85)]'
                  }`}
                >
                  <div
                    className={`text-[10px] font-mono uppercase tracking-[0.14em] px-3 py-1.5 border-b mb-1.5 flex items-center justify-between ${
                      isLight ? 'text-slate-500 border-slate-200' : 'text-slate-400 border-slate-800'
                    }`}
                  >
                    <span>Standards-Calibrated Suites</span>
                    <span>{LABS.length} Labs</span>
                  </div>
                  <div className="space-y-1">
                    {LABS.map((lab) => (
                      <a
                        key={lab.id}
                        href={lab.url}
                        target={lab.external ? '_blank' : undefined}
                        rel={lab.external ? 'noopener noreferrer' : undefined}
                        onClick={(e) => {
                          setActiveDropdown(null);
                          trackLabLaunch(lab.id, 'navbar_dropdown');
                          if (!lab.external) {
                            e.preventDefault();
                            navigateTo(lab.url);
                          }
                        }}
                        className={`block p-2.5 rounded-xl border border-transparent transition-colors group ${
                          isLight
                            ? 'hover:bg-slate-100 hover:border-slate-200'
                            : 'hover:bg-white/[0.05] hover:border-white/[0.08]'
                        }`}
                      >
                        <div
                          className={`flex items-center justify-between text-xs font-semibold ${
                            isLight ? 'text-slate-900' : 'text-slate-100 group-hover:text-white'
                          }`}
                        >
                          <span>{lab.name}</span>
                          {lab.external ? (
                            <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-cyan-400" />
                          ) : (
                            <ArrowRight className="w-3 h-3 text-slate-500 group-hover:text-cyan-400" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{lab.tagline}</div>
                        <div className="flex items-center gap-2 mt-1.5 text-[10px] font-mono">
                          <span
                            className="px-1.5 py-0.2 rounded font-semibold"
                            style={{ backgroundColor: `${lab.accent}20`, color: lab.accent }}
                          >
                            {lab.modules} Modules
                          </span>
                          <span className="text-slate-500 capitalize">{lab.dept}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. For Professors */}
          <a
            href="/for-professors.html"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${navLinkBase}`}
            id="nav-professors"
          >
            <GraduationCap className={`w-3.5 h-3.5 ${isLight ? 'text-violet-600' : 'text-violet-400'}`} />
            <span>For Professors</span>
          </a>

          {/* 4. About */}
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              setActiveDropdown(null);
              setCurrentPath('/about/');
              if (onNavigateToAbout) onNavigateToAbout();
              else scrollToSection('why-interactive');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              isAboutRoute ? navLinkActive : navLinkBase
            }`}
            id="nav-about"
          >
            About
          </a>

          {/* 5. Contact */}
          <a
            href="/contact"
            onClick={(e) => {
              e.preventDefault();
              setActiveDropdown(null);
              setCurrentPath('/contact/');
              if (onNavigateToContact) onNavigateToContact();
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              isContactRoute ? navLinkActive : navLinkBase
            }`}
            id="nav-contact"
          >
            Contact
          </a>
        </nav>

        {/* Right Utility Cluster: Command Search + Segmented [Theme | FX] + Explore CTA */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Command Palette Search Pill */}
          <button
            onClick={onOpenSearch}
            className={`flex items-center justify-between gap-2 px-2.5 sm:px-3 xl:w-48 py-1.5 rounded-lg border text-xs font-mono transition-all group ${
              isLight
                ? 'border-slate-200 bg-slate-100/80 hover:bg-slate-200/70 text-slate-600 hover:text-slate-950'
                : 'border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] hover:border-white/[0.15] text-slate-400 hover:text-white'
            }`}
            title="Search all simulators (Ctrl+K or /)"
            id="nav-search-btn"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-slate-500' : 'text-slate-400 group-hover:text-cyan-400'}`} />
              <span className="hidden sm:inline xl:hidden">Search</span>
              <span className="hidden xl:inline truncate">Search 52 sims…</span>
            </span>
            <kbd
              className={`hidden md:inline-block px-1.5 py-0.2 text-[10px] rounded border font-mono shrink-0 ${
                isLight
                  ? 'bg-white border-slate-300 text-slate-600'
                  : 'bg-[#090e1a] border-slate-700 text-slate-400'
              }`}
            >
              /
            </kbd>
          </button>

          {/* Compact Segmented Hardware Controls: [Theme | Audio FX] */}
          <div
            className={`flex items-center rounded-lg border p-0.5 ${
              isLight ? 'border-slate-200 bg-slate-100/80' : 'border-white/[0.08] bg-white/[0.03]'
            }`}
          >
            <button
              onClick={toggleTheme}
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                isLight
                  ? 'text-slate-700 hover:bg-white'
                  : 'text-amber-400 hover:bg-white/[0.08]'
              }`}
              title={isLight ? 'Switch to Night / Dark Lab Theme' : 'Switch to Day / Light Engineering Theme'}
              aria-label={isLight ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
              id="nav-theme-toggle-btn"
            >
              {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </button>

            <div className={`w-px h-4 ${isLight ? 'bg-slate-300' : 'bg-white/[0.08]'}`} />

            <button
              onClick={handleToggleAudio}
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                isAudioMuted
                  ? isLight
                    ? 'text-slate-400 hover:text-slate-700 hover:bg-white'
                    : 'text-slate-500 hover:text-slate-200 hover:bg-white/[0.08]'
                  : isLight
                    ? 'text-sky-600 bg-white shadow-sm'
                    : 'text-cyan-400 bg-cyan-500/15'
              }`}
              title={isAudioMuted ? 'Unmute physics sound effects' : 'Mute physics sound effects'}
              aria-label={isAudioMuted ? 'Unmute audio' : 'Mute audio'}
              id="nav-audio-toggle-btn"
            >
              {isAudioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Primary Navigation CTA (context-aware: scrolls on home, opens Simulators menu on subpages) */}
          <a
            href="/#engineering-departments"
            onClick={(e) => {
              if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
                e.preventDefault();
                if (currentPath === '/' || currentPath === '') {
                  scrollToSection('engineering-departments');
                } else {
                  setActiveDropdown((prev) => (prev === 'simulators' ? null : 'simulators'));
                }
              }
            }}
            className={`hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all font-display shrink-0 ${
              isLight
                ? 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm'
                : 'bg-cyan-400 hover:bg-cyan-300 active:bg-cyan-500 text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.22)]'
            }`}
            id="nav-explore-simulators-cta"
          >
            <span>Explore</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>

          {/* Mobile Menu Toggle Button (Min 44px Touch Target) */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`lg:hidden w-11 h-11 flex items-center justify-center rounded-lg border transition-colors ${
              isLight
                ? 'text-slate-700 border-slate-200 bg-slate-100 hover:bg-slate-200'
                : 'text-slate-300 hover:text-white border-slate-800 bg-slate-900 active:bg-slate-800'
            }`}
            aria-label="Toggle navigation"
            id="mobile-menu-toggle"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Hairline Luminous Bottom Edge + Live Scroll Progress Indicator */}
      <div
        className={`relative h-[2px] w-full ${
          isLight ? 'bg-slate-200/70' : 'bg-white/[0.05]'
        }`}
      >
        <div
          className={`h-full transition-[width] duration-75 ${
            isLight
              ? 'bg-gradient-to-r from-sky-500 to-cyan-500'
              : 'bg-gradient-to-r from-cyan-400 to-sky-400'
          }`}
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className={`lg:hidden border-b px-4 pt-3 pb-6 space-y-2 font-sans animate-in slide-in-from-top-2 duration-200 max-h-[85vh] overflow-y-auto ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#050811] border-slate-800'
          }`}
        >
          <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider px-2 pb-0.5">
            Engineering Disciplines &amp; Live Simulators
          </div>

          {/* Department Accordions */}
          <div className="space-y-1.5">
            {ALL_NAV_DEPARTMENTS.map((dept) => {
              const isExpanded = expandedMobileDept === dept.id;
              const DeptIcon = dept.icon;

              return (
                <div
                  key={dept.id}
                  className={`rounded-xl border overflow-hidden ${
                    isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800/90 bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between p-1">
                    <button
                      onClick={() => handleDisciplineNav(dept.id)}
                      className={`flex-1 min-h-[44px] flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-left transition-colors ${
                        isLight ? 'text-slate-800 hover:text-slate-950' : 'text-slate-200 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: `${dept.accentColor}15`,
                          borderColor: `${dept.accentColor}35`,
                          color: dept.accentColor,
                        }}
                      >
                        <DeptIcon className="w-4 h-4" />
                      </span>
                      <span>{dept.label}</span>
                      <span className="text-[10px] font-mono text-slate-500">{dept.code}</span>
                    </button>

                    <button
                      onClick={() => toggleMobileDept(dept.id)}
                      className="w-11 h-11 flex items-center justify-center text-slate-400 hover:text-cyan-400 rounded-lg transition-colors"
                      aria-label={`Toggle ${dept.label} simulators`}
                    >
                      <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {isExpanded && (
                    <div
                      className={`px-3 pb-3 pt-1 space-y-1.5 border-t ${
                        isLight ? 'border-slate-200' : 'border-slate-800/80'
                      }`}
                    >
                      {dept.simulators.map((sim) => (
                        <a
                          key={sim.id}
                          href={`/simulator/${sim.id}/`}
                          onClick={(e) => {
                            e.preventDefault();
                            handleSimulatorClick(sim.id, sim.discipline, sim.title);
                          }}
                          className={`flex items-center justify-between px-3 py-2.5 rounded-lg border transition-colors group ${
                            isLight
                              ? 'bg-white border-slate-200 text-slate-800 hover:bg-slate-100'
                              : 'bg-slate-950/60 border-slate-800/80 text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex flex-col min-w-0 pr-2">
                            <span className="text-xs font-semibold truncate">{sim.title}</span>
                            <span className="text-[10px] font-mono text-slate-400 mt-0.5">
                              {sim.disciplineName || sim.badge}
                            </span>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0" />
                        </a>
                      ))}

                      <button
                        onClick={() => handleDisciplineNav(dept.id)}
                        className={`w-full py-2.5 px-3 mt-1.5 rounded-lg border text-xs font-semibold text-center transition-colors flex items-center justify-center gap-1.5 ${
                          isLight
                            ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                            : 'bg-slate-900 border-slate-700/60 text-slate-300 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        <span>Explore All {dept.label} Theory &amp; Benchmarks</span>
                        <ArrowRight className="w-3 h-3 text-cyan-400" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Industrial Labs in Mobile Menu */}
          <div className="pt-2 pb-1">
            <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider px-2 pb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <FlaskConical className="w-3 h-3" />
                <span>Industrial Labs</span>
              </span>
              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/50 text-[10px] font-mono text-amber-300 font-black">
                PRO SUITES
              </span>
            </div>
            <div className="space-y-1">
              {LABS.map((lab) => (
                <a
                  key={lab.id}
                  href={lab.url}
                  target={lab.external ? '_blank' : undefined}
                  rel={lab.external ? 'noopener noreferrer' : undefined}
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    trackLabLaunch(lab.id, 'navbar_dropdown');
                    if (!lab.external) {
                      e.preventDefault();
                      navigateTo(lab.url);
                    }
                  }}
                  className={`w-full min-h-[48px] flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                    isLight
                      ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                      : 'bg-slate-900/80 hover:bg-slate-800 border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex flex-col text-left">
                    <span className="font-bold">{lab.name}</span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {lab.modules} Modules • {lab.dept}
                    </span>
                  </div>
                  {lab.external ? (
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  )}
                </a>
              ))}
            </div>
          </div>

          <div className="pt-1 space-y-1">
            <a
              href="/for-professors.html"
              className={`w-full min-h-[44px] flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                isLight
                  ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                  : 'bg-slate-900/60 hover:bg-slate-800 border-slate-800 text-slate-200'
              }`}
            >
              <span>For Professors &amp; LMS Embeds</span>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </a>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                if (onNavigateToAbout) onNavigateToAbout();
                else scrollToSection('why-interactive');
              }}
              className={`w-full min-h-[44px] flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                isLight
                  ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                  : 'bg-slate-900/60 hover:bg-slate-800 border-slate-800 text-slate-200'
              }`}
            >
              <span>About Us</span>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </button>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                if (onNavigateToContact) onNavigateToContact();
              }}
              className={`w-full min-h-[44px] flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                isLight
                  ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                  : 'bg-slate-900/60 hover:bg-slate-800 border-slate-800 text-slate-200'
              }`}
            >
              <span>Contact &amp; Inquiries</span>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </button>
          </div>

          <div className="pt-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                if (currentPath === '/' || currentPath === '') {
                  scrollToSection('engineering-departments');
                } else {
                  onOpenSearch();
                }
              }}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-cyan-500 text-slate-950 font-bold text-sm font-display shadow-lg shadow-cyan-950"
            >
              <span>Explore All Simulators</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>

    {/* Floating Back-to-Top Pill on Long Scroll (bottom-left to never overlap CookieBanner) */}
    {showBackToTop && !mobileMenuOpen && (
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll back to top"
        title="Back to top"
        className={`fixed bottom-5 left-5 z-40 flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-mono font-semibold shadow-lg transition-all hover:-translate-y-0.5 ${
          isLight
            ? 'bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-100 shadow-slate-900/10'
            : 'bg-[#070b14]/95 border-white/[0.14] text-slate-200 hover:text-white hover:border-cyan-400/50 shadow-black/60'
        }`}
      >
        <ArrowUp className="w-3.5 h-3.5 text-cyan-400" />
        <span>Top</span>
      </button>
    )}
    </>
  );
};
