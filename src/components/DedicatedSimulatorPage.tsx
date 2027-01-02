import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Play,
  Pause,
  Share2,
  Download,
  CheckCircle2,
  AlertTriangle,
  Award,
  Layers,
  Activity,
  Sliders,
  Sparkles,
  Info,
  ChevronRight,
  Maximize2,
  Minimize2,
  BookOpen,
  Camera,
  FastForward,
  HelpCircle,
  TrendingUp,
  ShieldCheck,
  Grid,
  ChevronDown,
  Volume2,
  VolumeX,
  Crosshair,
  Compass,
  FlaskConical,
  X,
  Code,
  GraduationCap,
  ExternalLink,
  Copy,
  Check,
  Tv,
  Network,
  FileText,
  Sun,
  Printer
} from 'lucide-react';
import { SimulatorItem, DisciplineId } from '../types';
import { ALL_AVAILABLE_SIMULATORS } from '../data/simulators';
import { MathView } from './MathView';
import { RichMathText } from './RichMathText';
import { physicsAudio } from '../utils/physicsAudio';
import { SIMULATOR_EXPERIMENTS, getDynamicPhysicsExplanation, GuidedExperiment, getSimulatorExperiments, isLabCompleted, markLabCompleted } from '../data/simulatorExperiments';
import { getWorkedCalculation } from '../utils/workedCalculations';
import { WorkedCalculationDrawer } from './WorkedCalculationDrawer';
import { getSimulatorFaultPreset, renderSoaOverlay, isSimulatorInFaultZone } from '../utils/faultInjection';
import { renderFourBar, renderHarmonicOscillator, renderSpurGear, renderRankineCycle, renderOttoCycle, renderProjectile, renderCentrifugalPump, renderRefrigerationCycle, renderPipeFlow, renderBraytonCycle } from './mechanical/renderers';
import { renderRlcCircuit, renderThreePhase, renderBuckBoost, renderSallenKey, renderTransmissionLine, renderOpAmp, renderRcTransient, renderTransformerTest, renderDcMotor, renderInductionMotor, renderSolarPv, renderPowerFactor, renderRelayTcc, renderBatteryBms } from './electrical/renderers';
import { renderBeamBending, renderTrussAnalysis, renderSeismicIsolation, renderMohrCircle, renderRcBeam, renderColumnBuckling, renderOpenChannel } from './civil/renderers';
import { renderCurrentLoop, renderControlValve, renderOrificeFlow, renderPidLoop, renderRtd, renderBodePlot, renderRootLocus, renderWheatstoneBridge } from './instrumentation/renderers';
import { renderDistillationColumn, renderHeatExchanger, renderGasAbsorption, renderBatchPfr, renderLiquidExtraction } from './process/renderers';
import { renderSicSwitching, renderIgbtThermal, renderMosfetChannel, renderPhotoelectric, renderQuantumTunneling, renderCmosInverter } from './semiconductor/renderers';
import { trackSimulatorOpen, trackSimulatorRun, trackParameterChange, trackShare, trackEmbedCopy, trackWorksheetDownload } from '../utils/analytics';
import { WhyItHappenedCard } from './WhyItHappenedCard';
import { EngineeringTheoryFormulas } from './EngineeringTheoryFormulas';
import { getLiveResultSummary, getDetailedWhyItHappened } from '../utils/simulatorExplanations';
import { MathWorkerBridge, SimulationMetric } from '../utils/mathWorkerBridge';
import { RelatedPhysicsConcepts } from './RelatedPhysicsConcepts';
import { getCrossDisciplineEquivalents } from '../data/crossDisciplineEquivalents';
import { TOP_FLAGSHIP_EMBED_SLUGS } from '../utils/routes';
import { SimulatorEngineeringSections } from './SimulatorEngineeringSections';
import { lerpParamsMap, createPhosphorBloomContext, drawGhostOverlay, drawHoverCrosshairHUD, mapCanvasDragToParam } from '../utils/canvasEffects';
import { useTheme } from '../contexts/ThemeContext';
import { buildSimulatorCsvExport } from '../utils/csvExport';

// Classroom Projector Mode Proxy: Enforces high-contrast lecture hall colors, 3px thick waveforms, and 1.35x fonts
const createProjectorContext = (realCtx: CanvasRenderingContext2D): CanvasRenderingContext2D => {
  const colorMap: Record<string, string> = {
    '#00ffff': '#0284c7',
    '#22d3ee': '#0284c7',
    '#38bdf8': '#0369a1',
    '#06b6d4': '#0d9488',
    '#10b981': '#047857',
    '#34d399': '#059669',
    '#4ade80': '#15803d',
    '#f59e0b': '#b45309',
    '#fbbf24': '#b45309',
    '#facc15': '#ca8a04',
    '#ef4444': '#b91c1c',
    '#f43f5e': '#be123c',
    '#a855f7': '#6d28d9',
    '#c084fc': '#7c3aed',
    '#ffffff': '#0f172a',
    '#f8fafc': '#0f172a',
    '#f1f5f9': '#1e293b',
    '#e2e8f0': '#1e293b',
    '#cbd5e1': '#334155',
    '#94a3b8': '#475569',
    '#64748b': '#334155',
    'white': '#0f172a',
    '#00ff41': '#15803d',
  };

  const transformColor = (c: any) => {
    if (typeof c !== 'string') return c;
    const lower = c.trim().toLowerCase();
    if (colorMap[lower]) return colorMap[lower];
    if (lower.startsWith('rgba(255, 255, 255') || lower.startsWith('rgba(248, 250, 252')) {
      return lower.replace(/rgba\(\s*255\s*,\s*255\s*,\s*255/i, 'rgba(15, 23, 42');
    }
    if (lower.startsWith('rgba(6, 182, 212') || lower.startsWith('rgba(56, 189, 248') || lower.startsWith('rgba(0, 255, 255')) {
      return lower.replace(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+/i, 'rgba(3, 105, 161');
    }
    if (lower === '#060b13' || lower === '#060a12' || lower === '#0b1220' || lower === '#0f172a' || lower === '#030712') {
      return '#f1f5f9';
    }
    if (lower.startsWith('rgba(8, 14, 27') || lower.startsWith('rgba(11, 18, 32') || lower.startsWith('rgba(15, 23, 42') || lower.startsWith('rgba(3, 7, 18')) {
      return 'rgba(241, 245, 249, 0.94)';
    }
    return c;
  };

  const transformFont = (fontStr: string) => {
    return fontStr.replace(/(\d+(\.\d+)?)px/g, (_m, p1) => {
      const scaled = Math.round(parseFloat(p1) * 1.35 * 10) / 10;
      return `${scaled}px`;
    });
  };

  return new Proxy(realCtx, {
    get(target, prop) {
      const val = Reflect.get(target, prop, target);
      if (typeof val === 'function') {
        return function (...args: any[]) {
          return val.apply(target, args);
        };
      }
      return val;
    },
    set(target, prop, val) {
      if (prop === 'strokeStyle') {
        val = transformColor(val);
      } else if (prop === 'fillStyle') {
        val = transformColor(val);
      } else if (prop === 'lineWidth') {
        if (typeof val === 'number') {
          val = Math.max(3, val * 1.35);
        }
      } else if (prop === 'font') {
        if (typeof val === 'string') {
          val = transformFont(val);
        }
      }
      return Reflect.set(target, prop, val, target);
    }
  });
};

interface DedicatedSimulatorPageProps {
  simulator: SimulatorItem;
  onBackToDepartment?: (deptId: DisciplineId) => void;
  onBackToHome?: () => void;
  onSelectSimulator?: (sim: SimulatorItem) => void;
  isEmbed?: boolean;
}

export const DedicatedSimulatorPage: React.FC<DedicatedSimulatorPageProps> = ({
  simulator,
  onBackToDepartment,
  onBackToHome,
  onSelectSimulator,
  isEmbed = false,
}) => {
  // Check if embed mode is active via prop OR query param ?embed=1 or ?embed=true
  const embedParam = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('embed') : null;
  const isEmbedMode = isEmbed || embedParam === '1' || embedParam === 'true';

  // Helper to generate clean, responsive embed snippet with semantic contextual attribution
  const getEmbedSnippet = (id: string, title: string, format: 'responsive' | 'fixed' = 'responsive', height = '650') => {
    if (format === 'fixed') {
      return `<div style="width:100%;border-radius:12px;border:1px solid #1e293b;overflow:hidden;">
  <iframe 
    src="https://livesimulators.com/simulator/${id}/?embed=true" 
    width="100%" 
    height="${height}" 
    title="${title} - Interactive Engineering Simulation"
    style="border:0;display:block;" 
    loading="lazy" 
    allowfullscreen>
  </iframe>
</div>
<p style="font-family:system-ui,sans-serif;font-size:12px;color:#64748b;margin-top:6px;">
  Interactive lab powered by <a href="https://livesimulators.com/simulator/${id}/" target="_blank" rel="noopener" style="color:#0284c7;text-decoration:underline;">${title} on LiveSimulators.com</a> (60 FPS RK4 Physics Engine).
</p>`;
    }

    return `<div style="position:relative;width:100%;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:12px;border:1px solid #1e293b;">
  <iframe 
    src="https://livesimulators.com/simulator/${id}/?embed=true" 
    title="${title} - Interactive Engineering Simulation"
    style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" 
    loading="lazy" 
    allowfullscreen>
  </iframe>
</div>
<p style="font-family:system-ui,sans-serif;font-size:12px;color:#64748b;margin-top:6px;">
  Interactive lab powered by <a href="https://livesimulators.com/simulator/${id}/" target="_blank" rel="noopener" style="color:#0284c7;text-decoration:underline;">${title} on LiveSimulators.com</a> (60 FPS RK4 Physics Engine).
</p>`;
  };

  // Hydrate slider parameters from URLSearchParams (?param=val)
  const hydrateParamsFromUrl = (sim: SimulatorItem): Record<string, number> => {
    const init: Record<string, number> = {};
    sim.parameters.forEach((p) => {
      init[p.id] = p.default;
    });
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      sim.parameters.forEach((p) => {
        const valStr = searchParams.get(p.id);
        if (valStr !== null) {
          const parsed = parseFloat(valStr);
          if (!isNaN(parsed)) {
            init[p.id] = Math.max(p.min, Math.min(p.max, parsed));
          }
        }
      });
    }
    return init;
  };

  // Initialize parameters with URL hydration
  const [params, setParams] = useState<Record<string, number>>(() => hydrateParamsFromUrl(simulator));

  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search).get('speed');
      if (sp) {
        const parsed = parseFloat(sp);
        if ([0.25, 0.5, 1.0, 2.0].includes(parsed)) return parsed;
      }
    }
    return 1.0;
  });
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState<boolean>(false);
  const [ghostSnapshotUrl, setGhostSnapshotUrl] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'telemetry' | 'derivation' | 'standards' | 'insights' | 'curriculum' | 'experiments'>('telemetry');
  const [activeIntelTab, setActiveIntelTab] = useState<'insight' | 'theory' | 'equivalents' | 'telemetry' | 'standards' | 'curriculum'>('insight');
  const [snapshotToast, setSnapshotToast] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [peerDropdownOpen, setPeerDropdownOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [showExperimentsModal, setShowExperimentsModal] = useState<boolean>(false);
  const [showEmbedModal, setShowEmbedModal] = useState<boolean>(false);
  const [embedCopied, setEmbedCopied] = useState<boolean>(false);
  const [embedFormat, setEmbedFormat] = useState<'responsive' | 'fixed'>('responsive');
  const [embedHeight, setEmbedHeight] = useState<string>('650');
  const [showDocumentation, setShowDocumentation] = useState<boolean>(true);

  // 1-Click Classroom Projector Mode (High-contrast lecture hall palette)
  const [isProjectorMode, setIsProjectorMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('projector');
      if (q === '1' || q === 'true') return true;
      return localStorage.getItem('livesimulators_projector_mode') === 'true';
    }
    return false;
  });

  const toggleProjectorMode = () => {
    const next = !isProjectorMode;
    setIsProjectorMode(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('livesimulators_projector_mode', next ? 'true' : 'false');
      window.dispatchEvent(new CustomEvent('livesimulators:projector_change', { detail: { enabled: next } }));
    }
    triggerToast(
      next ? "Projector Mode Enabled" : "Dark Neon Mode Restored",
      next ? "High-contrast white background with 3px waveforms & 1.35x fonts" : "Default oscilloscope dark mode"
    );
  };

  // Toast notification system
  const [actionToast, setActionToast] = useState<{ message: string; subtext?: string } | null>(null);
  const triggerToast = (message: string, subtext?: string) => {
    setActionToast({ message, subtext });
    setTimeout(() => setActionToast(null), 3000);
  };

  // Export, Display & worksheet snapshot states
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const [displayMenuOpen, setDisplayMenuOpen] = useState<boolean>(false);
  const [worksheetSnapshotUrl, setWorksheetSnapshotUrl] = useState<string>('');

  // Stateful URL Permalinks & LMS iframe serialization
  const getScenarioUrl = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://livesimulators.com';
    const url = new URL(`/simulator/${simulator.id}/`, origin);
    Object.entries(params).forEach(([k, v]) => {
      const numVal = Number(v);
      const valStr = Number.isInteger(numVal) ? numVal.toString() : Number(numVal.toFixed(4)).toString();
      url.searchParams.set(k, valStr);
    });
    if (simSpeed !== 1.0) {
      url.searchParams.set('speed', simSpeed.toString());
    }
    if (isProjectorMode) {
      url.searchParams.set('projector', '1');
    }
    if (isFaultActive) {
      url.searchParams.set('fault', '1');
    }
    return url.toString();
  };

  const getScenarioEmbedCode = () => {
    const scenarioUrl = getScenarioUrl();
    const embedUrl = scenarioUrl.includes('?') 
      ? `${scenarioUrl}&embed=true` 
      : `${scenarioUrl}?embed=true`;

    return `<div style="position:relative;width:100%;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:12px;border:1px solid #334155;background:#090d16;">
  <iframe 
    src="${embedUrl}" 
    title="${simulator.title} - LiveSimulators Scenario" 
    style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" 
    loading="lazy" 
    allowfullscreen>
  </iframe>
</div>
<p style="font-family:system-ui,sans-serif;font-size:12px;color:#64748b;margin-top:6px;">
  Interactive lab scenario powered by <a href="${scenarioUrl}" target="_blank" rel="noopener" style="color:#0284c7;text-decoration:underline;">${simulator.title} on LiveSimulators.com</a> (60 FPS RK4 Physics Engine).
</p>`;
  };

  const handleCopyScenarioLink = async () => {
    const scenarioUrl = getScenarioUrl();
    try {
      await navigator.clipboard.writeText(scenarioUrl);
      setCopiedLink(true);
      trackShare('clipboard');
      triggerToast("Scenario Link Copied!", "Shareable URL with all current slider values and modes");
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (e) {
      triggerToast("Scenario Link Copied!", scenarioUrl);
    }
    setShareMenuOpen(false);
  };

  const handleCopyScenarioEmbed = async () => {
    const code = getScenarioEmbedCode();
    try {
      await navigator.clipboard.writeText(code);
      trackEmbedCopy(simulator.title);
      triggerToast("LMS Embed Code Copied!", "Paste iframe directly into Canvas, Moodle, Blackboard, or Notion");
    } catch (e) {
      triggerToast("LMS Embed Code Copied!", "Ready for LMS integration");
    }
    setShareMenuOpen(false);
  };

  const getStatusBadgeStyle = (statusType?: string) => {
    switch (statusType) {
      case 'critical':
        return 'bg-rose-500/15 border-rose-500/40 text-rose-400';
      case 'warning':
        return 'bg-amber-500/15 border-amber-500/40 text-amber-300';
      case 'optimal':
        return 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400';
      case 'info':
      default:
        return 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400';
    }
  };
  const [selectedExperiment, setSelectedExperiment] = useState<GuidedExperiment | null>(null);
  const [probeCoord, setProbeCoord] = useState<{ x: number; y: number } | null>(null);
  const [shareMenuOpen, setShareMenuOpen] = useState<boolean>(false);

  // 100ms Debounced parameters for Step-by-Step KaTeX Worked Calculation (Keeps 60 FPS canvas loop unobstructed)
  const [debouncedParams, setDebouncedParams] = useState(params);
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedParams(params);
    }, 100);
    return () => clearTimeout(timer);
  }, [params]);

  const workedCalc = getWorkedCalculation(simulator, debouncedParams);

  // Interactive Guided Labs Suite (Guaranteed 3 progressive missions per simulator)
  const experiments = (simulator.guidedLabs && simulator.guidedLabs.length >= 2)
    ? simulator.guidedLabs
    : getSimulatorExperiments(simulator.id || simulator.type, simulator);
  const [activeExperiment, setActiveExperiment] = useState<GuidedExperiment | null>(null);
  const [labVerified, setLabVerified] = useState<boolean>(false);
  const [completedLabIds, setCompletedLabIds] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      return experiments.filter(e => isLabCompleted(e.id)).map(e => e.id);
    }
    return [];
  });

  // Industrial Fault Injection & Safe Operating Area (SOA)
  const faultPreset = getSimulatorFaultPreset(simulator.type, simulator);
  const [isFaultActive, setIsFaultActive] = useState<boolean>(() => isSimulatorInFaultZone(simulator.type, params));
  const [showSoaOverlay, setShowSoaOverlay] = useState<boolean>(true);

  const handleInjectFault = () => {
    handleApplyPreset(faultPreset.faultParams, true);
  };


  // Dual-Cursor Scope measurement state (T1 & T2 cursors for dt, frequency, and dV analysis)
  const [showDualCursors, setShowDualCursors] = useState<boolean>(false);
  const [cursor1Ratio, setCursor1Ratio] = useState<number>(0.28);
  const { isLight } = useTheme();
  const [cursor2Ratio, setCursor2Ratio] = useState<number>(0.72);
  const draggingCursorRef = useRef<'c1' | 'c2' | null>(null);
  const isDraggingParamRef = useRef<boolean>(false);
  const [activeDragLabel, setActiveDragLabel] = useState<string | null>(null);

  const liveResult = getLiveResultSummary(simulator.type, params);
  const whyDetail = getDetailedWhyItHappened(simulator.type, params);
  const crossEquivalents = getCrossDisciplineEquivalents(simulator.id);

  // CRT Phosphor Glow Mode (authentic green phosphor persistence and scanlines)
  const [isCrtMode, setIsCrtMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('livesimulators_crt_mode') === 'true';
    }
    return false;
  });

  useEffect(() => {
    const handleCrtChange = (e: Event) => {
      const customEv = e as CustomEvent<{ enabled: boolean }>;
      if (customEv.detail && typeof customEv.detail.enabled === 'boolean') {
        setIsCrtMode(customEv.detail.enabled);
      }
    };
    window.addEventListener('livesimulators:crt_change', handleCrtChange);
    return () => window.removeEventListener('livesimulators:crt_change', handleCrtChange);
  }, []);

  const toggleCrtMode = () => {
    const next = !isCrtMode;
    setIsCrtMode(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('livesimulators_crt_mode', next ? 'true' : 'false');
      window.dispatchEvent(new CustomEvent('livesimulators:crt_change', { detail: { enabled: next } }));
    }
  };

  // Session run duration tracking for GA4 simulator_run {duration_s}
  const runStartTimeRef = useRef<number | null>(Date.now());
  const accumulatedDurationRef = useRef<number>(0);

  // Phase 1 Living-Instrument Canvas Effects: Smooth parameter lerp, Pin Ghost compare, & Hover Crosshair HUD
  const rawParamsRef = useRef<Record<string, number>>(params);
  rawParamsRef.current = params;
  const displayParamsRef = useRef<Record<string, number>>({ ...params });
  const ghostCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasGhostTrace, setHasGhostTrace] = useState<boolean>(false);

  useEffect(() => {
    displayParamsRef.current = { ...params };
    setHasGhostTrace(false);
    ghostCanvasRef.current = null;
  }, [simulator.id]);

  const toggleGhostTrace = () => {
    if (hasGhostTrace) {
      setHasGhostTrace(false);
      ghostCanvasRef.current = null;
      return;
    }
    const srcCanvas = canvasRef.current;
    if (!srcCanvas || srcCanvas.width < 10 || srcCanvas.height < 10) return;
    const offscreen = document.createElement('canvas');
    offscreen.width = srcCanvas.width;
    offscreen.height = srcCanvas.height;
    const offCtx = offscreen.getContext('2d');
    if (!offCtx) return;
    offCtx.drawImage(srcCanvas, 0, 0);
    ghostCanvasRef.current = offscreen;
    setHasGhostTrace(true);
  };

  // Mechanical and dynamic simulation tracking refs
  const couplerTracerRef = useRef<Array<{ x: number; y: number }>>([]);
  const pidStateRef = useRef<{
    pv: number;
    integral: number;
    lastError: number;
    lastPv?: number;
    filteredDeriv?: number;
    historyPv: number[];
    historySp: number[];
    historyMv: number[];
  }>({
    pv: 30,
    integral: 0,
    lastError: 0,
    lastPv: 30,
    filteredDeriv: 0,
    historyPv: new Array(80).fill(30),
    historySp: new Array(80).fill(65),
    historyMv: new Array(80).fill(50),
  });
  const loopParticlesRef = useRef<Array<{ pos: number; path: number }>>([
    { pos: 0.1, path: 0 }, { pos: 0.3, path: 0 }, { pos: 0.6, path: 0 }, { pos: 0.8, path: 0 },
    { pos: 0.2, path: 1 }, { pos: 0.5, path: 1 }, { pos: 0.7, path: 1 }, { pos: 0.9, path: 1 },
  ]);
  const bubbleParticlesRef = useRef<Array<{ x: number; y: number; size: number; alpha: number }>>([]);
  const seismicHistoryRef = useRef<number[]>(new Array(100).fill(0));

  // Mobile view mode tab for smaller screens: 'workbench' | 'parameters' | 'analysis'
  const [mobileTab, setMobileTab] = useState<'workbench' | 'parameters' | 'analysis'>('workbench');

  // Canvas & container refs
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);
  const timeRef = useRef<number>(0);

  // Web Worker Physics Engine Bridge for RK4 Integration & Non-Blocking Sliders
  const mathWorkerRef = useRef<MathWorkerBridge | null>(null);
  const latestWorkerStateRef = useRef<Record<string, any>>({});
  const latestWorkerTypeRef = useRef<string | null>(null);
  const [workerMetrics, setWorkerMetrics] = useState<SimulationMetric[]>([]);
  const metricsFrameRef = useRef<number | null>(null);

  useEffect(() => {
    latestWorkerStateRef.current = {};
    latestWorkerTypeRef.current = null;
    const bridge = new MathWorkerBridge();
    mathWorkerRef.current = bridge;
    bridge.setParams(simulator.type, params, timeRef.current);

    const unsubscribe = bridge.subscribe((data) => {
      if (data.simulatorType === simulator.type) {
        latestWorkerStateRef.current = data.state;
        latestWorkerTypeRef.current = data.simulatorType;
        if (data.metrics && data.metrics.length > 0) {
          if (metricsFrameRef.current === null) {
            metricsFrameRef.current = requestAnimationFrame(() => {
              setWorkerMetrics(data.metrics);
              metricsFrameRef.current = null;
            });
          }
        }
      }
    });

    return () => {
      unsubscribe();
      if (metricsFrameRef.current !== null) {
        cancelAnimationFrame(metricsFrameRef.current);
      }
      bridge.terminate();
      mathWorkerRef.current = null;
    };
  }, [simulator.id, simulator.type]);

  // Update params when simulator changes (hydrating from URL if permalink present)
  useEffect(() => {
    setParams(hydrateParamsFromUrl(simulator));
    timeRef.current = 0;
    setPeerDropdownOpen(false);
  }, [simulator.id]);

  // GA4 Telemetry: Track simulator_open
  useEffect(() => {
    trackSimulatorOpen(simulator.discipline, simulator.id);
  }, [simulator.id]);

  // GA4 Telemetry: Track simulator_run duration on pause
  useEffect(() => {
    if (isRunning) {
      runStartTimeRef.current = Date.now();
    } else {
      if (runStartTimeRef.current) {
        const sessionSeconds = (Date.now() - runStartTimeRef.current) / 1000;
        accumulatedDurationRef.current += sessionSeconds;
        trackSimulatorRun(accumulatedDurationRef.current);
        accumulatedDurationRef.current = 0;
        runStartTimeRef.current = null;
      }
    }
  }, [isRunning]);

  // GA4 Telemetry: Track simulator_run duration on unmount or route switch
  useEffect(() => {
    return () => {
      let finalDuration = accumulatedDurationRef.current;
      if (runStartTimeRef.current) {
        finalDuration += (Date.now() - runStartTimeRef.current) / 1000;
      }
      if (finalDuration > 0) {
        trackSimulatorRun(finalDuration);
      }
      accumulatedDurationRef.current = 0;
      runStartTimeRef.current = null;
    };
  }, [simulator.id]);

  // Fullscreen state listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Clear pinned A/B ghost reference when switching simulators
  useEffect(() => {
    setGhostSnapshotUrl(null);
  }, [simulator.id]);

  const toggleGhostReference = () => {
    if (ghostSnapshotUrl) {
      setGhostSnapshotUrl(null);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      setGhostSnapshotUrl(canvas.toDataURL('image/png'));
    } catch {
      // Ignore canvas export errors (e.g., tainted or zero-size canvas)
    }
  };

  // Global workbench keyboard shortcuts (Space, R, F, ?, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShowShortcutsModal((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setShowShortcutsModal(false);
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsRunning((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleResetDefaults();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ResizeObserver to ensure canvas ALWAYS fits its parent container pixel-for-pixel
  useEffect(() => {
    const container = canvasContainerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const newW = Math.floor(rect.width);
      const newH = Math.floor(rect.height);
      if (newW > 10 && newH > 10) {
        if (canvas.width !== newW || canvas.height !== newH) {
          canvas.width = newW;
          canvas.height = newH;
        }
      }
    };

    updateCanvasSize();
    const observer = new ResizeObserver(() => {
      updateCanvasSize();
    });
    observer.observe(container);

    return () => observer.disconnect();
  }, [simulator.id, mobileTab]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleParamChange = (id: string, value: number) => {
    const nextParams = { ...params, [id]: value };
    setParams(nextParams);
    trackParameterChange(id);
    // Asynchronously dispatch slider parameter update to Web Worker (0ms main thread blocking)
    if (mathWorkerRef.current) {
      mathWorkerRef.current.setParams(simulator.type, nextParams, timeRef.current);
    }
  };

  const handleApplyPreset = (values: Record<string, number>, isFault: boolean = false) => {
    setIsFaultActive(isFault);
    const nextParams = { ...params, ...values };
    setParams(nextParams);
    Object.keys(values).forEach((k) => trackParameterChange(k));
    if (mathWorkerRef.current) {
      mathWorkerRef.current.setParams(simulator.type, nextParams, timeRef.current);
    }
  };

  const handleResetDefaults = () => {
    setIsFaultActive(false);
    const init: Record<string, number> = {};
    simulator.parameters.forEach((p) => {
      init[p.id] = p.default;
    });
    setParams(init);
    timeRef.current = 0;
    if (simulator.type === 'pid') {
      const spInit = init['setpoint'] ?? 65;
      pidStateRef.current = {
        pv: 30,
        integral: 0,
        lastError: 0,
        lastPv: 30,
        filteredDeriv: 0,
        historyPv: new Array(80).fill(30),
        historySp: new Array(80).fill(spInit),
        historyMv: new Array(80).fill(50),
      };
    }
    trackParameterChange('reset_defaults');
    if (mathWorkerRef.current) {
      mathWorkerRef.current.reset(simulator.type, init);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      trackShare('clipboard');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (e) {
      trackShare('clipboard');
    }
  };

  const handleSocialShare = (network: 'linkedin' | 'twitter' | 'web_share') => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const title = `${simulator.title} - LiveSimulators Interactive Engineering`;
    trackShare(network);

    if (network === 'linkedin') {
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer');
    } else if (network === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer');
    } else if (network === 'web_share' && typeof navigator !== 'undefined' && (navigator as any).share) {
      (navigator as any).share({ title, url }).catch(() => {});
    }
    setShareMenuOpen(false);
  };

  const handleSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${simulator.id}_physics_capture.png`;
    a.click();
    setSnapshotToast(true);
    triggerToast("Raw PNG Captured", "Saved unannotated canvas plot to disk");
    setTimeout(() => setSnapshotToast(false), 2500);
  };

  // ---------------------------------------------------------------------------
  // NUMERICAL METRICS ENGINE
  // ---------------------------------------------------------------------------
  const metrics: { label: string; value: string; unit: string; description: string; status?: 'normal' | 'warning' | 'alert' }[] = [];

  if (simulator.type === 'rlc') {
    const R = params['resistance'] || 25;
    const L = (params['inductance'] || 60) * 1e-3;
    const C = (params['capacitance'] || 40) * 1e-6;
    const f = params['frequency'] || 100;
    const omega = 2 * Math.PI * f;
    const omega0 = 1 / Math.sqrt(L * C);
    const f0 = omega0 / (2 * Math.PI);
    const zeta = (R / 2) * Math.sqrt(C / L);
    const Q = (1 / R) * Math.sqrt(L / C);
    const XL = omega * L;
    const XC = 1 / (omega * C);
    const Z = Math.sqrt(R * R + (XL - XC) * (XL - XC));

    metrics.push({ label: 'Resonant Frequency f₀', value: f0.toFixed(1), unit: 'Hz', description: 'Zero reactance natural frequency' });
    metrics.push({ label: 'Damping Ratio ζ', value: zeta.toFixed(3), unit: '', description: 'Dimensionless damping coefficient', status: zeta < 1 ? 'warning' : 'normal' });
    metrics.push({ label: 'Quality Factor Q', value: Q.toFixed(2), unit: '', description: 'Sharpness of frequency resonance peak' });
    metrics.push({ label: 'Total Impedance |Z|', value: Z.toFixed(1), unit: 'Ω', description: 'Effective AC circuit opposition to current' });
  } else if (simulator.type === 'fourier') {
    const harmonics = Math.round(params['harmonicsCount'] !== undefined ? params['harmonicsCount'] : 7);
    const f0 = params['fundamentalFreq'] !== undefined ? params['fundamentalFreq'] : 50;
    const waveType = Math.round(params['waveformType'] !== undefined ? params['waveformType'] : 0);
    const noise = params['noiseLevel'] !== undefined ? params['noiseLevel'] : 0;

    let harmonicPowerSum = 0;
    if (waveType === 0) {
      for (let n = 3; n <= harmonics; n += 2) {
        harmonicPowerSum += Math.pow(1 / n, 2);
      }
    } else if (waveType === 1) {
      for (let n = 3; n <= harmonics; n += 2) {
        harmonicPowerSum += Math.pow(1 / (n * n), 2);
      }
    } else {
      for (let n = 2; n <= harmonics; n++) {
        harmonicPowerSum += Math.pow(1 / n, 2);
      }
    }
    const baseThd = Math.sqrt(harmonicPowerSum);
    const thdPct = Math.sqrt(baseThd * baseThd + Math.pow(noise / 100, 2)) * 100;
    const gibbsOvershoot = waveType === 0 ? (harmonics > 1 ? 8.95 : 0) : 0;
    const waveName = waveType === 0 ? 'Square Wave' : waveType === 1 ? 'Triangle Wave' : 'Sawtooth Wave';

    metrics.push({ label: 'Synthesized Waveform', value: waveName, unit: '', description: `Harmonic partial sum up to n = ${harmonics}` });
    metrics.push({ label: 'Fundamental Freq f₀', value: f0.toFixed(0), unit: 'Hz', description: 'Base repetition rate of periodic signal' });
    metrics.push({ label: 'THD+N Distortion', value: `${thdPct.toFixed(1)}%`, unit: '', description: noise > 0 ? `Includes ${noise.toFixed(0)}% additive noise` : 'IEEE 519 spectral purity index', status: thdPct > 20 ? 'warning' : 'normal' });
    metrics.push({ label: 'Gibbs Phenomenon', value: waveType === 0 ? `${gibbsOvershoot.toFixed(2)}%` : '0.00%', unit: '', description: waveType === 0 ? 'Peak overshoot ringing at step discontinuity' : 'Continuous signal (uniform convergence)' });
  } else if (simulator.type === 'three_phase') {
    const f = params['frequency'] ?? 50;
    const V_ph = params['voltage'] ?? 230;
    const T_L = params['loadTorque'] ?? 45;
    const I_f = params['excitationCurrent'] ?? 5;

    const syncSpeed = (120 * f) / 4;
    const omega_s = (2 * Math.PI * syncSpeed) / 60;
    const T_max = 120 * (V_ph / 230) * (I_f / 5);
    const deltaDeg = Math.min(89, (Math.asin(Math.min(0.98, T_L / Math.max(1, T_max))) * 180) / Math.PI);
    const pfVal = Math.max(0.65, Math.min(1.0, 1.0 - Math.abs(I_f - 5) * 0.04));
    const pfMode = I_f > 5.05 ? 'Leading' : I_f < 4.95 ? 'Lagging' : 'Unity';
    const pActive = ((T_L * omega_s) / 1000) / 0.92;

    metrics.push({ label: 'Synchronous Speed', value: syncSpeed.toFixed(0), unit: 'RPM', description: 'Stator magnetic flux rotational velocity' });
    metrics.push({ label: 'Torque Angle δ', value: deltaDeg.toFixed(1), unit: '°', description: 'Rotor displacement from stator MMF', status: deltaDeg > 60 ? 'warning' : 'normal' });
    metrics.push({ label: 'Power Factor cos(φ)', value: pfVal.toFixed(2), unit: pfMode, description: 'Ratio of real to apparent power' });
    metrics.push({ label: 'Active Real Power P', value: pActive.toFixed(1), unit: 'kW', description: 'Three-phase electromechanical input power' });
  } else if (simulator.type === 'buck_boost') {
    const D = params['dutyCycle'] ?? 0.6;
    const Vin = params['inputVoltage'] ?? 12;
    const fsw = (params['switchingFreq'] ?? 100) * 1e3;
    const L = (params['inductance'] ?? 120) * 1e-6;
    const Rload = params['loadResistance'] ?? 20;

    const Lcrit = ((1 - D) * (1 - D) * Rload) / (2 * fsw);
    const isCCM = L > Lcrit;
    const deltaIL = (Vin * D) / (L * fsw);

    let Vout = 0;
    let ILavg = 0;
    if (isCCM) {
      Vout = -Vin * (D / (1 - D));
      const Iout = Math.abs(Vout) / Rload;
      ILavg = Iout / (1 - D);
    } else {
      Vout = -Vin * D * Math.sqrt(Rload / (2 * L * fsw));
      const D2 = (Vin * D) / Math.max(0.01, Math.abs(Vout));
      ILavg = 0.5 * deltaIL * Math.min(1, D + D2);
    }

    metrics.push({ label: 'Output Voltage V_out', value: Vout.toFixed(2), unit: 'V', description: isCCM ? 'Regulated inverted DC rail (CCM)' : 'Load-dependent inverted DC rail (DCM)' });
    metrics.push({ label: 'Inductor Ripple ΔI_L', value: deltaIL.toFixed(2), unit: 'A', description: 'Peak-to-peak AC magnetic choke ripple' });
    metrics.push({ label: 'Average Inductor Current', value: ILavg.toFixed(2), unit: 'A', description: 'Mean DC current sustained by inductor' });
    metrics.push({ label: 'Conduction Mode', value: isCCM ? 'CCM Continuous' : 'DCM Discontinuous', unit: '', description: `L_crit = ${(Lcrit * 1e6).toFixed(1)} µH`, status: isCCM ? 'normal' : 'warning' });
  } else if (simulator.type === 'sallen_key') {
    const fc = params['cutoffFreq'] || 1500;
    const Q = params['qualityFactor'] || 0.707;
    const Av = params['gain'] || 1.0;
    const fin = params['testFreq'] || 1200;

    const r = fin / fc;
    const mag = Av / Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(r / Q, 2));
    const gainDb = 20 * Math.log10(Math.max(0.001, mag));
    const phaseDeg = -Math.atan2(r / Q, 1 - r * r) * (180 / Math.PI);
    const damping = 1 / (2 * Q);

    metrics.push({ label: 'Gain at Test Freq', value: gainDb.toFixed(2), unit: 'dB', description: 'Signal attenuation at input frequency' });
    metrics.push({ label: 'Phase Shift', value: phaseDeg.toFixed(1), unit: '°', description: 'Biquad filter phase lag' });
    metrics.push({ label: 'Damping Factor ζ', value: damping.toFixed(3), unit: '', description: '0.707 indicates Butterworth maximally flat response' });
    metrics.push({ label: 'Cutoff Frequency f_c', value: fc.toString(), unit: 'Hz', description: '-3 dB transition bandwidth limit' });
  } else if (simulator.type === 'transmission_line') {
    const ZL = params['loadImpedance'] !== undefined ? params['loadImpedance'] : 50;
    const Z0 = Math.max(1, params['lineImpedance'] || 50);
    const f = Math.max(1, params['frequency'] || 300);
    const l = Math.max(0, params['lineLength'] !== undefined ? params['lineLength'] : 2.0);
    const gamma = (ZL - Z0) / (ZL + Z0);
    const absGamma = Math.abs(gamma);
    const vswr = (1 + absGamma) / Math.max(0.001, 1 - absGamma);
    const returnLoss = absGamma > 0 ? -20 * Math.log10(absGamma) : 99.9;
    const wavelength = 300 / f;

    const betaL = (2 * Math.PI * l) / wavelength;
    const c = Math.cos(betaL);
    const s = Math.sin(betaL);
    const denR = Z0 * c;
    const denI = ZL * s;
    const denSq = Math.max(1e-12, denR * denR + denI * denI);
    const zinR = (Z0 * ZL * c * denR + Z0 * Z0 * s * denI) / denSq;
    const zinX = (Z0 * Z0 * s * denR - Z0 * ZL * c * denI) / denSq;
    const zinMag = Math.hypot(zinR, zinX);
    const zinPhaseDeg = Math.atan2(zinX, zinR) * (180 / Math.PI);
    const gammaLoadPhase = gamma < 0 ? 180 : 0;
    const rawGammaPhase = gammaLoadPhase - (2 * betaL * 180) / Math.PI;
    const gammaPhaseDeg = ((rawGammaPhase + 180) % 360 + 360) % 360 - 180;
    const xSign = zinX >= 0 ? '+' : '-';

    metrics.push({ label: 'Reflection Coeff |Γ|', value: absGamma.toFixed(3), unit: '', description: `∠Γ_in = ${gammaPhaseDeg.toFixed(1)}° (l = ${l.toFixed(2)} m)` });
    metrics.push({ label: 'VSWR', value: vswr.toFixed(2), unit: ':1', description: 'Constant along lossless line (1.0 is ideal)', status: vswr > 2.0 ? 'warning' : 'normal' });
    metrics.push({ label: 'Return Loss', value: returnLoss > 50 ? '>50' : returnLoss.toFixed(1), unit: 'dB', description: 'RF power reflection attenuation' });
    metrics.push({ label: 'Input Impedance Z_in', value: `${zinR.toFixed(1)} ${xSign} j${Math.abs(zinX).toFixed(1)}`, unit: 'Ω', description: `|Z_in| = ${zinMag.toFixed(1)} Ω ∠${zinPhaseDeg.toFixed(1)}° (λ = ${wavelength.toFixed(2)} m)` });
  } else if (simulator.type === 'beam_deflection') {
    const L = params['span'] ?? 6;
    const P = params['pointLoad'] ?? 45;
    const a = Math.min(L, Math.max(0, params['loadPos'] ?? 3));
    const q = params['udl'] ?? 12;
    const b = L - a;

    const R1 = (P * b) / L + (q * L) / 2;
    const R2 = (P * a) / L + (q * L) / 2;
    const maxM = (P * a * b) / L + (q * L * L) / 8;

    const E = 200e9;
    const I = 84.9e-6;
    const delta_mid = (((P * 1000) * Math.min(a, b) * (3 * L * L - 4 * Math.min(a, b) * Math.min(a, b))) / (48 * E * I) + (5 * (q * 1000) * Math.pow(L, 4)) / (384 * E * I)) * 1000;
    const aiscLimit = (L * 1000) / 360;

    metrics.push({ label: 'Peak Bending Moment', value: maxM.toFixed(1), unit: 'kN·m', description: 'Maximum internal flexural bending moment' });
    metrics.push({ label: 'Max Deflection δ', value: delta_mid.toFixed(2), unit: 'mm', description: 'Calculated vertical beam center sag', status: delta_mid > aiscLimit ? 'alert' : 'normal' });
    metrics.push({ label: 'AISC Allowable (L/360)', value: aiscLimit.toFixed(1), unit: 'mm', description: 'AISC 360-16 maximum allowable live deflection' });
    metrics.push({ label: 'Left Reaction Force R₁', value: R1.toFixed(1), unit: 'kN', description: 'Vertical reaction support load at pin' });
  } else if (simulator.type === 'truss') {
    const span = params['span'] ?? 24;
    const H = params['height'] ?? 4.5;
    const P_truck = params['liveLoad'] ?? 80;
    const w_d = params['deadLoad'] ?? 15;
    const bayL = span / 6;

    const R_left = (w_d * span) / 2 + P_truck * 0.65;
    const maxTension = R_left * (span / (4 * H));
    const maxComp = R_left * Math.sqrt(1 + Math.pow(bayL / H, 2));
    const memL = Math.sqrt(bayL * bayL + H * H);
    const P_cr = (Math.PI * Math.PI * 200e9 * 11.5e-6) / (memL * memL * 1000);
    const bucklingFactor = P_cr / Math.max(1, maxComp);

    metrics.push({ label: 'Max Chord Tension', value: maxTension.toFixed(1), unit: 'kN', description: 'Tensile axial force in bottom bay chord' });
    metrics.push({ label: 'Max Web Compression', value: maxComp.toFixed(1), unit: 'kN', description: 'Maximum compressive load in diagonal strut' });
    metrics.push({ label: 'Euler Buckling P_cr', value: P_cr.toFixed(1), unit: 'kN', description: 'Critical column buckling threshold capacity' });
    metrics.push({ label: 'Buckling Safety Margin', value: bucklingFactor.toFixed(2), unit: 'x', description: 'AASHTO member stability factor of safety', status: bucklingFactor < 1.67 ? 'warning' : 'normal' });
  } else if (simulator.type === 'seismic') {
    const pga = params['pga'] || 0.45;
    const freq = params['frequency'] || 1.8;
    const dLead = params['leadCore'] || 120;
    const damping = params['damping'] || 18;

    const tnFixed = 0.45;
    const tnIsolated = 0.45 * Math.sqrt(180 / dLead) * 2.4;
    const baseShearFixed = pga * 9.81 * 450 * 0.85;
    const baseShearIso = baseShearFixed * (1 - damping / 100) * 0.35;
    const roofDrift = (pga * 9.81 / Math.pow(2 * Math.PI * freq, 2)) * 1000 * 0.4;
    const ascePass = roofDrift < 40;

    metrics.push({ label: 'Isolated Period T_n', value: tnIsolated.toFixed(2), unit: 's', description: 'Elongated fundamental vibration period' });
    metrics.push({ label: 'Base Shear Reduction', value: `${(((baseShearFixed - baseShearIso) / baseShearFixed) * 100).toFixed(0)}%`, unit: 'Absorbed', description: 'Lateral earthquake energy mitigated by LRBs' });
    metrics.push({ label: 'Roof Lateral Drift', value: roofDrift.toFixed(1), unit: 'mm', description: 'Peak multi-story horizontal displacement' });
    metrics.push({ label: 'ASCE 7-22 Drift Check', value: ascePass ? 'PASSED (<2%)' : 'EXCEEDED', unit: '', description: 'Inter-story drift ratio check (<2% reference limit)', status: ascePass ? 'normal' : 'alert' });
  } else if (simulator.type === 'mohr_circle') {
    const sx = params['sigmaX'] ?? 140;
    const sy = params['sigmaY'] ?? 50;
    const txy = params['tauXy'] ?? 35;

    const sAvg = (sx + sy) / 2;
    const R = Math.sqrt(Math.pow((sx - sy) / 2, 2) + Math.pow(txy, 2));
    const s1 = sAvg + R;
    const s2 = sAvg - R;
    const tauMax = R;
    const phiSoil = (30 * Math.PI) / 180;
    const tauCapacity = 20 + sAvg * Math.tan(phiSoil);
    const fs = tauCapacity / tauMax;

    metrics.push({ label: 'Major Principal σ₁', value: s1.toFixed(1), unit: 'kPa', description: 'Maximum normal stress along principal axis' });
    metrics.push({ label: 'Minor Principal σ₂', value: s2.toFixed(1), unit: 'kPa', description: 'Minimum normal stress along principal axis' });
    metrics.push({ label: 'Max In-Plane Shear τ_max', value: tauMax.toFixed(1), unit: 'kPa', description: 'Maximum shear stress at 45° to principal plane' });
    metrics.push({ label: 'Mohr-Coulomb Factor of Safety', value: fs.toFixed(2), unit: 'x', description: 'Shear slip failure margin (ASTM D3080)', status: fs < 1.3 ? 'warning' : 'normal' });
  } else if (simulator.type === 'four_bar') {
    const r1 = params['groundL'] || 130;
    const r2 = params['crankR'] || 40;
    const r3 = params['couplerL'] || 120;
    const r4 = params['rockerL'] || 90;
    const s = Math.min(r1, r2, r3, r4);
    const l = Math.max(r1, r2, r3, r4);
    const sumSL = s + l;
    const sumPQ = r1 + r2 + r3 + r4 - sumSL;
    const isGrashof = sumSL <= sumPQ;

    metrics.push({ label: 'Grashof Condition', value: isGrashof ? 'Grashof Class I (Crank-Rocker)' : 'Non-Grashof (Triple Rocker)', unit: '', description: 'Continuous full rotational mobility check', status: isGrashof ? 'normal' : 'warning' });
    metrics.push({ label: 'Shortest Link s', value: s.toFixed(0), unit: 'mm', description: 'Crank driving element length' });
    metrics.push({ label: 'Longest Link l', value: l.toFixed(0), unit: 'mm', description: 'Ground fixed frame base span' });
    metrics.push({ label: 'Mobility Margin', value: (sumPQ - sumSL).toFixed(0), unit: 'mm', description: 'Grashof equation slack threshold' });
  } else if (simulator.type === 'rankine') {
    const P1 = params['boilerP'] ?? 80;
    const T1 = params['turbineInletT'] ?? 480;
    const P2 = params['condenserP'] ?? 0.08;
    const eta_t = (params['turbineEff'] ?? 85) / 100;

    const T1_K = T1 + 273.15;
    const h1 = 2009.5 + 2.09 * T1 - 1.55 * P1 * (600 / T1_K);
    const s1 = 5.69 + 2.09 * Math.log(T1_K / 573.15) - 0.4615 * Math.log(Math.max(0.1, P1) / 80);
    const Tsat2_C = 41.5 + 28.0 * Math.log(Math.max(0.01, P2) / 0.08);
    const hf2 = 4.186 * Tsat2_C;
    const hfg2 = 2501.0 - 2.38 * Tsat2_C;
    const sf2 = 4.186 * Math.log((Tsat2_C + 273.15) / 273.15);
    const sfg2 = hfg2 / (Tsat2_C + 273.15);
    const x2s = Math.max(0.5, Math.min(1.0, (s1 - sf2) / Math.max(0.1, sfg2)));
    const h2s = hf2 + x2s * hfg2;
    const h2 = h1 - eta_t * (h1 - h2s);
    const h3 = hf2;
    const wp = 0.001 * (P1 - P2) * 100;
    const h4 = h3 + wp;
    const wt = h1 - h2;
    const qin = Math.max(1, h1 - h4);
    const eta_th = ((wt - wp) / qin) * 100;
    const bwr = (wp / Math.max(1, wt)) * 100;

    metrics.push({ label: 'Cycle Thermal Efficiency η_th', value: eta_th.toFixed(2), unit: '%', description: 'Thermodynamic steam power cycle conversion' });
    metrics.push({ label: 'Turbine Specific Work W_t', value: wt.toFixed(1), unit: 'kJ/kg', description: 'Shaft enthalpy extraction in turbine' });
    metrics.push({ label: 'Feed Pump Work W_p', value: wp.toFixed(2), unit: 'kJ/kg', description: 'Compressive work on condensed feedwater' });
    metrics.push({ label: 'Back Work Ratio BWR', value: bwr.toFixed(2), unit: '%', description: 'Fraction of gross work consumed by pump' });
  } else if (simulator.type === 'harmonic') {
    const m = params['mass'] || 5;
    const k = params['stiffness'] || 350;
    const c = params['dampingC'] || 8;
    const f_drive = params['driveFreq'] || 1.33;

    const omega_n = Math.sqrt(k / m);
    const fn = omega_n / (2 * Math.PI);
    const zeta = c / (2 * Math.sqrt(k * m));
    const omega = 2 * Math.PI * f_drive;
    const r = omega / omega_n;
    const denom = Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2));
    const M = 1 / Math.max(0.001, denom);
    const phi = Math.atan2(2 * zeta * r, 1 - r * r) * (180 / Math.PI);

    metrics.push({ label: 'Natural Frequency f_n', value: fn.toFixed(2), unit: 'Hz', description: 'Undamped characteristic resonance frequency' });
    metrics.push({ label: 'Damping Ratio ζ', value: zeta.toFixed(3), unit: '', description: 'Viscous damping relative to critical' });
    metrics.push({ label: 'Magnification Factor M', value: M.toFixed(2), unit: 'x', description: 'Steady-state displacement amplitude gain', status: M > 4 ? 'alert' : 'normal' });
    metrics.push({ label: 'Phase Lag φ', value: phi.toFixed(1), unit: '°', description: 'Response delay behind excitation force' });
  } else if (simulator.type === 'spur_gear') {
    const m = params['moduleM'] || 4;
    const z1 = params['teethPinion'] || 18;
    const z2 = params['teethGear'] || 48;
    const alphaDeg = params['pressureAngle'] || 20;
    const N1 = params['inputRpm'] || 600;

    const alpha = (alphaDeg * Math.PI) / 180;
    const d1 = m * z1;
    const d2 = m * z2;
    const C = (d1 + d2) / 2;
    const gearRatio = z2 / z1;
    const pitchVel = (Math.PI * d1 * N1) / 60000;
    const pb = Math.PI * m * Math.cos(alpha);
    const ra1 = d1 / 2 + m;
    const ra2 = d2 / 2 + m;
    const rb1 = (d1 / 2) * Math.cos(alpha);
    const rb2 = (d2 / 2) * Math.cos(alpha);
    const pathContact = Math.sqrt(ra1 * ra1 - rb1 * rb1) + Math.sqrt(ra2 * ra2 - rb2 * rb2) - C * Math.sin(alpha);
    const CR = pathContact / pb;

    metrics.push({ label: 'Gear Ratio i', value: `1:${gearRatio.toFixed(2)}`, unit: '', description: 'Angular speed reduction ratio' });
    metrics.push({ label: 'Contact Ratio CR', value: CR.toFixed(2), unit: '', description: 'Average number of pairs in continuous mesh', status: CR < 1.4 ? 'warning' : 'normal' });
    metrics.push({ label: 'Pitch Line Velocity V_p', value: pitchVel.toFixed(2), unit: 'm/s', description: 'Circumferential tangential mesh speed' });
    metrics.push({ label: 'Center Distance C', value: C.toFixed(1), unit: 'mm', description: 'Shaft axis separation distance' });
  } else if (simulator.type === 'pid') {
    const kp = params['kp'] || 2.4;
    const ti = params['ti'] || 8;
    const td = params['td'] || 0.5;
    const sp = params['setpoint'] || 65;

    metrics.push({ label: 'Proportional Gain K_p', value: kp.toFixed(2), unit: '', description: 'Instantaneous error amplifier' });
    metrics.push({ label: 'Integral Reset Time T_i', value: ti.toFixed(1), unit: 's', description: 'Steady-state offset elimination rate' });
    metrics.push({ label: 'Derivative Rate Time T_d', value: td.toFixed(2), unit: 's', description: 'Error rate-of-change dampener' });
    metrics.push({ label: 'Target Setpoint SP', value: sp.toFixed(0), unit: '%', description: 'Desired regulated process operating target' });
  } else if (simulator.type === 'control_valve') {
    const openPct = params['openingPct'] ?? 60;
    const P1 = params['inletPressure'] ?? 6.0;
    const P2 = params['outletPressure'] ?? 2.5;
    const maxCv = params['maxCv'] ?? 50;

    const deltaP = Math.max(0, P1 - P2);
    const travelNorm = openPct / 100;
    const effCv = openPct <= 0.5 ? 0 : maxCv * Math.pow(50, travelNorm - 1);
    const deltaPChoked = 0.81 * Math.max(0, P1 - 0.96 * 0.023);
    const deltaPEff = Math.min(deltaP, deltaPChoked);
    const Q = effCv * 0.865 * Math.sqrt(deltaPEff);
    const sigmaC = deltaP > 0.01 ? (P1 - 0.023) / deltaP : 99.9;
    const isCavitating = deltaP > 0.01 && sigmaC < 1.5;

    metrics.push({ label: 'Effective Flow Coeff C_v', value: effCv.toFixed(1), unit: '', description: 'Equal-percentage throttling capacity' });
    metrics.push({ label: 'Flow Rate Q', value: Q.toFixed(1), unit: 'm³/h', description: 'Volumetric fluid throughput' });
    metrics.push({ label: 'Pressure Drop ΔP', value: deltaP.toFixed(2), unit: 'bar', description: 'Throttling differential across seat ring' });
    metrics.push({ label: 'Cavitation Index σ_c', value: sigmaC.toFixed(2), unit: '', description: 'Incipient cavitation safety threshold', status: isCavitating ? 'alert' : 'normal' });
  } else if (simulator.type === 'current_loop') {
    const pv = params['processPressure'] ?? 6.5;
    const Rwire = params['wireResistance'] ?? 25;
    const Rload = params['loadResistance'] ?? 250;
    const Vs = params['supplyVoltage'] ?? 24;

    const loopMa = 4 + 16 * (pv / 10);
    const I_amp = loopMa * 1e-3;
    const vWire = I_amp * Rwire;
    const vAdc = I_amp * Rload;
    const vTerm = Vs - vWire - vAdc;
    const margin = vTerm - 11.5;

    metrics.push({ label: 'Loop Current I_loop', value: loopMa.toFixed(2), unit: 'mA', description: 'Linear transmitter process signal (4–20 mA)' });
    metrics.push({ label: 'Transmitter Terminal V_term', value: vTerm.toFixed(2), unit: 'VDC', description: 'Available voltage at 2-wire transmitter', status: margin < 1.0 ? 'warning' : 'normal' });
    metrics.push({ label: 'DCS Input Signal V_adc', value: vAdc.toFixed(2), unit: 'VDC', description: 'Voltage drop across 250Ω precision burden' });
    metrics.push({ label: 'Compliance Margin', value: margin.toFixed(2), unit: 'V', description: 'Headroom above 11.5V min operating threshold' });
  } else if (simulator.type === 'orifice_meter') {
    const d = params['boreD'] || 60;
    const Q = params['flowRateQ'] || 45;
    const rho = params['fluidDensity'] || 1000;
    const tempC = params['temp'] !== undefined ? params['temp'] : 25;
    const D = 100;

    const beta = d / D;
    const A1 = (Math.PI / 4) * Math.pow(D / 1000, 2);
    const v1 = (Q / 3600) / A1;
    const Cd = 0.605;
    const deltaP_mbar = ((0.5 * rho * Math.pow(v1, 2) * (1 - Math.pow(beta, 4))) / (Math.pow(Cd, 2) * Math.pow(beta, 4))) / 100;

    metrics.push({ label: 'Beta Diameter Ratio β', value: beta.toFixed(3), unit: '', description: 'd/D restriction ratio (ISO 5167 recommended 0.2–0.75)' });
    metrics.push({ label: 'Differential Pressure ΔP', value: deltaP_mbar.toFixed(1), unit: 'mbar', description: `Flange tap ΔP at ρ=${rho} kg/m³ (T=${tempC}°C operating context)` });
    metrics.push({ label: 'Discharge Coefficient C_d', value: Cd.toFixed(3), unit: '', description: 'Empirical Stolz discharge calibration' });
    metrics.push({ label: 'Upstream Pipe Velocity', value: v1.toFixed(2), unit: 'm/s', description: 'Mean approach fluid velocity in 100mm line' });
  } else if (simulator.type === 'cstr') {
    const T0 = params['feedTemp'] ?? 300;
    const Tc = params['coolantTemp'] ?? 295;
    const F = params['flowRate'] ?? 15;
    const EaOverR = params['activationEnergy'] ?? 8000;
    const tau = 100 / Math.max(0.5, F); // V = 100 L
    const k0 = 1.2e8 / 60; // s^-1
    let estT = Math.max(250, Tc + 0.5 * (T0 - Tc));
    const UA_rhoCpV = 0.08;
    const deltaT_ad = 140;
    for (let i = 0; i < 20; i++) {
      const kIter = k0 * Math.exp(-EaOverR / Math.max(200, estT));
      const xIter = (kIter * tau) / (1 + kIter * tau);
      const nextT = (T0 / tau + UA_rhoCpV * Tc + deltaT_ad * (xIter / tau)) / (1 / tau + UA_rhoCpV);
      estT = 0.5 * estT + 0.5 * nextT;
    }
    const kRate = k0 * Math.exp(-EaOverR / Math.max(200, estT));
    const conv = (kRate * tau) / (1 + kRate * tau);
    const Da = kRate * tau;

    metrics.push({ label: 'Reactor Core Temp T', value: estT.toFixed(1), unit: 'K', description: 'Internal mixed bulk temperature' });
    metrics.push({ label: 'Reactant Conversion X_A', value: (conv * 100).toFixed(1), unit: '%', description: 'Fraction of reactant A converted to product' });
    metrics.push({ label: 'Reaction Rate r_A', value: (kRate * (1 - conv)).toFixed(3), unit: 'mol/(L·s)', description: 'Arrhenius kinetic reaction rate' });
    metrics.push({ label: 'Damköhler Number Da', value: Da.toFixed(2), unit: '', description: 'Reaction rate over mass convection rate' });
  } else if (simulator.type === 'pn_junction') {
    const Va = params['biasVoltage'] !== undefined ? params['biasVoltage'] : 0.60;
    const logNa = params['acceptorDoping'] !== undefined ? params['acceptorDoping'] : 16;
    const logNd = params['donorDoping'] !== undefined ? params['donorDoping'] : 16;
    const T = Math.max(150, params['temp'] || 300);
    const q = 1.602176634e-19;
    const kB = 1.380649e-23;
    const epsS = 11.7 * 8.854187817e-12;
    const vt = (kB * T) / q;
    const ni_cm3 = 1.5e10 * Math.pow(T / 300, 1.5) * Math.exp((-1.12 * q / (2 * kB)) * (1 / T - 1 / 300));
    const Na_cm3 = Math.pow(10, logNa);
    const Nd_cm3 = Math.pow(10, logNd);
    const vBi = Math.max(0.1, vt * Math.log(Math.max(1.0, (Na_cm3 * Nd_cm3) / (ni_cm3 * ni_cm3))));
    const netBarrier = Math.max(0.02, vBi - Va);
    const wUm = Math.max(1e-4, Math.sqrt(((2 * epsS) / q) * (1 / (Na_cm3 * 1e6) + 1 / (Nd_cm3 * 1e6)) * netBarrier) * 1e6);
    const Is_A = 1e-9 * ((1 / Na_cm3 + 1 / Nd_cm3) / 2e-16) * Math.pow(ni_cm3 / 1.5e10, 2);
    let currentMa = 0;
    if (Va > 0) {
      currentMa = Math.min(250, Is_A * (Math.exp(Math.min(40, Va / (1.15 * vt))) - 1) * 1e3);
    } else {
      currentMa = -Math.max(1e-9, Is_A * 1e3);
    }
    const eMaxKvc = (2 * netBarrier / (wUm * 1e-4)) * 1e-3;

    metrics.push({ label: 'Forward Current I_D', value: currentMa < 0.01 ? '< 0.01' : currentMa.toFixed(2), unit: 'mA', description: 'Shockley minority carrier diffusion current' });
    metrics.push({ label: 'Depletion Width W', value: wUm.toFixed(3), unit: 'µm', description: `V_bi = ${vBi.toFixed(3)} V, space charge thickness` });
    metrics.push({ label: 'Effective Barrier Height', value: netBarrier.toFixed(2), unit: 'eV', description: 'Conduction band electron barrier' });
    metrics.push({ label: 'Peak Junction E-Field', value: eMaxKvc.toFixed(1), unit: 'kV/cm', description: 'Maximum electrostatic gradient at junction' });
  } else if (simulator.type === 'distillation_column') {
    const R = Math.max(0.2, params['refluxRatio'] ?? 2.2);
    const zF = Math.max(0.05, Math.min(0.95, params['feedComposition'] ?? 0.45));
    const alpha = Math.max(1.05, params['relativeVolatility'] ?? 2.4);
    const q = params['feedCondition'] !== undefined ? params['feedCondition'] : 1.0;
    const xD = 0.95;
    const xB = 0.05;
    const vleY = (x: number) => (alpha * x) / (1 + (alpha - 1) * x);
    let xq = zF;
    let yq = vleY(zF);
    if (Math.abs(q - 1.0) < 1e-6) {
      xq = zF;
      yq = vleY(zF);
    } else if (Math.abs(q) < 1e-6) {
      yq = zF;
      xq = zF / (alpha - (alpha - 1) * zF);
    } else {
      const A = (alpha - 1) * q;
      const B = q - (alpha - 1) * zF - alpha * (q - 1);
      const C = -zF;
      const disc = Math.max(0, B * B - 4 * A * C);
      const r1 = (-B + Math.sqrt(disc)) / (2 * A);
      const r2 = (-B - Math.sqrt(disc)) / (2 * A);
      xq = (r1 > 0 && r1 < 1) ? r1 : r2;
      yq = vleY(xq);
    }
    const rMin = Math.max(0.05, (xD - yq) / Math.max(1e-4, yq - xq));
    const isPinched = R <= rMin;
    const xOp = Math.max(xB + 0.001, Math.min(xD - 0.001, (xD * (q - 1) + zF * (R + 1)) / Math.max(0.05, q + R)));
    const yOp = (R / (R + 1)) * xOp + xD / (R + 1);
    const slopeStrip = (yOp - xB) / Math.max(1e-4, xOp - xB);

    let curX = xD;
    let curY = xD;
    let stageCount = 0;
    for (let s = 0; s < 50 && curX > xB; s++) {
      stageCount++;
      const nextX = Math.max(0.01, curY / (alpha - (alpha - 1) * curY));
      let nextY = curY;
      if (nextX >= xOp) {
        nextY = (R / (R + 1)) * nextX + xD / (R + 1);
      } else {
        nextY = xB + slopeStrip * (nextX - xB);
      }
      if (nextX >= curX - 1e-6) break;
      curX = nextX;
      curY = nextY;
    }
    const qReboiler = 125 * (R + 1) * 0.85;

    metrics.push({ label: 'Theoretical Stages N', value: isPinched ? '∞ (Pinch)' : stageCount.toString(), unit: isPinched ? '' : 'trays', description: isPinched ? `Infeasible: R (${R.toFixed(2)}) <= R_min (${rMin.toFixed(2)})` : 'McCabe-Thiele equilibrium stages including reboiler', status: isPinched ? 'alert' : 'normal' });
    metrics.push({ label: 'Min Reflux Ratio R_min', value: rMin.toFixed(2), unit: '', description: `Pinch intersection (${xq.toFixed(3)}, ${yq.toFixed(3)})` });
    metrics.push({ label: 'Distillate Purity xD', value: (xD * 100).toFixed(1), unit: '%', description: 'Overhead light key molar purity' });
    metrics.push({ label: 'Reboiler Heat Duty', value: qReboiler.toFixed(1), unit: 'kW', description: 'Thermal vapor boil-up duty required' });
  } else if (simulator.type === 'heat_exchanger') {
    const ThIn = params['hotInletTemp'] || 140;
    const TcIn = params['coldInletTemp'] || 25;
    const mh = params['hotFlowRate'] || 6.5;
    const mc = params['coldFlowRate'] || 10.0;
    const Ch = mh * 4.18;
    const Cc = mc * 4.18;
    const Cmin = Math.min(Ch, Cc);
    const Cmax = Math.max(Ch, Cc);
    const Cr = Cmin / Cmax;
    const UA = 28.0;
    const NTU = UA / Cmin;
    const expVal = Math.exp(-NTU * (1 - Cr));
    const eff = Cr === 1.0 ? NTU / (1 + NTU) : (1 - expVal) / (1 - Cr * expVal);
    const Q_kW = eff * Cmin * (ThIn - TcIn);
    const ThOut = ThIn - Q_kW / Ch;
    const TcOut = TcIn + Q_kW / Cc;

    metrics.push({ label: 'Heat Duty Q', value: (Q_kW / 1000).toFixed(2), unit: 'MW', description: 'Total thermal energy transferred across tube bundle' });
    metrics.push({ label: 'Effectiveness ε', value: (eff * 100).toFixed(1), unit: '%', description: 'Ratio of actual heat transfer to theoretical maximum' });
    metrics.push({ label: 'Hot Outlet Th,out', value: ThOut.toFixed(1), unit: '°C', description: 'Process fluid temperature exiting tubes' });
    metrics.push({ label: 'Cold Outlet Tc,out', value: TcOut.toFixed(1), unit: '°C', description: 'Cooling fluid temperature exiting shell nozzle' });
  } else if (simulator.type === 'gas_absorption') {
    const G = Math.max(1, params['gasFlow'] || 18);
    const LG = Math.max(0.1, params['liquidGasRatio'] || 2.8);
    const yIn = Math.max(0.001, (params['inletGasConc'] || 8.0) / 100);
    const H = Math.max(0.1, params['henryConstant'] || 1.2);
    const N = 4;
    const A = LG / H;
    let eff: number;
    if (Math.abs(A - 1.0) < 1e-5) {
      eff = N / (N + 1);
    } else {
      const aN1 = Math.pow(A, N + 1);
      eff = (aN1 - A) / (aN1 - 1);
    }
    eff = Math.min(0.999, Math.max(0.01, eff));
    const yOut = yIn * (1 - eff);
    const ratio = yIn / Math.max(1e-9, yOut);
    let NTU: number;
    if (Math.abs(A - 1.0) < 1e-5) {
      NTU = ratio - 1;
    } else {
      const invA = 1 / A;
      NTU = Math.log(Math.max(1e-6, ratio * (1 - invA) + invA)) / (1 - invA);
    }
    const HTU = 0.65;
    const packedHeightZ = NTU * HTU;
    const floodRatio = Math.min(1.2, (G / 38) * Math.sqrt(LG / 2.5) * 0.72);

    metrics.push({ label: 'Removal Efficiency η', value: (eff * 100).toFixed(1), unit: '%', description: A < 1.0 ? `Absorption-limited (A = ${A.toFixed(2)} < 1)` : `Kremser ${N}-stage dilute scrubbing` });
    metrics.push({ label: 'Packed Bed Depth Z', value: packedHeightZ.toFixed(2), unit: 'm', description: 'Required depth of structured/random packing' });
    metrics.push({ label: 'Transfer Units NTU_OG', value: NTU.toFixed(2), unit: '', description: 'Colburn overall gas-phase transfer units' });
    metrics.push({ label: 'Flooding Limit Fraction', value: (floodRatio * 100).toFixed(0), unit: '%', description: 'Sherwood hydrodynamic flooding ratio', status: floodRatio >= 0.85 ? 'alert' : floodRatio >= 0.7 ? 'warning' : 'normal' });
  } else if (simulator.type === 'sic_switching') {
    const Vdc = params['busVoltage'] || 600;
    const IL = params['loadCurrent'] || 35;
    const Rg = params['gateResistance'] || 5;
    const Ls = params['strayInductance'] || 15;
    const Cgd = 45e-12;
    const Vplat = 5.2;
    const Vdrive = 18.0;
    const dvdt_Vns = Math.min(95, ((Vdrive - Vplat) / (Rg * Cgd)) * 1e-9 * 0.28);
    const didt_Ans = Math.min(8.0, (Vdrive - 3.5) / (Rg * 1.5));
    const Vpeak = Vdc + Ls * didt_Ans;
    const Eon_mJ = 0.5 * Vdc * IL * (35 / dvdt_Vns) * 1e-6 * 1000;
    const Eoff_mJ = 0.5 * Vdc * IL * (25 / dvdt_Vns) * 1e-6 * 1000;

    metrics.push({ label: 'Turn-On Loss E_on', value: Eon_mJ.toFixed(2), unit: 'mJ', description: 'Energy dissipated during switch-on interval' });
    metrics.push({ label: 'Turn-Off Loss E_off', value: Eoff_mJ.toFixed(2), unit: 'mJ', description: 'Energy dissipated during switch-off interval' });
    metrics.push({ label: 'Peak Slew Rate dv/dt', value: dvdt_Vns.toFixed(0), unit: 'V/ns', description: 'Drain voltage rate of fall/rise during transition' });
    metrics.push({ label: 'Peak Voltage Overshoot', value: Vpeak.toFixed(0), unit: 'V', description: 'Maximum inductive inductive drain spike (Vdc + Ls*di/dt)' });
  } else if (simulator.type === 'igbt_thermal') {
    const fsw = params['switchingFreq'] || 12;
    const Ic = params['collectorCurrent'] || 90;
    const D = params['dutyCycle'] || 0.55;
    const Rsa = params['heatsinkRth'] || 0.22;
    const Vce = 1.75;
    const Pcond = Vce * Ic * D;
    const Psw = (0.011 * (Ic / 90)) * (fsw * 1000);
    const Ptot = Pcond + Psw;
    const Rjc = 0.18;
    const Rcs = 0.08;
    const Ta = 40.0;
    const Ts = Ta + Ptot * Rsa;
    const Tc = Ts + Ptot * Rcs;
    const Tj = Tc + Ptot * Rjc;
    const margin = 175 - Tj;

    metrics.push({ label: 'Junction Temp Tj', value: Tj.toFixed(1), unit: '°C', description: 'Peak internal silicon active junction temperature', status: Tj > 175 ? 'alert' : Tj > 145 ? 'warning' : 'normal' });
    metrics.push({ label: 'Total Power Loss Ptot', value: Ptot.toFixed(0), unit: 'W', description: 'Combined conduction and switching loss heat generation' });
    metrics.push({ label: 'Case Temp Tc', value: Tc.toFixed(1), unit: '°C', description: 'Module copper baseplate contact temperature' });
    metrics.push({ label: 'SOA Safety Margin', value: margin.toFixed(1), unit: '°C', description: 'Headroom below 175°C maximum rating' });
  } else if (simulator.type === 'mosfet_channel') {
    const Vgs = params['gateVoltage'] !== undefined ? params['gateVoltage'] : 1.8;
    const Vds = Math.max(0, params['drainVoltage'] !== undefined ? params['drainVoltage'] : 1.2);
    const tox = params['oxideThickness'] || 3.2;
    const logNa = params['substrateDoping'] || 17;
    const phiF = 0.0259 * Math.log(Math.pow(10, logNa) / 1.5e10);
    const Cox = (3.9 * 8.854e-14) / (tox * 1e-7);
    const Vfb = -0.85;
    const gamma = Math.sqrt(2 * 11.7 * 8.854e-14 * 1.602e-19 * Math.pow(10, logNa)) / Cox;
    const Vth = Vfb + 2 * phiF + gamma * Math.sqrt(2 * phiF);
    const Voverdrive = Vgs - Vth;
    const isCutoff = Voverdrive <= 0;
    const Vds_sat = Math.max(0.01, Voverdrive);
    const isSaturation = !isCutoff && Vds >= Vds_sat;
    let Id_mA = 0;
    if (!isCutoff) {
      const beta = (380 * Cox * (10 / 0.5)) * 1e3;
      if (!isSaturation) {
        Id_mA = beta * (Voverdrive * Vds - (Vds * Vds) / 2);
      } else {
        Id_mA = 0.5 * beta * Math.pow(Voverdrive, 2);
      }
    }
    const Qinv = isCutoff ? 0 : Cox * Voverdrive * 1e6;

    metrics.push({ label: 'Drain Current ID', value: Id_mA.toFixed(2), unit: 'mA', description: 'Total carrier drift current through channel' });
    metrics.push({ label: 'Threshold Voltage Vth', value: Vth.toFixed(2), unit: 'V', description: 'Gate voltage required for strong surface inversion' });
    metrics.push({ label: 'Inversion Charge Qinv', value: Qinv.toFixed(2), unit: 'µC/cm²', description: 'Mobile 2D electron sheet density under oxide' });
    metrics.push({ label: 'Channel State', value: isCutoff ? 'Cutoff' : isSaturation ? 'Pinch-Off Saturation' : 'Linear Triode', unit: '', description: 'Operating regime along channel' });
  } else if (simulator.type === 'op_amp') {
    const config = Math.round(params['config'] || 0);
    const Rf = (params['rf'] || 10) * 1e3;
    const Rin = (params['rin'] || 2) * 1e3;
    const Vin = params['vin'] || 2.0;
    const freq = params['freq'] || 1000;
    const Vsupply = params['vsupply'] || 15.0;
    const omega = 2 * Math.PI * freq;
    let gain = 1.0;
    if (config === 0) gain = -Rf / Rin;
    else if (config === 1) gain = 1.0 + Rf / Rin;
    else if (config === 2) gain = 1.0 / (omega * Rin * 10e-9);
    else gain = omega * Rf * 10e-9;
    const vOutPeakUnclipped = Math.abs(gain) * Vin;
    const isSaturated = vOutPeakUnclipped >= (Vsupply - 1.2);
    const vOutPeak = Math.min(Vsupply - 1.2, vOutPeakUnclipped);
    const gbwp = 3.0e6;
    const bandwidth = gbwp / Math.max(1, Math.abs(gain));

    metrics.push({ label: 'Voltage Gain Av', value: gain.toFixed(2), unit: 'V/V', description: 'Closed-loop transfer ratio' });
    metrics.push({ label: 'Peak Vout', value: vOutPeak.toFixed(2), unit: 'V', description: 'Output voltage swing after rail limits' });
    metrics.push({ label: 'Saturation State', value: isSaturated ? 'Saturated (Clipping)' : 'Linear Active', unit: '', status: isSaturated ? 'warning' : 'normal', description: 'Operation bounded by Vcc/Vee rails' });
    metrics.push({ label: 'Effective Bandwidth', value: bandwidth >= 1e6 ? `${(bandwidth / 1e6).toFixed(2)} MHz` : `${(bandwidth / 1e3).toFixed(1)} kHz`, unit: '', description: 'Gain-Bandwidth product limit' });
  } else if (simulator.type === 'rc_transient') {
    const circuitType = Math.round(params['circuitType'] || 0);
    const R = params['resistance'] || 100;
    const reactanceVal = params['reactanceVal'] || 100;
    const V0 = params['vSource'] || 10;
    let tau = 0;
    let energy = 0;
    if (circuitType === 0) {
      const C = reactanceVal * 1e-6;
      tau = R * C;
      energy = 0.5 * C * V0 * V0 * 1e3;
    } else {
      const L = reactanceVal * 1e-3;
      tau = L / R;
      const Imax = V0 / R;
      energy = 0.5 * L * Imax * Imax * 1e3;
    }
    metrics.push({ label: 'Time Constant τ', value: tau < 1e-3 ? `${(tau * 1e6).toFixed(1)} µs` : `${(tau * 1e3).toFixed(2)} ms`, unit: '', description: 'Time to reach 63.2% of steady state' });
    metrics.push({ label: 'Rise Time (10%-90%)', value: `${(2.197 * tau * 1e3).toFixed(2)} ms`, unit: '', description: 'Transient slew transition window' });
    metrics.push({ label: 'Settling Time (5τ)', value: `${(5.0 * tau * 1e3).toFixed(2)} ms`, unit: '', description: 'Time to 99.3% completed equilibrium' });
    metrics.push({ label: 'Peak Stored Energy', value: energy.toFixed(2), unit: 'mJ', description: circuitType === 0 ? 'Capacitor electrostatic energy' : 'Inductor magnetic field energy' });
  } else if (simulator.type === 'otto_cycle') {
    const cycleType = Math.round(params['cycleType'] || 0);
    const r = params['compressionRatio'] || (cycleType === 0 ? 9.5 : 17.0);
    const Vd_liters = params['displacement'] || 2.0;
    const rpm = params['rpm'] || 2400;
    const P1_bar = params['pInlet'] || 1.0;
    const T3_K = params['tMax'] || 2200;
    const gamma = 1.4;
    const T1_K = 300;
    const T2 = T1_K * Math.pow(r, gamma - 1);
    const P1 = P1_bar * 1e5;
    const P2 = P1 * Math.pow(r, gamma);
    let P3 = 0;
    let eta = 0;
    const Vd = Vd_liters * 1e-3;
    const V2 = Vd / (r - 1.0);
    const V1 = r * V2;
    const massAir = (P1 * V1) / (287 * T1_K);
    let W_net = 0;
    if (cycleType === 0) {
      P3 = P2 * (T3_K / T2);
      const T4 = T3_K * Math.pow(1.0 / r, gamma - 1.0);
      W_net = massAir * 0.718 * (T3_K - T2 - (T4 - T1_K));
      eta = 1 - 1 / Math.pow(r, gamma - 1);
    } else {
      P3 = P2;
      const rc = T3_K / T2;
      const T4 = T3_K * Math.pow(rc / r, gamma - 1.0);
      W_net = massAir * 1.005 * (T3_K - T2) - massAir * 0.718 * (T4 - T1_K);
      eta = 1 - (1 / Math.pow(r, gamma - 1)) * ((Math.pow(rc, gamma) - 1) / (gamma * (rc - 1)));
    }
    const power_kW = (W_net * (rpm / 120)) / 1000;
    const imep_bar = (W_net * 1e-3) / (Vd * 100);

    metrics.push({ label: 'Thermal Efficiency η_th', value: `${(eta * 100).toFixed(1)}%`, unit: '', description: 'Air-standard ideal cycle thermodynamic efficiency' });
    metrics.push({ label: 'Indicated Power', value: power_kW.toFixed(1), unit: 'kW', description: `${(power_kW * 1.341).toFixed(0)} bhp at ${rpm} RPM` });
    metrics.push({ label: 'Mean Effective Pressure (IMEP)', value: imep_bar.toFixed(2), unit: 'bar', description: 'Average theoretical cylinder working pressure' });
    metrics.push({ label: 'Peak Pressure P_max', value: (P3 / 1e5).toFixed(1), unit: 'bar', description: 'Maximum structural cylinder combustion stress' });
  } else if (simulator.type === 'projectile') {
    const v0 = params['launchVelocity'] ?? 80;
    const angleDeg = params['launchAngle'] ?? 45;
    const h0 = params['launchHeight'] ?? 0;
    const Cd = params['dragCoeff'] ?? 0.47;
    const mass = params['projectileMass'] ?? 2.0;
    const area = params['crossSectionArea'] ?? 0.02;
    const theta = (angleDeg * Math.PI) / 180;
    const g = 9.80665;
    const rho = 1.225;
    const v0x = v0 * Math.cos(theta);
    const v0y = v0 * Math.sin(theta);
    const tFlightVac = (v0y + Math.sqrt(v0y * v0y + 2 * g * h0)) / g;
    const rangeVac = v0x * tFlightVac;

    let posX = 0, posY = h0, vx = v0x, vy = v0y, tSim = 0, apogee = h0;
    const dtSim = 0.01;
    const dragK = (0.5 * rho * Cd * area) / Math.max(1e-6, mass);
    const deriv = (cvx: number, cvy: number) => {
      const vMag = Math.sqrt(cvx * cvx + cvy * cvy);
      return [cvx, cvy, -dragK * vMag * cvx, -g - dragK * vMag * cvy];
    };
    while (posY >= 0 && tSim < 100.0) {
      const prevX = posX, prevY = posY, prevT = tSim;
      const k1 = deriv(vx, vy);
      const k2 = deriv(vx + 0.5 * dtSim * k1[2], vy + 0.5 * dtSim * k1[3]);
      const k3 = deriv(vx + 0.5 * dtSim * k2[2], vy + 0.5 * dtSim * k2[3]);
      const k4 = deriv(vx + dtSim * k3[2], vy + dtSim * k3[3]);
      posX += (dtSim / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      posY += (dtSim / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      vx += (dtSim / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
      vy += (dtSim / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
      tSim += dtSim;
      if (posY > apogee) apogee = posY;
      if (posY < 0) {
        const f = prevY / Math.max(1e-12, prevY - posY);
        posX = prevX + f * (posX - prevX);
        tSim = prevT + f * dtSim;
        posY = 0;
        break;
      }
    }

    metrics.push({ label: 'Max Apogee (Height)', value: apogee.toFixed(1), unit: 'm', description: 'Apex altitude above launch plane' });
    metrics.push({ label: 'Flight Range (Distance)', value: posX.toFixed(1), unit: 'm', description: `Vacuum ideal: ${rangeVac.toFixed(1)} m` });
    metrics.push({ label: 'Total Flight Time', value: tSim.toFixed(2), unit: 's', description: 'Hang time until surface impact' });
    metrics.push({ label: 'Muzzle Velocity v0', value: v0.toFixed(0), unit: 'm/s', description: 'Initial kinetic launch speed' });
  } else if (simulator.type === 'photoelectric') {
    const lambda_nm = params['wavelength'] ?? 380;
    const matIdx = Math.round(params['targetMaterial'] ?? 2);
    const materials = [
      { name: 'Cesium (Cs)', phi: 2.14 },
      { name: 'Potassium (K)', phi: 2.30 },
      { name: 'Sodium (Na)', phi: 2.36 },
      { name: 'Zinc (Zn)', phi: 4.30 },
      { name: 'Platinum (Pt)', phi: 5.65 },
    ];
    const mat = materials[Math.min(materials.length - 1, Math.max(0, matIdx))];
    const h_eVs = 4.135667696e-15;
    const c = 2.99792458e8;
    const photonE_eV = (h_eVs * c) / (lambda_nm * 1e-9);
    const Kmax_eV = Math.max(0, photonE_eV - mat.phi);
    const hasEmission = photonE_eV > mat.phi;

    metrics.push({ label: 'Incident Photon Energy hν', value: photonE_eV.toFixed(2), unit: 'eV', description: `λ = ${lambda_nm.toFixed(0)} nm` });
    metrics.push({ label: 'Work Function Φ', value: mat.phi.toFixed(2), unit: 'eV', description: `${mat.name} electron binding energy` });
    metrics.push({ label: 'Max Kinetic Energy K_max', value: Kmax_eV.toFixed(2), unit: 'eV', description: hasEmission ? 'Photoelectron ejection excess energy' : 'Below threshold frequency (No emission)', status: hasEmission ? 'normal' : 'warning' });
    metrics.push({ label: 'Stopping Potential V_stop', value: Kmax_eV.toFixed(2), unit: 'V', description: 'Retarding voltage required to nullify photocurrent' });
  } else if (simulator.type === 'bode_plot') {
    const K = params['gainK'] || 2.0;
    const wn = params['naturalFreq'] || 10.0;
    const zeta = params['dampingRatio'] || 0.4;
    const wProbe = params['probeFreq'] || 10.0;

    metrics.push({ label: 'DC Gain K', value: `${(20 * Math.log10(K)).toFixed(1)} dB`, unit: '', description: `Linear scale K = ${K.toFixed(1)}` });
    metrics.push({ label: 'Natural Frequency ωn', value: wn.toFixed(1), unit: 'rad/s', description: 'Resonant frequency pole location' });
    metrics.push({ label: 'Damping Ratio ζ', value: zeta.toFixed(2), unit: '', description: zeta < 0.707 ? 'Underdamped resonant peak' : 'Overdamped non-oscillatory' });
    metrics.push({ label: 'Probe Frequency ω', value: wProbe.toFixed(1), unit: 'rad/s', description: 'Frequency response evaluation cursor' });
  } else if (simulator.type === 'transformer_test') {
    const Voc = params['voc'] || 230.0;
    const Ioc = params['ioc'] || 1.2;
    const Poc = params['poc'] || 85.0;
    const Vsc = params['vsc'] || 24.0;
    const Isc = params['isc'] || 10.0;
    const Psc = params['psc'] || 140.0;
    const loadPf = params['loadPowerFactor'] || 0.85;

    const cosPhi0 = Math.min(1.0, Poc / Math.max(1, Voc * Ioc));
    const Ic = Ioc * cosPhi0;
    const Im = Ioc * Math.sqrt(Math.max(0, 1 - cosPhi0 * cosPhi0));
    const Rc = Voc / Math.max(1e-3, Ic);
    const Xm = Voc / Math.max(1e-3, Im);
    const Req = Psc / Math.pow(Math.max(1e-3, Isc), 2);
    const Zsc = Vsc / Math.max(1e-3, Isc);
    const Xeq = Math.sqrt(Math.max(0, Zsc * Zsc - Req * Req));

    const S_va = Voc * Isc;
    const Pout = S_va * loadPf;
    const Pcu = Math.pow(1.0, 2) * Psc;
    const eta = (Pout / (Pout + Poc + Pcu)) * 100.0;
    const vReg = ((Req * loadPf + Xeq * Math.sin(Math.acos(loadPf))) / Voc) * 100.0;

    metrics.push({ label: 'Full-Load Efficiency η', value: `${eta.toFixed(2)}%`, unit: '', description: `Rated output at ${loadPf.toFixed(2)} PF` });
    metrics.push({ label: 'Voltage Regulation', value: `${vReg.toFixed(2)}%`, unit: '', description: 'Secondary terminal voltage drop from no-load to full-load' });
    metrics.push({ label: 'Core Loss Branch (Rc || Xm)', value: `${Rc.toFixed(0)}Ω || j${Xm.toFixed(0)}Ω`, unit: '', description: `Exciting current I0 = ${Ioc.toFixed(2)} A (PF = ${cosPhi0.toFixed(2)})` });
    metrics.push({ label: 'Equivalent Series (Req + jXeq)', value: `${Req.toFixed(2)}Ω + j${Xeq.toFixed(2)}Ω`, unit: '', description: `Impedance voltage Z_k = ${((Zsc / (Voc / Isc)) * 100).toFixed(1)}%` });
  } else if (simulator.type === 'dc_motor') {
    const Vt = params['armatureVoltage'] || 220.0;
    const If_rel = params['fieldCurrentRel'] || 1.0;
    const Ra_ext = params['extArmatureR'] || 0.0;
    const TL = params['loadTorque'] || 25.0;

    const Ra = 0.6 + Ra_ext;
    const KePhi = 1.05 * If_rel;
    const Ia = TL / Math.max(0.01, KePhi);
    const Eb = Math.max(0, Vt - Ia * Ra);
    const omega = Eb / Math.max(0.01, KePhi);
    const rpm = (omega * 60.0) / (2.0 * Math.PI);
    const Pout = TL * omega;
    const Pin = Vt * Ia + (220.0 * 1.5 * If_rel);
    const eta = (Pout / Math.max(1, Pin)) * 100.0;

    metrics.push({ label: 'Shaft Speed N', value: `${rpm.toFixed(0)} RPM`, unit: '', description: `Angular velocity ω = ${omega.toFixed(1)} rad/s` });
    metrics.push({ label: 'Armature Current Ia', value: `${Ia.toFixed(1)} A`, unit: '', description: `Back-EMF Eb = ${Eb.toFixed(1)} V`, status: Ia > 45 ? 'alert' : 'normal' });
    metrics.push({ label: 'Shaft Power P_shaft', value: `${(Pout / 1000.0).toFixed(2)} kW`, unit: '', description: `${(Pout / 745.7).toFixed(1)} Horsepower developed` });
    metrics.push({ label: 'Motor Efficiency η', value: `${eta.toFixed(1)}%`, unit: '', description: `Electromechanical conversion at ${TL.toFixed(1)} Nm` });
  } else if (simulator.type === 'induction_motor') {
    const VL = params['appliedVoltage'] || 400.0;
    const P = Math.round(params['poles'] || 4);
    const R1 = params['rStator'] || 0.4;
    const X1 = params['xStator'] || 0.8;
    const R2 = params['rRotor'] || 0.35;
    const X2 = params['xRotor'] || 0.75;
    const s = params['slip'] !== undefined ? params['slip'] : 0.04;

    const f = 50.0;
    const Ns = (120.0 * f) / P;
    const ws = (4.0 * Math.PI * f) / P;
    const V1ph = VL / Math.sqrt(3.0);
    const Xeq = X1 + X2;
    const sMax = R2 / Math.sqrt(R1 * R1 + Xeq * Xeq);
    const Tmax = (3.0 * V1ph * V1ph) / (2.0 * ws * (R1 + Math.sqrt(R1 * R1 + Xeq * Xeq)));

    const r2Eff = R2 / Math.max(1e-4, s);
    const i2 = V1ph / Math.sqrt(Math.pow(R1 + r2Eff, 2) + Xeq * Xeq);
    const T_dev = (3.0 * i2 * i2 * r2Eff) / ws;
    const Nr = Ns * (1.0 - s);
    const P_mechKw = (T_dev * (Nr * 2.0 * Math.PI / 60.0)) / 1000.0;

    metrics.push({ label: 'Developed Torque T_dev', value: T_dev.toFixed(1), unit: 'Nm', description: `Slip s = ${(s * 100).toFixed(1)}%` });
    metrics.push({ label: 'Rotor Speed Nr', value: `${Nr.toFixed(0)} RPM`, unit: '', description: `Synchronous speed Ns = ${Ns.toFixed(0)} RPM` });
    metrics.push({ label: 'Breakdown Torque T_max', value: Tmax.toFixed(1), unit: 'Nm', description: `Pull-out slip s_max = ${(sMax * 100).toFixed(1)}%` });
    metrics.push({ label: 'Mechanical Power P_mech', value: P_mechKw.toFixed(2), unit: 'kW', description: `${(P_mechKw * 1.341).toFixed(1)} HP shaft mechanical output` });
  } else if (simulator.type === 'solar_pv') {
    const G = params['irradiance'] || 1000.0;
    const Tc = params['cellTemp'] !== undefined ? params['cellTemp'] : 25.0;
    const Ns = Math.round(params['seriesCells'] || 60);
    const Rs = Math.max(1e-4, params['rSeries'] !== undefined ? params['rSeries'] : 0.25);
    const Rsh = Math.max(1.0, params['rShunt'] !== undefined ? params['rShunt'] : 350.0);

    const Tk = Tc + 273.15;
    const q = 1.602176634e-19;
    const kB = 1.380649e-23;
    const A = 1.25;
    const Vt = (kB * Tk) / q;
    const nNsVt = Ns * A * Vt;
    const Iph = (9.2 + 0.0005 * (Tk - 298.15)) * (G / 1000.0);
    const I0 = 2.78e-8 * Math.pow(Tk / 298.15, 3) * Math.exp((q * 1.12 / (A * kB)) * (1.0 / 298.15 - 1.0 / Tk));

    const solveCurrentAtV = (v: number) => {
      const rhsAtZero = Iph - I0 * (Math.exp(Math.min(50, v / nNsVt)) - 1.0) - v / Rsh;
      if (rhsAtZero <= 0) return 0;
      let lo = 0;
      let hi = Iph;
      for (let iter = 0; iter < 40; iter++) {
        const mid = 0.5 * (lo + hi);
        const vPlusIRs = v + mid * Rs;
        const rhs = Iph - I0 * (Math.exp(Math.min(50, vPlusIRs / nNsVt)) - 1.0) - vPlusIRs / Rsh;
        if (mid - rhs < 0) lo = mid;
        else hi = mid;
      }
      return 0.5 * (lo + hi);
    };

    let vLo = 0;
    let vHi = Math.max(10, Ns * 0.9);
    for (let iter = 0; iter < 40; iter++) {
      const vMid = 0.5 * (vLo + vHi);
      const iZero = Iph - I0 * (Math.exp(Math.min(50, vMid / nNsVt)) - 1.0) - vMid / Rsh;
      if (iZero > 0) vLo = vMid;
      else vHi = vMid;
    }
    const Voc = 0.5 * (vLo + vHi);
    const Isc = solveCurrentAtV(0);
    let Pmax = 0;
    let Vmpp = 0;
    let Impp = 0;
    for (let s = 0; s <= 60; s++) {
      const v = (s / 60) * Voc;
      const i = solveCurrentAtV(v);
      const p = v * i;
      if (p > Pmax) { Pmax = p; Vmpp = v; Impp = i; }
    }
    const FF = (Pmax / Math.max(0.1, Voc * Isc)) * 100.0;
    const modEff = (Pmax / Math.max(1, Ns * 0.024 * G)) * 100.0;

    metrics.push({ label: 'Peak Power P_max (MPP)', value: Pmax.toFixed(1), unit: 'W', description: `Vmpp = ${Vmpp.toFixed(1)} V, Impp = ${Impp.toFixed(2)} A` });
    metrics.push({ label: 'Open-Circuit Voltage Voc', value: Voc.toFixed(1), unit: 'V', description: 'Zero current terminal potential' });
    metrics.push({ label: 'Short-Circuit Current Isc', value: Isc.toFixed(2), unit: 'A', description: 'Zero voltage terminal current' });
    metrics.push({ label: 'Fill Factor (FF)', value: `${FF.toFixed(1)}%`, unit: '', description: `Module efficiency η = ${modEff.toFixed(1)}%` });
  } else if (simulator.type === 'centrifugal_pump') {
    const N = params['pumpSpeed'] || 1750.0;
    const D_mm = params['impellerDia'] || 220.0;
    const Hstat = params['staticHead'] ?? 15.0;
    const kPipe = params['systemResistanceK'] || 0.004;

    const N_ratio = N / 1750.0;
    const D_ratio = D_mm / 220.0;
    const H0 = 42.0 * Math.pow(N_ratio * D_ratio, 2);
    const Qmax = 95.0 * N_ratio * Math.pow(D_ratio, 3);
    const kp = (H0 * 0.75) / Math.pow(Math.max(1, Qmax), 2);

    let Qop = 0;
    let Hop = Hstat;
    if (H0 > Hstat) {
      Qop = Math.sqrt((H0 - Hstat) / (kp + kPipe));
      Hop = Hstat + kPipe * Qop * Qop;
    }
    const Qbep = Qmax * 0.65;
    const etaMax = 0.78;
    const qNorm = Qop / Math.max(1, Qbep);
    const etaHyd = Math.max(0.1, Math.min(etaMax, 4.0 * etaMax * qNorm * (1.0 - 0.5 * qNorm)));
    const PshaftKw = (1000.0 * 9.81 * (Qop / 3600.0) * Hop) / (1000.0 * etaHyd);
    const npshReq = 1.2 + 2.5 * Math.pow(Qop / Math.max(1, Qbep), 2);

    metrics.push({ label: 'Operating Flow Q_duty', value: Qop.toFixed(1), unit: 'm³/h', description: 'System curve intersection operating discharge' });
    metrics.push({ label: 'Total Dynamic Head H_duty', value: Hop.toFixed(1), unit: 'm', description: `Static lift: ${Hstat.toFixed(1)}m + Friction head` });
    metrics.push({ label: 'Shaft Brake Power BHP', value: PshaftKw.toFixed(2), unit: 'kW', description: `${(PshaftKw * 1.341).toFixed(1)} HP motor demand` });
    metrics.push({ label: 'Pump Efficiency η', value: `${(etaHyd * 100).toFixed(1)}%`, unit: '', description: `BEP: ${Qbep.toFixed(0)} m³/h, NPSHr: ${npshReq.toFixed(1)}m` });
  } else if (simulator.type === 'refrigeration_cycle') {
    const Tevap = params['evapTemp'] !== undefined ? params['evapTemp'] : -5.0;
    const Tcond = params['condTemp'] !== undefined ? params['condTemp'] : 45.0;
    const dSub = params['subcooling'] ?? 5.0;
    const dSup = params['superheat'] || 6.0;
    const etaIsen = (params['compressorEff'] || 75.0) / 100.0;
    const Qcap = params['coolingCapacityKw'] || 10.0;

    const Pevap = Math.exp(10.5 - 2400.0 / (Tevap + 273.15));
    const Pcond = Math.exp(10.5 - 2400.0 / (Tcond + 273.15));
    const h1 = 398.0 + 0.85 * (Tevap + dSup);
    const h2s = h1 + 35.0 * Math.pow(Pcond / Math.max(0.1, Pevap), 0.28);
    const h2 = h1 + (h2s - h1) / etaIsen;
    const h3 = 200.0 + 1.4 * (Tcond - dSub);
    const h4 = h3;

    const qEvap = h1 - h4;
    const wComp = h2 - h1;
    const copR = Math.max(0.1, qEvap / Math.max(0.1, wComp));
    const copHp = copR + 1.0;
    const copCarnot = (Tevap + 273.15) / Math.max(1, (Tcond - Tevap));
    const etaII = (copR / copCarnot) * 100.0;
    const mFlow = Qcap / Math.max(1, qEvap);
    const PcompKw = mFlow * wComp;

    metrics.push({ label: 'Cooling COP (COP_R)', value: copR.toFixed(2), unit: '', description: `Heating COP_HP = ${copHp.toFixed(2)}` });
    metrics.push({ label: 'Compressor Power', value: PcompKw.toFixed(2), unit: 'kW', description: `Electric input for ${Qcap.toFixed(1)} kW cooling load` });
    metrics.push({ label: 'Carnot 2nd-Law Efficiency', value: `${etaII.toFixed(1)}%`, unit: '', description: `Carnot ideal limit COP = ${copCarnot.toFixed(2)}` });
    metrics.push({ label: 'Refrigerant Mass Flow', value: (mFlow * 3600.0).toFixed(1), unit: 'kg/h', description: `Pressures: ${Pevap.toFixed(1)} / ${Pcond.toFixed(1)} bar` });
  } else if (simulator.type === 'root_locus') {
    const K = params['gainK'] || 5.0;
    const p1 = params['pole1'] !== undefined ? params['pole1'] : 0.0;
    const p2 = params['pole2'] !== undefined ? params['pole2'] : -2.0;
    const p3 = params['pole3'] !== undefined ? params['pole3'] : -5.0;
    const z1 = params['zero1'] !== undefined ? params['zero1'] : -4.0;
    const sigmaA = ((p1 + p2 + p3) - z1) / 2.0;

    const c2 = -(p1 + p2 + p3);
    const c1 = (p1 * p2 + p2 * p3 + p3 * p1) + K;
    const c0 = -(p1 * p2 * p3) - K * z1;
    const Q_cardan = (3 * c1 - c2 * c2) / 9.0;
    const R_cardan = (9 * c2 * c1 - 27 * c0 - 2 * c2 * c2 * c2) / 54.0;
    const D_cardan = Q_cardan * Q_cardan * Q_cardan + R_cardan * R_cardan;
    let r2 = { re: 0, im: 0 };
    if (D_cardan >= 0) {
      const S_val = Math.cbrt(R_cardan + Math.sqrt(D_cardan));
      const T_val = Math.cbrt(R_cardan - Math.sqrt(D_cardan));
      r2.re = -c2 / 3.0 - (S_val + T_val) / 2.0;
      r2.im = (Math.sqrt(3.0) / 2.0) * (S_val - T_val);
    } else {
      const theta_cardan = Math.acos(R_cardan / Math.sqrt(-Q_cardan * Q_cardan * Q_cardan));
      r2.re = 2 * Math.sqrt(-Q_cardan) * Math.cos((theta_cardan + 2 * Math.PI) / 3.0) - c2 / 3.0;
      r2.im = 0;
    }
    const isStable = r2.re < 0;
    const domWn = Math.sqrt(r2.re * r2.re + r2.im * r2.im);
    const domZeta = domWn > 0 ? -r2.re / domWn : 1.0;

    metrics.push({ label: 'Closed-Loop Stability', value: isStable ? 'Asymptotically Stable' : 'Unstable (RHP Poles)', unit: '', status: isStable ? 'normal' : 'alert', description: 'All roots Re(s) < 0' });
    metrics.push({ label: 'Dominant Pole Pair', value: `${r2.re.toFixed(2)} ± j${Math.abs(r2.im).toFixed(2)}`, unit: '', description: `Natural frequency ωn = ${domWn.toFixed(2)} rad/s` });
    metrics.push({ label: 'Dominant Damping ζ', value: domZeta.toFixed(2), unit: '', description: `Estimated overshoot = ${(Math.exp(-Math.PI * domZeta / Math.sqrt(Math.max(0.01, 1 - domZeta * domZeta))) * 100).toFixed(1)}%` });
    metrics.push({ label: 'Asymptote Centroid σ_a', value: sigmaA.toFixed(2), unit: '', description: 'Angles = ±90° to infinity' });
  } else if (simulator.type === 'batch_pfr') {
    const reactorType = Math.round(params['reactorType'] || 0);
    const order = Math.round(params['order'] || 1);
    const k0 = params['kRate'] || 0.05;
    const tempC = params['tempC'] || 65.0;
    const Ea = (params['actEnergy'] || 45.0) * 1e3;
    const Ca0 = params['ca0'] || 2.0;
    const t_or_V = params['volOrTime'] || 30.0;

    const R_gas = 8.314462;
    const T_ref = 323.15;
    const Tk = tempC + 273.15;
    const k = k0 * Math.exp((-Ea / R_gas) * (1.0 / Tk - 1.0 / T_ref));
    let Xa = 0;
    if (order === 1) {
      Xa = 1.0 - Math.exp(-k * t_or_V);
    } else {
      Xa = (k * Ca0 * t_or_V) / (1.0 + k * Ca0 * t_or_V);
    }
    const Ca = Ca0 * (1.0 - Xa);
    const Cb = Ca0 * Xa;
    const Da = order === 1 ? k * t_or_V : k * Ca0 * t_or_V;

    metrics.push({ label: 'Fractional Conversion X_A', value: `${(Xa * 100).toFixed(1)}%`, unit: '', description: `Reactant consumed in ${t_or_V.toFixed(0)} ${reactorType === 0 ? 'min' : 'L'}` });
    metrics.push({ label: 'Effluent Conc C_A', value: Ca.toFixed(3), unit: 'mol/L', description: `Initial C_A0 = ${Ca0.toFixed(2)} mol/L` });
    metrics.push({ label: 'Product Conc C_B', value: Cb.toFixed(3), unit: 'mol/L', description: `Reaction rate r_A = ${(k * Ca).toFixed(4)} mol/(L·min)` });
    metrics.push({ label: 'Damköhler Number Da', value: Da.toFixed(2), unit: '', description: `Rate constant k(T) = ${k.toFixed(4)} at ${tempC.toFixed(0)}°C` });
  } else if (simulator.type === 'rc_beam') {
    const b = params['beamWidth'] || 300.0;
    const depthH = params['beamDepth'] || 500.0;
    const cover = params['cover'] || 40.0;
    const fc = params['fc'] || 30.0;
    const fy = params['fy'] || 500.0;
    const nBars = Math.round(params['rebarCount'] || 4);
    const dBar = params['barDiameter'] || 20.0;
    const Mu = params['appliedMoment'] || 180.0;

    const d = depthH - cover - dBar / 2.0;
    const Ast = nBars * (Math.PI * dBar * dBar / 4.0);
    const a = (Ast * fy) / (0.85 * fc * b);
    const beta1 = Math.max(0.65, Math.min(0.85, 0.85 - 0.05 * ((fc - 28.0) / 7.0)));
    const c = a / beta1;
    const eps_c = 0.003;
    const eps_t = eps_c * (d - c) / Math.max(1, c);
    const isTensionControlled = eps_t >= 0.005;
    const phi = isTensionControlled ? 0.90 : Math.max(0.65, 0.65 + (eps_t - 0.002) * (0.25 / 0.003));
    const Mn = (Ast * fy * (d - a / 2.0)) * 1e-6;
    const phiMn = phi * Mn;
    const utilization = (Mu / Math.max(1, phiMn)) * 100.0;
    const isSafe = utilization <= 100.0;

    metrics.push({ label: 'Design Capacity φMn', value: phiMn.toFixed(1), unit: 'kNm', description: `Nominal Mn = ${Mn.toFixed(1)} kNm, Strength reduction φ = ${phi.toFixed(2)}` });
    metrics.push({ label: 'Moment Demand Mu', value: Mu.toFixed(1), unit: 'kNm', description: `Section Utilization = ${utilization.toFixed(1)}%`, status: isSafe ? 'normal' : 'alert' });
    metrics.push({ label: 'Neutral Axis Depth c', value: `${c.toFixed(1)} mm`, unit: '', description: `Whitney block a = ${a.toFixed(1)} mm (d = ${d.toFixed(0)} mm)` });
    metrics.push({ label: 'Steel Strain ε_t', value: eps_t.toFixed(4), unit: '', description: isTensionControlled ? 'Tension-Controlled Ductile Failure' : 'Transition / Compression Failure', status: isTensionControlled ? 'normal' : 'warning' });
  } else if (simulator.type === 'column_buckling') {
    const L = params['length'] ?? 6.0;
    const P = params['axialLoad'] ?? 3500.0;
    const K = params['kFactor'] ?? 1.0;
    const E_GPa = params['elasticModulus'] ?? 200.0;
    const Iy_1e6 = params['momentOfInertia'] ?? 151.0;
    const delta0 = params['imperfection'] ?? 12.0;

    const KL = K * L;
    const Pcr_kN = (Math.PI * Math.PI * (E_GPa * 1e9) * (Iy_1e6 * 1e-6)) / (KL * KL) / 1000.0;
    const loadRatio = P / Math.max(1, Pcr_kN);
    const pDeltaAmp = loadRatio < 0.98 ? 1.0 / (1.0 - loadRatio) : 50.0;
    const ry_cm = Math.sqrt(Iy_1e6 / 1.71);
    const slenderness = (KL * 100.0) / Math.max(0.1, ry_cm);
    const isSafe = P < Pcr_kN;

    metrics.push({ label: 'Euler Critical P_cr', value: Pcr_kN.toFixed(0), unit: 'kN', description: `Effective length KL = ${KL.toFixed(2)}m (K=${K.toFixed(2)})` });
    metrics.push({ label: 'Slenderness Ratio λ', value: slenderness.toFixed(1), unit: '', description: slenderness > 113 ? 'Elastic Euler Buckling Governs' : 'Inelastic Johnson Yield Buckling' });
    metrics.push({ label: 'P-Δ Amplification', value: `${pDeltaAmp.toFixed(2)}×`, unit: '', description: `Total lateral sway = ${(delta0 * pDeltaAmp).toFixed(1)} mm`, status: isSafe ? 'normal' : 'alert' });
    metrics.push({ label: 'Axial Load Ratio', value: `${(loadRatio * 100).toFixed(1)}%`, unit: '', description: isSafe ? 'Column Structurally Stable (P < Pcr)' : 'CRITICAL BUCKLING INSTABILITY (P ≥ Pcr)', status: isSafe ? 'normal' : 'alert' });
  } else if (simulator.type === 'liquid_extraction') {
    const F = params['feedRate'] || 1000.0;
    const xF = (params['soluteFeedConc'] || 30.0) / 100.0;
    const S = params['solventRate'] || 1200.0;
    const m = params['partitionCoeff'] || 1.15;
    const rec = (params['targetRecovery'] || 95.0) / 100.0;

    const Ef = (m * S) / Math.max(1, F);
    const xR = xF * (1.0 - rec);
    let N = 4.8;
    if (Ef > 1.01) {
      const num = ((1.0 - 1.0 / Ef) * (xF / Math.max(0.001, xR))) + (1.0 / Ef);
      N = Math.max(1.0, Math.log(num) / Math.log(Ef));
    }
    const E1 = (F * xF * rec) + S;

    metrics.push({ label: 'Theoretical Stages N', value: N.toFixed(1), unit: 'stages', description: `${Math.ceil(N)} actual equilibrium stages required` });
    metrics.push({ label: 'Solute Recovery', value: `${(rec * 100).toFixed(1)}%`, unit: '', description: `Raffinate effluent x_R = ${(xR * 100).toFixed(2)} wt%` });
    metrics.push({ label: 'Extraction Factor Ef', value: Ef.toFixed(2), unit: '', description: Ef > 1.3 ? 'Optimal Capacity (Ef > 1.3)' : 'Suboptimal Stripping Capacity', status: Ef > 1.0 ? 'normal' : 'warning' });
    metrics.push({ label: 'Extract Flow E1', value: E1.toFixed(0), unit: 'kg/h', description: `Solute enriched extract product phase` });
  } else if (simulator.type === 'quantum_tunneling') {
    const V0_eV = Math.max(0.05, params['barrierHeight'] ?? 0.25);
    const d_nm = Math.max(0.5, params['barrierWidth'] ?? 2.8);
    const w = Math.max(1.0, params['wellWidth'] ?? 4.8);
    const Va = params['biasVoltage'] ?? 0.14;
    const T = params['tempK'] ?? 300.0;

    const m_star = 0.067 * 9.1093837e-31;
    const hbar = 1.054571817e-34;
    const q = 1.602176634e-19;
    const kB = 1.380649e-23;
    const V0_J = V0_eV * q;
    const d_m = d_nm * 1e-9;
    const w_m = w * 1e-9;

    const E1_inf_J = (Math.PI * Math.PI * hbar * hbar) / (2.0 * m_star * w_m * w_m);
    let eLo = 1e-4 * V0_J;
    let eHi = Math.min(V0_J * 0.9999, E1_inf_J * 0.9999);
    for (let iter = 0; iter < 40; iter++) {
      const eMid = 0.5 * (eLo + eHi);
      const kWell = Math.sqrt(2.0 * m_star * eMid) / hbar;
      if (Math.tan(kWell * w_m * 0.5) < Math.sqrt((V0_J - eMid) / eMid)) eLo = eMid;
      else eHi = eMid;
    }
    const E1_J = 0.5 * (eLo + eHi);
    const E1_meV = (E1_J / q) * 1000.0;
    const Vpeak = (2.0 * E1_J) / q;

    const calcSingleBarrierT = (E_J: number) => {
      const eSafe = Math.max(1e-4 * q, E_J);
      if (eSafe < V0_J - 1e-6 * q) {
        const kappa = Math.sqrt(2.0 * m_star * (V0_J - eSafe)) / hbar;
        const s = Math.sinh(Math.min(30.0, kappa * d_m));
        return 1.0 / (1.0 + (V0_J * V0_J * s * s) / (4.0 * eSafe * (V0_J - eSafe)));
      }
      const k2 = Math.sqrt(2.0 * m_star * Math.max(0, eSafe - V0_J)) / hbar;
      const s = Math.sin(k2 * d_m);
      return 1.0 / (1.0 + (V0_J * V0_J * s * s) / Math.max(1e-40, 4.0 * eSafe * (eSafe - V0_J)));
    };

    const E_inc_J = Math.max(0.005 * q, (0.5 * Va) * q + 0.5 * kB * T);
    const tSingleInc = calcSingleBarrierT(E_inc_J);
    const tSingleRes = calcSingleBarrierT(E1_J);
    const gamma_eV = Math.max(0.002, (E1_meV / 1000.0) * tSingleRes * 2.5 + 0.00015 * (T / 300.0));
    const detuning_eV = 0.5 * (Va - Vpeak);
    const lorentz = (gamma_eV * gamma_eV * 0.25) / (detuning_eV * detuning_eV + gamma_eV * gamma_eV * 0.25);
    const transCoeff = Math.min(1.0, tSingleInc + (1.0 - tSingleInc) * lorentz);

    const isResonant = Math.abs(Va - Vpeak) < Math.max(0.025, gamma_eV * 1.5);
    const pvcr = Math.max(1.5, (6.8 * (300.0 / Math.max(50.0, T))) * Math.min(2.0, 0.5 / Math.max(0.05, tSingleRes + 0.08)));

    metrics.push({ label: 'Peak-to-Valley PVCR', value: `${pvcr.toFixed(2)}:1`, unit: '', description: T <= 100 ? 'Cryogenic High PVCR Sharp NDR' : 'Room Temperature Phonon Damping' });
    metrics.push({ label: 'Peak Voltage V_peak', value: Vpeak.toFixed(3), unit: 'V', description: `Resonant alignment at Va = 2E1/e` });
    metrics.push({ label: 'Bound State Energy E1', value: E1_meV.toFixed(1), unit: 'meV', description: `Finite-well ground state (${w.toFixed(1)}nm, V0=${V0_eV.toFixed(2)}eV)` });
    metrics.push({ label: 'Tunneling Transm T(E)', value: transCoeff < 0.01 ? transCoeff.toExponential(2) : transCoeff.toFixed(3), unit: '', description: isResonant ? 'Resonant Transmission Peak (NDR Onset)' : `Evanescent attenuation (d=${d_nm.toFixed(1)}nm)`, status: isResonant ? 'normal' : 'warning' });
  } else if (simulator.type === 'power_factor') {
    const P = params['activePowerKw'] ?? 250.0;
    const pf1 = Math.min(0.999, Math.max(0.3, params['initialPf'] ?? 0.72));
    const pf2 = Math.min(1.0, Math.max(pf1, params['targetPf'] ?? 0.96));
    const VL = params['lineVoltage'] ?? 400.0;
    const f = params['frequency'] ?? 50.0;
    const Q1 = P * Math.tan(Math.acos(pf1));
    const Q2 = P * Math.tan(Math.acos(pf2));
    const Qc = Math.max(0, Q1 - Q2);
    const S1 = P / pf1;
    const S2 = P / pf2;
    const I1 = (S1 * 1000) / (Math.sqrt(3) * VL);
    const I2 = (S2 * 1000) / (Math.sqrt(3) * VL);
    const iSavePct = I1 > 0 ? ((I1 - I2) / I1) * 100 : 0;
    const cDeltaUf = ((Qc * 1000) / (3 * 2 * Math.PI * f * VL * VL)) * 1e6;

    metrics.push({ label: 'Required Cap Bank Q_C', value: Qc.toFixed(1), unit: 'kVAR', description: `Reduces Q from ${Q1.toFixed(1)} to ${Q2.toFixed(1)} kVAR` });
    metrics.push({ label: 'Compensated Apparent S₂', value: S2.toFixed(1), unit: 'kVA', description: `Reduced from ${S1.toFixed(1)} kVA` });
    metrics.push({ label: 'Line Current Reduction', value: iSavePct.toFixed(1), unit: '%', description: `${I1.toFixed(1)} A -> ${I2.toFixed(1)} A at ${VL} V`, status: pf2 < 0.90 ? 'warning' : 'normal' });
    metrics.push({ label: 'Delta Capacitance C_Δ', value: cDeltaUf.toFixed(1), unit: 'µF', description: `Per-phase Δ bank rating at ${f} Hz` });
  } else if (simulator.type === 'pipe_flow') {
    const Q_m3h = params['flowRateM3h'] ?? 45.0;
    const D_mm = params['pipeDiaMm'] ?? 100.0;
    const L_m = params['pipeLengthM'] ?? 100.0;
    const eps_mm = params['roughnessMm'] ?? 0.045;
    const mu_cp = params['viscosityCp'] ?? 1.0;
    const rho = 998.2, g = 9.80665, D = D_mm / 1000.0, eps = eps_mm / 1000.0, mu = mu_cp * 1e-3;
    const vel = (Q_m3h / 3600.0) / Math.max(1e-9, (Math.PI * D * D) / 4.0);
    const Re = (rho * vel * D) / Math.max(1e-9, mu);
    const relRough = eps / D;
    let f = 0.02, regime = 'Turbulent';
    if (Re < 2300) {
      f = 64.0 / Math.max(1.0, Re);
      regime = 'Laminar';
    } else {
      if (Re < 4000) regime = 'Transitional';
      let x = Math.max(1.0, -1.8 * Math.log10(Math.pow(relRough / 3.7, 1.11) + 6.9 / Re));
      for (let i = 0; i < 4; i++) {
        const arg = relRough / 3.7 + (2.51 * x) / Re;
        x = x - (x + 2.0 * Math.log10(arg)) / (1.0 + (2.0 * 2.51) / (Re * Math.LN10 * arg));
      }
      f = 1.0 / (x * x);
    }
    const hf = f * (L_m / D) * ((vel * vel) / (2.0 * g));
    const deltaP_kPa = (rho * g * hf) / 1000.0;

    metrics.push({ label: 'Reynolds Number Re', value: Re >= 10000 ? `${(Re / 1000).toFixed(1)}k` : Re.toFixed(0), unit: regime, description: `Mean velocity v = ${vel.toFixed(2)} m/s`, status: regime === 'Transitional' ? 'warning' : 'normal' });
    metrics.push({ label: 'Darcy Friction Factor f', value: f.toFixed(4), unit: '', description: `Relative roughness ε/D = ${relRough.toExponential(2)}` });
    metrics.push({ label: 'Pressure Drop ΔP', value: deltaP_kPa.toFixed(2), unit: 'kPa', description: `${(deltaP_kPa / 100).toFixed(3)} bar over ${L_m} m` });
    metrics.push({ label: 'Head Loss h_f', value: hf.toFixed(2), unit: 'm', description: 'Darcy-Weisbach frictional head loss' });
  } else if (simulator.type === 'relay_tcc') {
    const If = params['faultCurrentA'] ?? 2400;
    const Ip1 = params['pickupDownA'] ?? 200;
    const tms1 = params['tmsDown'] ?? 0.15;
    const Ip2 = params['pickupUpA'] ?? 400;
    const tms2 = params['tmsUp'] ?? 0.40;
    const tripTime = (I: number, Ip: number, tms: number) => (I <= Ip * 1.03 ? 999.0 : tms * (0.14 / (Math.pow(I / Ip, 0.02) - 1)));
    const t1 = tripTime(If, Ip1, tms1);
    const t2 = tripTime(If, Ip2, tms2);
    const margin = t2 - t1;
    const isCoordinated = t1 < 500 && margin >= 0.30;

    metrics.push({ label: 'Downstream Trip t₁', value: t1 >= 500 ? 'NO TRIP' : t1.toFixed(3), unit: t1 >= 500 ? '' : 's', description: `Feeder R1 (Ip=${Ip1}A, TMS=${tms1})` });
    metrics.push({ label: 'Upstream Trip t₂', value: t2 >= 500 ? 'NO TRIP' : t2.toFixed(3), unit: t2 >= 500 ? '' : 's', description: `Incomer R2 (Ip=${Ip2}A, TMS=${tms2})` });
    metrics.push({ label: 'Grading Margin Δt', value: (t1 >= 500 || t2 >= 500) ? 'N/A' : margin.toFixed(3), unit: (t1 >= 500 || t2 >= 500) ? '' : 's', description: 'IEC 60255 requires Δt ≥ 0.30 s', status: isCoordinated ? 'normal' : 'alert' });
    metrics.push({ label: 'Coordination Status', value: isCoordinated ? 'SELECTIVE PASS' : 'MISCOORDINATION', unit: '', description: isCoordinated ? 'Downstream clears before upstream trips' : 'Breaker race / blackout risk', status: isCoordinated ? 'normal' : 'alert' });
  } else if (simulator.type === 'brayton_cycle') {
    const rp = params['pressureRatio'] ?? 12;
    const T1_C = params['compInletTempC'] ?? 15;
    const T3_C = params['turbineInletTempC'] ?? 1150;
    const etaC = (params['compEff'] ?? 85) / 100;
    const etaT = (params['turbEff'] ?? 88) / 100;
    const exp = 0.4 / 1.4, cp = 1.005;
    const T1 = T1_C + 273.15, T3 = T3_C + 273.15;
    const T2 = T1 + (T1 * Math.pow(rp, exp) - T1) / etaC;
    const T4 = T3 - etaT * (T3 - T3 * Math.pow(rp, -exp));
    const wc = cp * (T2 - T1), wt = cp * (T3 - T4), wNet = wt - wc;
    const etaTh = (wNet / Math.max(1, cp * (T3 - T2))) * 100;
    const bwr = (wc / Math.max(1, wt)) * 100;

    metrics.push({ label: 'Thermal Efficiency η_th', value: etaTh.toFixed(1), unit: '%', description: `Ideal limit: ${((1 - Math.pow(rp, -exp)) * 100).toFixed(1)}%` });
    metrics.push({ label: 'Net Specific Work w_net', value: wNet.toFixed(1), unit: 'kJ/kg', description: `Turbine ${wt.toFixed(0)} - Comp ${wc.toFixed(0)} kJ/kg` });
    metrics.push({ label: 'Back Work Ratio (BWR)', value: bwr.toFixed(1), unit: '%', description: 'Compressor share of turbine power', status: bwr > 65 ? 'warning' : 'normal' });
    metrics.push({ label: 'Exhaust Temp T₄', value: (T4 - 273.15).toFixed(0), unit: '°C', description: `Compressor exit T₂ = ${(T2 - 273.15).toFixed(0)} °C` });
  } else if (simulator.type === 'battery_bms') {
    const soc = Math.min(100, Math.max(5, params['socPct'] ?? 75)) / 100;
    const cRate = params['cRate'] ?? 1.5;
    const Ns = Math.round(params['seriesCells'] ?? 12);
    const rIntMohm = params['cellRintMohm'] ?? 25;
    const T_amb = params['ambientTempC'] ?? 25;
    const iPack = 5.0 * cRate;
    const vOcvPack = Ns * (3.05 + 1.12 * soc - 0.35 * soc * soc + 0.32 * soc * soc * soc + 0.08 * Math.log(soc + 0.05));
    const rPack = Ns * (rIntMohm * 1e-3);
    const vTerm = Math.max(0, vOcvPack - iPack * rPack);
    const pLoss = iPack * iPack * rPack;
    const tCell = T_amb + pLoss * (0.85 * (12 / Math.max(1, Ns)));

    metrics.push({ label: 'Terminal Voltage V_t', value: vTerm.toFixed(2), unit: 'V', description: `OCV = ${vOcvPack.toFixed(2)} V (Sag = ${(vOcvPack - vTerm).toFixed(2)} V)` });
    metrics.push({ label: 'Pack Current I_pack', value: iPack.toFixed(1), unit: 'A', description: `${cRate.toFixed(1)}C discharge (${((vTerm * iPack) / 1000).toFixed(2)} kW)` });
    metrics.push({ label: 'Cell Temp T_cell', value: tCell.toFixed(1), unit: '°C', description: 'UL 2580 trip limit: 60.0°C', status: tCell >= 60 ? 'alert' : tCell >= 45 ? 'warning' : 'normal' });
    metrics.push({ label: 'Joule Heat Loss P_loss', value: pLoss.toFixed(1), unit: 'W', description: `I²R dissipation across ${Ns}S (${(rPack * 1000).toFixed(0)} mΩ)` });
  } else if (simulator.type === 'cmos_inverter') {
    const Vdd = params['vdd'] ?? 3.3;
    const Vin = Math.min(Vdd, Math.max(0, params['vin'] ?? 1.65));
    const betaRatio = params['betaRatio'] ?? 1.0;
    const Vth = Math.min(Vdd * 0.42, params['vthAbs'] ?? 0.70);
    const fMhz = params['switchFreqMhz'] ?? 100;
    const sqrtB = Math.sqrt(Math.max(0.1, betaRatio));
    const Vm = (Vdd - Vth + Vth * sqrtB) / (1 + sqrtB);
    const vOut = Vdd / (1 + Math.exp(12.0 * (Vin - Vm)));
    const nmL = Math.max(0, Vm - 0.12 * Vdd);
    const nmH = Math.max(0, Vdd - Vm - 0.12 * Vdd);
    const pDynUw = 50e-15 * Vdd * Vdd * (fMhz * 1e6) * 1e6;

    metrics.push({ label: 'Output Voltage V_out', value: vOut.toFixed(2), unit: 'V', description: `At V_in = ${Vin.toFixed(2)} V (V_DD = ${Vdd.toFixed(1)} V)` });
    metrics.push({ label: 'Switching Threshold V_M', value: Vm.toFixed(2), unit: 'V', description: `Ideal V_DD/2 = ${(Vdd / 2).toFixed(2)} V` });
    metrics.push({ label: 'Noise Margin (NM_L / NM_H)', value: `${nmL.toFixed(2)} / ${nmH.toFixed(2)}`, unit: 'V', description: 'JEDEC logic immunity headroom', status: Math.min(nmL, nmH) < 0.25 ? 'warning' : 'normal' });
    metrics.push({ label: 'Dynamic Power P_dyn', value: pDynUw.toFixed(2), unit: 'µW', description: `C_L=50 fF @ ${fMhz} MHz` });
  } else if (simulator.type === 'open_channel') {
    const g = 9.80665;
    const Q = Math.max(0.1, params['dischargeQ'] ?? 6.0);
    const b = Math.max(0.2, params['channelWidthB'] ?? 3.0);
    const y1 = Math.max(0.05, params['flowDepthY1'] ?? 0.45);
    const q = Q / b;
    const V1 = q / y1;
    const Fr1 = V1 / Math.sqrt(g * y1);
    const yCrit = Math.pow((q * q) / g, 1 / 3);
    const isJump = Fr1 > 1.02;
    const y2 = isJump ? (y1 / 2) * (Math.sqrt(1 + 8 * Fr1 * Fr1) - 1) : y1;
    const deltaE = isJump ? Math.pow(y2 - y1, 3) / (4 * y1 * y2) : 0;

    metrics.push({ label: 'Froude Number Fr₁', value: Fr1.toFixed(2), unit: '', description: isJump ? `Supercritical (V₁=${V1.toFixed(2)} m/s)` : `Subcritical (V₁=${V1.toFixed(2)} m/s)`, status: Fr1 > 4.5 ? 'warning' : 'normal' });
    metrics.push({ label: 'Critical Depth y_c', value: yCrit.toFixed(3), unit: 'm', description: `Unit discharge q = ${q.toFixed(2)} m²/s` });
    metrics.push({ label: 'Sequent Depth y₂', value: y2.toFixed(3), unit: 'm', description: isJump ? `Jump height Δy = ${(y2 - y1).toFixed(2)} m` : 'No hydraulic jump (Fr₁ ≤ 1)' });
    metrics.push({ label: 'Jump Energy Loss ΔE', value: deltaE.toFixed(3), unit: 'm', description: 'Belanger momentum dissipation' });
  } else if (simulator.type === 'wheatstone_bridge') {
    const Vexc = Math.max(0.5, params['excitationV'] ?? 5.0);
    const microstrain = params['microstrain'] ?? 1000;
    const GF = Math.max(0.5, params['gaugeFactor'] ?? 2.1);
    const N = Math.min(4, Math.max(1, Math.round(params['bridgeConfig'] ?? 1)));
    const G = Math.max(1, params['inaGain'] ?? 200);
    const gfEps = GF * microstrain * 1e-6;
    const vBridge = N === 1 ? Vexc * (gfEps / (4 + 2 * gfEps)) : N === 2 ? Vexc * (gfEps / 2) : N === 3 ? Vexc * ((3 * gfEps) / (4 + gfEps)) : Vexc * gfEps;
    const vLinear = Vexc * ((N * gfEps) / 4);
    const nonlinPct = Math.abs(vLinear) > 1e-12 ? (Math.abs(vBridge - vLinear) / Math.abs(vLinear)) * 100 : 0;
    const rawOut = G * vBridge;
    const isSat = Math.abs(rawOut) > 10.5;
    const vOut = Math.max(-10.5, Math.min(10.5, rawOut));

    metrics.push({ label: 'Bridge Output V_br', value: (vBridge * 1000).toFixed(3), unit: 'mV', description: `${N}-arm active bridge` });
    metrics.push({ label: 'INA Output V_out', value: vOut.toFixed(2), unit: 'V', description: isSat ? 'SATURATED at ±10.5 V rail!' : `Gain G = ${G} V/V`, status: isSat ? 'alert' : 'normal' });
    metrics.push({ label: 'Nonlinearity Error', value: nonlinPct.toFixed(3), unit: '%', description: N === 1 ? 'Quarter-bridge nonlinearity' : 'Balanced bridge cancellation', status: nonlinPct > 0.5 ? 'warning' : 'normal' });
    metrics.push({ label: 'Steel Stress σ', value: (0.2 * microstrain).toFixed(1), unit: 'MPa', description: 'Hooke’s law (E = 200 GPa)' });
  } else {
    simulator.parameters.slice(0, 4).forEach((p) => {
      metrics.push({ label: p.name, value: (params[p.id] || p.default).toString(), unit: p.unit, description: p.description });
    });
  }

  // Use worker-computed RK4 metrics when available, falling back smoothly to local metrics
  const effectiveMetrics = (workerMetrics && workerMetrics.length > 0) ? workerMetrics : metrics;

  // Verification check on live parameter & telemetry updates
  useEffect(() => {
    if (activeExperiment && activeExperiment.targetCondition) {
      const isMet = activeExperiment.targetCondition(params, effectiveMetrics);
      if (isMet) {
        setLabVerified(true);
        markLabCompleted(activeExperiment.id);
        setCompletedLabIds(prev => prev.includes(activeExperiment.id) ? prev : [...prev, activeExperiment.id]);
      } else {
        setLabVerified(false);
      }
    }
  }, [params, activeExperiment, effectiveMetrics]);

  // ---------------------------------------------------------------------------
  // HIGH-UTILITY WORKFLOW TOOLS: CSV EXPORT, ANNOTATED PNG & PRINT LAB SHEET
  // ---------------------------------------------------------------------------
  const handleDownloadAnnotatedPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const offscreen = document.createElement('canvas');
    const headerHeight = 75;
    const footerHeight = 65;
    offscreen.width = Math.max(860, canvas.width);
    offscreen.height = canvas.height + headerHeight + footerHeight;
    const octx = offscreen.getContext('2d');
    if (!octx) return;

    const isLight = isProjectorMode;
    const bg = isLight ? '#ffffff' : '#070c16';
    const borderCol = isLight ? '#cbd5e1' : '#1e293b';
    const textPrimary = isLight ? '#0f172a' : '#f8fafc';
    const textSecondary = isLight ? '#475569' : '#94a3b8';
    const textMuted = isLight ? '#64748b' : '#64748b';
    const accentCol = isLight ? '#0284c7' : '#38bdf8';

    // Overall background
    octx.fillStyle = bg;
    octx.fillRect(0, 0, offscreen.width, offscreen.height);

    // Header Banner
    octx.fillStyle = isLight ? '#f1f5f9' : '#0b1322';
    octx.fillRect(0, 0, offscreen.width, headerHeight);

    // Header Bottom Border
    octx.strokeStyle = borderCol;
    octx.lineWidth = 1;
    octx.beginPath();
    octx.moveTo(0, headerHeight);
    octx.lineTo(offscreen.width, headerHeight);
    octx.stroke();

    // Brand and simulator title
    octx.font = 'bold 10px "IBM Plex Mono", monospace';
    octx.fillStyle = accentCol;
    octx.fillText('LIVESIMULATORS.COM • INDUSTRIAL & ACADEMIC VERIFICATION', 20, 24);

    octx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
    octx.fillStyle = textPrimary;
    octx.fillText(simulator.title, 20, 50);

    // Standard Reference & Regime pill (top right)
    const stdText = (simulator.standardReference || 'IEC/IEEE/ASME Standardized').split('/')[0].trim();
    octx.font = 'bold 11px "IBM Plex Mono", monospace';
    octx.textAlign = 'right';
    octx.fillStyle = isLight ? '#1e293b' : '#94a3b8';
    octx.fillText(`STD: ${stdText}`, offscreen.width - 20, 26);

    const regimeName = workedCalc.regimeTitle.toUpperCase();
    const regimeCol = workedCalc.regime === 'fault' ? '#ef4444' : workedCalc.regime === 'marginal' ? '#f59e0b' : '#10b981';
    octx.fillStyle = regimeCol;
    octx.fillText(`REGIME: ${regimeName}`, offscreen.width - 20, 50);
    octx.textAlign = 'left';

    // Draw Main Canvas Plot in Center
    const canvasOffsetX = (offscreen.width - canvas.width) / 2;
    octx.drawImage(canvas, canvasOffsetX, headerHeight);

    // Footer Banner
    const footerY = headerHeight + canvas.height;
    octx.fillStyle = isLight ? '#f8fafc' : '#090e18';
    octx.fillRect(0, footerY, offscreen.width, footerHeight);

    octx.strokeStyle = borderCol;
    octx.lineWidth = 1;
    octx.beginPath();
    octx.moveTo(0, footerY);
    octx.lineTo(offscreen.width, footerY);
    octx.stroke();

    // Footer Parameter summary
    octx.font = 'bold 10px "IBM Plex Mono", monospace';
    octx.fillStyle = textSecondary;
    const paramSummary = simulator.parameters
      .slice(0, 5)
      .map(p => `${p.name}: ${params[p.id]} ${p.unit}`)
      .join('   |   ');
    octx.fillText(`PARAMETERS: ${paramSummary}`, 20, footerY + 24);

    // Footer Telemetry & Timestamp
    const telemSummary = effectiveMetrics
      .slice(0, 4)
      .map(m => `${m.label}: ${m.value} ${m.unit}`)
      .join('   •   ');
    octx.fillStyle = textMuted;
    octx.fillText(`TELEMETRY: ${telemSummary}`, 20, footerY + 46);

    octx.textAlign = 'right';
    octx.fillStyle = textMuted;
    octx.fillText(`Captured: ${new Date().toLocaleString()} (60 FPS RK4 Engine)`, offscreen.width - 20, footerY + 46);
    octx.textAlign = 'left';

    // Trigger Download
    const dataUrl = offscreen.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${simulator.id}_annotated_${Date.now()}.png`;
    a.click();
    triggerToast("Annotated PNG Exported!", "Plot stamped with title, parameters, standards & timestamp");
    setExportMenuOpen(false);
  };

  const handleExportCSV = () => {
    const validWorkerState = latestWorkerTypeRef.current === simulator.type ? latestWorkerStateRef.current : null;
    const result = buildSimulatorCsvExport({
      simulator,
      params,
      workerState: validWorkerState,
      effectiveMetrics,
      pidState: simulator.type === 'pid' ? pidStateRef.current : null,
      simSpeed,
    });

    const blob = new Blob([result.csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.filename;
    a.click();
    URL.revokeObjectURL(url);
    const exportLabel = result.exportType === 'TYPE_A_TIME_SERIES'
      ? 'Time-Series CSV Exported!'
      : result.exportType === 'TYPE_B_PARAMETER_SWEEP'
        ? 'Parameter Sweep CSV Exported!'
        : 'Simulation Results CSV Exported!';
    triggerToast(exportLabel, `${result.rowCount} real calculated rows downloaded (${result.exportType})`);
    setExportMenuOpen(false);
  };

  const handlePrintLabSheet = () => {
    if (typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', 'worksheet_download', { simulator: simulator.title });
    }
    trackWorksheetDownload(simulator.title);

    const canvas = canvasRef.current;
    if (canvas) {
      try {
        const dataUrl = canvas.toDataURL('image/png');
        setWorksheetSnapshotUrl(dataUrl);
      } catch (e) {
        // Continue if tainted
      }
    }

    setTimeout(() => {
      window.print();
    }, 60);
  };

  // ---------------------------------------------------------------------------
  // 60 FPS VECTOR CANVAS RENDERER FOR ALL SIMULATOR TYPES
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localTime = timeRef.current;

    const render = () => {
      if (isRunning) {
        localTime += 0.016 * simSpeed;
        timeRef.current = localTime;
        // Step the Web Worker physics engine forward asynchronously (exact un-lerped params)
        if (mathWorkerRef.current) {
          mathWorkerRef.current.step(simulator.type, rawParamsRef.current, 0.016 * simSpeed, localTime);
        }
      }

      const w = canvas.width;
      const h = canvas.height;

      if (w < 20 || h < 20) {
        animRef.current = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, w, h);

      // Background & Grid Palette (Classroom Projector / Day Theme vs Dark Neon)
      const useDaylightCanvas = isProjectorMode || (isLight && !isCrtMode);
      if (useDaylightCanvas) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);

        if (showGrid) {
          ctx.strokeStyle = isProjectorMode ? 'rgba(15, 23, 42, 0.12)' : 'rgba(15, 23, 42, 0.075)';
          ctx.lineWidth = 1;
          const gridSize = 32;
          for (let x = 0; x < w; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
          for (let y = 0; y < h; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
        }
      } else {
        // Tech Grid Background
        ctx.fillStyle = '#060b13';
        ctx.fillRect(0, 0, w, h);

        if (showGrid) {
          ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
          ctx.lineWidth = 1;
          const gridSize = 32;
          for (let x = 0; x < w; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
          for (let y = 0; y < h; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
        }
      }

      // Construct Unified High-Precision Render Context (Projector vs Phosphor Bloom)
      const dt = 0.016 * simSpeed;
      const params = lerpParamsMap(displayParamsRef.current, rawParamsRef.current, dt);
      if (hasGhostTrace && ghostCanvasRef.current) {
        drawGhostOverlay(ctx, ghostCanvasRef.current, w, h);
      }
      const activeCtx = useDaylightCanvas ? createProjectorContext(ctx) : createPhosphorBloomContext(ctx);
      const rc = { ctx: activeCtx, w, h, dt, t: localTime };

      // Physical Acoustics Audio Engine Synchronization
      if (!isMuted && isRunning) {
        if (simulator.type === 'rlc') {
          physicsAudio.updateTone('rlc', params['frequency'] || 100, 0.4);
        } else if (simulator.type === 'three_phase') {
          physicsAudio.updateTone('three_phase', params['frequency'] || 50, 0.45);
        } else if (simulator.type === 'harmonic') {
          physicsAudio.updateTone('harmonic', (params['driveFreq'] || 1.33) * 70, 0.5);
        } else if (simulator.type === 'spur_gear') {
          physicsAudio.updateTone('spur_gear', (params['inputRpm'] || 600) / 4, 0.35);
        } else if (simulator.type === 'sallen_key') {
          physicsAudio.updateTone('sallen_key', params['testFreq'] || 1200, 0.25);
        } else if (simulator.type === 'buck_boost') {
          physicsAudio.updateTone('buck_boost', 240, 0.2);
        } else if (simulator.type === 'transmission_line') {
          physicsAudio.updateTone('transmission_line', 440, 0.2);
        } else if (simulator.type === 'sic_switching') {
          physicsAudio.updateTone('sic_switching', 600, 0.2);
        } else if (simulator.type === 'heat_exchanger') {
          physicsAudio.updateTone('heat_exchanger', 180, 0.15);
        } else if (simulator.type === 'distillation_column') {
          physicsAudio.updateTone('distillation_column', 220, 0.18);
        } else if (simulator.type === 'gas_absorption') {
          physicsAudio.updateTone('gas_absorption', 160, 0.15);
        } else if (simulator.type === 'igbt_thermal') {
          physicsAudio.updateTone('igbt_thermal', (params['switchingFreq'] || 12) * 25, 0.25);
        } else if (simulator.type === 'mosfet_channel') {
          physicsAudio.updateTone('mosfet_channel', 320, 0.2);
        } else if (simulator.type === 'transformer_test') {
          physicsAudio.updateTone('transformer_test', 100, 0.22);
        } else if (simulator.type === 'dc_motor') {
          physicsAudio.updateTone('dc_motor', 80 + (params['armatureVoltage'] || 220) * 0.8, 0.25);
        } else if (simulator.type === 'induction_motor') {
          physicsAudio.updateTone('induction_motor', 100 * (1 - (params['slip'] || 0.04)), 0.25);
        } else if (simulator.type === 'solar_pv') {
          physicsAudio.updateTone('solar_pv', 120, 0.15);
        } else if (simulator.type === 'centrifugal_pump') {
          physicsAudio.updateTone('centrifugal_pump', Math.max(30, ((params['pumpSpeed'] || 1750) / 60) * 6), 0.25);
        } else if (simulator.type === 'refrigeration_cycle') {
          physicsAudio.updateTone('refrigeration_cycle', 110, 0.22);
        } else if (simulator.type === 'root_locus') {
          physicsAudio.updateTone('root_locus', 220 + (params['gainK'] || 5) * 8, 0.2);
        } else if (simulator.type === 'batch_pfr') {
          physicsAudio.updateTone('batch_pfr', 150, 0.18);
        } else if (simulator.type === 'rc_beam') {
          physicsAudio.updateTone('rc_beam', 70, 0.15);
        } else if (simulator.type === 'column_buckling') {
          physicsAudio.updateTone('column_buckling', 85, 0.18);
        } else if (simulator.type === 'liquid_extraction') {
          physicsAudio.updateTone('liquid_extraction', 130, 0.20);
        } else if (simulator.type === 'quantum_tunneling') {
          physicsAudio.updateTone('quantum_tunneling', 440, 0.22);
        } else if (simulator.type === 'power_factor') {
          physicsAudio.updateTone('power_factor', 100 + (1 - (params['initialPf'] || 0.72)) * 180, 0.22);
        } else if (simulator.type === 'pipe_flow') {
          physicsAudio.updateTone('pipe_flow', 90 + (params['flowRateLpm'] || 180) * 0.6, 0.2);
        } else if (simulator.type === 'relay_tcc') {
          physicsAudio.updateTone('relay_tcc', 180 + Math.min(800, (params['faultCurrentA'] || 2400) * 0.12), 0.24);
        } else if (simulator.type === 'brayton_cycle') {
          physicsAudio.updateTone('brayton_cycle', 120 + (params['pressureRatio'] || 12) * 14, 0.25);
        } else if (simulator.type === 'battery_bms') {
          physicsAudio.updateTone('battery_bms', 140 + (params['cRate'] || 1.5) * 65, 0.22);
        } else if (simulator.type === 'cmos_inverter') {
          physicsAudio.updateTone('cmos_inverter', 220 + (params['switchFreqMhz'] || 100) * 0.5, 0.18);
        } else if (simulator.type === 'open_channel') {
          physicsAudio.updateTone('open_channel', 80 + (params['dischargeQ'] || 6.0) * 16, 0.22);
        } else if (simulator.type === 'wheatstone_bridge') {
          physicsAudio.updateTone('wheatstone_bridge', 200 + Math.abs(params['microstrain'] || 1000) * 0.15, 0.18);
        } else {
          physicsAudio.updateTone('ambient', 120, 0.15);
        }
      } else {
        physicsAudio.stopAll();
      }

      // Render individual simulator types
      if (simulator.type === 'rlc') {
        renderRlcCircuit(rc, {
          resistance: params['resistance'] || 25,
          inductance: params['inductance'] || 60,
          capacitance: params['capacitance'] || 40,
          frequency: params['frequency'] || 100,
        });
      } else if (simulator.type === 'three_phase') {
        renderThreePhase(rc, {
          voltage: params['voltage'] || 230,
          frequency: params['frequency'] || 50,
          loadTorque: params['loadTorque'] || 45,
          excitationCurrent: params['excitationCurrent'] || 5,
        });
      } else if (simulator.type === 'buck_boost') {
        renderBuckBoost(rc, {
          dutyCycle: params['dutyCycle'] ?? 0.60,
          inputVoltage: params['inputVoltage'] ?? 12,
          switchingFreq: params['switchingFreq'] ?? 100,
          inductance: params['inductance'] ?? 120,
          loadResistance: params['loadResistance'] ?? 20,
        });

      } else if (simulator.type === 'sallen_key') {
        renderSallenKey(rc, {
          cutoffFreq: params['cutoffFreq'] || 1500,
          qualityFactor: params['qualityFactor'] || 0.707,
          gain: params['gain'] || 1.0,
          testFreq: params['testFreq'] || 1200,
        });
      } else if (simulator.type === 'transmission_line') {
        renderTransmissionLine(rc, {
          loadImpedance: params['loadImpedance'] !== undefined ? params['loadImpedance'] : 50,
          lineImpedance: params['lineImpedance'] || 50,
          frequency: params['frequency'] || 300,
          lineLength: params['lineLength'] !== undefined ? params['lineLength'] : 2.0,
        });

      } else if (simulator.type === 'four_bar') {
        renderFourBar(rc, {
          groundL: params['groundL'] || 130,
          crankR: params['crankR'] || 40,
          couplerL: params['couplerL'] || 120,
          rockerL: params['rockerL'] || 90,
          rpm: params['rpm'] || 20,
          couplerTracerHistory: couplerTracerRef.current,
        });
      } else if (simulator.type === 'harmonic') {
        renderHarmonicOscillator(rc, {
          mass: params['mass'] || 5,
          stiffness: params['stiffness'] || 350,
          dampingC: params['dampingC'] || 8,
          driveFreq: params['driveFreq'] || 1.33,
        });
      } else if (simulator.type === 'spur_gear') {
        renderSpurGear(rc, {
          moduleM: params['moduleM'] || 4,
          teethPinion: params['teethPinion'] || 18,
          teethGear: params['teethGear'] || 48,
          pressureAngle: params['pressureAngle'] || 20,
          inputRpm: params['inputRpm'] || 600,
        });
      } else if (simulator.type === 'rankine') {
        renderRankineCycle(rc, {
          boilerP: params['boilerP'] || 80,
          turbineInletT: params['turbineInletT'] || 480,
          condenserP: params['condenserP'] || 0.08,
          turbineEff: params['turbineEff'] || 85,
        });
      } else if (simulator.type === 'beam_deflection') {
        const spanL = params['span'] || 6.0;
        const pointP = params['pointLoad'] || 45;
        const loadPosA = params['loadPos'] || 3.0;
        const udlQ = params['udl'] || 12;
        const R_A = (pointP * (spanL - loadPosA) / spanL) + (udlQ * spanL / 2);
        const R_B = (pointP * loadPosA / spanL) + (udlQ * spanL / 2);
        const maxM = (pointP * loadPosA * (spanL - loadPosA) / spanL) + (udlQ * spanL * spanL / 8);
        const maxDelta = ((pointP * Math.pow(spanL, 3)) / (48 * 200e9 * 8.49e-5) + (5 * udlQ * 1000 * Math.pow(spanL, 4)) / (384 * 200e9 * 8.49e-5)) * 1000;
        const limitAisc = (spanL * 1000) / 360;
        renderBeamBending(rc, {
          lengthL: spanL,
          supportType: 'simply_supported',
          pointLoadP: pointP,
          pointLoadPos: loadPosA,
          udlQ: udlQ,
          elasticModulusE: 200,
          momentOfInertiaI: 8.49e-5,
          beamDepth: 250,
          reactionA: R_A,
          reactionB: R_B,
          maxDeflectionMm: maxDelta,
          maxMomentKnm: maxM,
          maxStressMpa: (maxM * 1000 * 0.125) / 8.49e-5 / 1e6,
          deflectionLimitAisc: limitAisc,
          isDeflectionPass: maxDelta <= limitAisc
        });
      } else if (simulator.type === 'truss') {
        const spanM = params['span'] || 24;
        const heightM = params['height'] || 4.5;
        const liveLoadP = params['liveLoad'] || 80;
        const deadLoadNode = params['deadLoad'] || 15;
        const truckFraction = ((localTime * 0.08) % 1.0);
        const rLeft = (liveLoadP * (1 - truckFraction)) + (deadLoadNode * 6 / 2);
        const rRight = (liveLoadP * truckFraction) + (deadLoadNode * 6 / 2);
        renderTrussAnalysis(rc, {
          trussType: 'warren',
          spanM,
          heightM,
          truckPosFraction: truckFraction,
          liveLoadP,
          deadLoadNode,
          materialYieldMpa: 250,
          members: [
            { id: 'T1', from: [0, 0], to: [4, 0], forceKn: 120, isTension: true, isZero: false, stressRatio: 0.45 },
            { id: 'T2', from: [4, 0], to: [8, 0], forceKn: 160, isTension: true, isZero: false, stressRatio: 0.62 },
            { id: 'T3', from: [8, 0], to: [12, 0], forceKn: 140, isTension: true, isZero: false, stressRatio: 0.55 },
            { id: 'C1', from: [2, 3], to: [6, 3], forceKn: -150, isTension: false, isZero: false, stressRatio: 0.58 },
            { id: 'C2', from: [6, 3], to: [10, 3], forceKn: -180, isTension: false, isZero: false, stressRatio: 0.70 },
            { id: 'D1', from: [0, 0], to: [2, 3], forceKn: -95, isTension: false, isZero: false, stressRatio: 0.40 },
            { id: 'D2', from: [4, 0], to: [2, 3], forceKn: 85, isTension: true, isZero: false, stressRatio: 0.35 }
          ],
          reactionLeftKn: rLeft,
          reactionRightKn: rRight,
          maxTensionKn: 160,
          maxCompressionKn: 180,
          eulerCriticalKn: 240
        });
      } else if (simulator.type === 'seismic') {
        const pgaG = params['pga'] || 0.45;
        const eqFreq = params['frequency'] || 1.8;
        const lrbDia = params['leadCore'] || 120;
        const dampingZeta = params['damping'] || 18;
        const maxDrift = pgaG * 14.2;
        const liveDrift = Math.abs(Math.sin(localTime * eqFreq * 2 * Math.PI)) * maxDrift;
        const sHist = seismicHistoryRef.current;
        sHist.shift();
        sHist.push(liveDrift);
        renderSeismicIsolation(rc, {
          systemType: 'isolated',
          pgaG,
          earthquakeFreqHz: eqFreq,
          soilStiffness: 'dense_soil',
          leadCoreDiameterMm: lrbDia,
          dampingRatioZeta: dampingZeta,
          timePeriodTn: 2.45,
          maxRoofDriftMm: maxDrift,
          baseShearVbKn: pgaG * 140,
          driftLimitAsce: 35,
          isDriftPass: maxDrift <= 35,
          seismicHistory: [],
          driftHistory: sHist
        });
      } else if (simulator.type === 'mohr_circle') {
        const sX = params['sigmaX'] || 140;
        const sY = params['sigmaY'] || 50;
        const tXy = params['tauXy'] || 35;
        const thetaDeg = params['theta'] || 35;
        const sAvg = (sX + sY) / 2;
        const radR = Math.sqrt(Math.pow((sX - sY) / 2, 2) + Math.pow(tXy, 2));
        renderMohrCircle(rc, {
          sigmaX: sX,
          sigmaY: sY,
          tauXy: tXy,
          cohesionC: 25,
          frictionAnglePhiDeg: 30,
          planeAngleThetaDeg: thetaDeg,
          sigmaAvg: sAvg,
          radiusR: radR,
          sigma1: sAvg + radR,
          sigma2: sAvg - radR,
          tauMax: radR,
          principalAngleDeg: (0.5 * Math.atan2(2 * tXy, sX - sY) * 180) / Math.PI,
          sigmaTheta: sAvg + ((sX - sY) / 2) * Math.cos(2 * thetaDeg * Math.PI / 180) + tXy * Math.sin(2 * thetaDeg * Math.PI / 180),
          tauTheta: -((sX - sY) / 2) * Math.sin(2 * thetaDeg * Math.PI / 180) + tXy * Math.cos(2 * thetaDeg * Math.PI / 180),
          factorOfSafety: 1.45,
          isShearFailure: false
        });
      } else if (simulator.type === 'pid') {
        renderPidLoop(rc, {
          setpoint: params['setpoint'] || 65,
          kp: params['kp'] || 2.4,
          ti: params['ti'] || 8.0,
          td: params['td'] || 0.5,
          disturbanceInflow: 10,
          pidState: pidStateRef.current
        });
      } else if (simulator.type === 'current_loop') {
        const pv = params['processPressure'] !== undefined ? params['processPressure'] : 6.5;
        const Rwire = params['wireResistance'] !== undefined ? params['wireResistance'] : 25;
        const Rload = params['loadResistance'] !== undefined ? params['loadResistance'] : 250;
        const Vs = params['supplyVoltage'] !== undefined ? params['supplyVoltage'] : 24;

        const lrv = 0;
        const urv = 10;
        const frac = Math.max(0, Math.min(1, (pv - lrv) / (urv - lrv)));
        const mA = 4.0 + 16.0 * frac;
        const I_amp = mA * 1e-3;
        const vWire = I_amp * Rwire;
        const vLoad = I_amp * Rload;
        const vTerm = Vs - vWire - vLoad;
        const isHealthy = vTerm >= 11.5;

        renderCurrentLoop(rc, {
          processPressure: pv,
          lrv,
          urv,
          calculatedCurrent: mA,
          pressurePercent: frac * 100,
          wireResistance: Rwire,
          wireVoltage: vWire,
          loadResistance: Rload,
          loadVoltage: vLoad,
          supplyVoltage: Vs,
          transmitterTerminalVoltage: vTerm,
          isComplianceVoltageHealthy: isHealthy,
          hartActive: true,
          particles: loopParticlesRef.current,
          hartWavePhase: localTime * 20
        });
      } else if (simulator.type === 'control_valve') {
        const openPct = params['openingPct'] !== undefined ? params['openingPct'] : 60;
        const inP = params['inletPressure'] !== undefined ? params['inletPressure'] : 6.0;
        const outP = params['outletPressure'] !== undefined ? params['outletPressure'] : 2.5;
        const maxCv = params['maxCv'] !== undefined ? params['maxCv'] : 50;
        const dP = Math.max(0.01, inP - outP);
        const lift = openPct / 100;
        const cv = maxCv * Math.pow(50, lift - 1);
        const flowQ = 0.865 * cv * Math.sqrt(dP);
        renderControlValve(rc, {
          controllerOutput: openPct,
          trimType: 'equal_pct',
          inletPressure: inP,
          outletPressure: outP,
          deltaP: dP,
          calculatedCv: cv,
          volumetricFlowRate: flowQ,
          valveStemPos: lift,
          bubbleParticles: bubbleParticlesRef.current
        });
      } else if (simulator.type === 'orifice_meter') {
        const d_bore = params['boreD'] !== undefined ? params['boreD'] : 60;
        const Q = params['flowRateQ'] !== undefined ? params['flowRateQ'] : 45;
        const rho = params['fluidDensity'] !== undefined ? params['fluidDensity'] : 1000;
        const d_pipe = 100; // Standard 100mm pipe diameter
        const beta = d_bore / d_pipe;
        const A1 = (Math.PI / 4) * Math.pow(d_pipe / 1000, 2);
        const v1 = (Q / 3600) / A1;
        const Cd = 0.605; // ISO 5167 Stolz discharge coefficient
        const deltaP_mbar = ((0.5 * rho * Math.pow(v1, 2) * (1 - Math.pow(beta, 4))) / (Math.pow(Cd, 2) * Math.pow(beta, 4))) / 100;
        const deltaP_clamped = Math.max(0.1, deltaP_mbar);
        const transmitterCurrent = 4.0 + 16.0 * Math.min(1.0, Math.sqrt(deltaP_clamped / 500));
        renderOrificeFlow(rc, {
          pipeD: d_pipe,
          boreD: d_bore,
          beta,
          flowRateQ: Q,
          deltaP: deltaP_clamped,
          permLossRatio: 1 - Math.pow(beta, 1.9),
          density: rho,
          useSquareRoot: true,
          lowFlowCutoff: false,
          outputCurrent: transmitterCurrent,
          particles: bubbleParticlesRef.current.map((b) => ({ x: b.x, y: b.y, speed: b.size }))
        });
      } else if (simulator.type === 'rtd_sensor') {
        const temp = params['temperature'] || 120;
        const rLead = params['leadResistance'] || 2.5;
        const rTrue = 100 * (1 + 0.00385 * temp);
        renderRtd(rc, {
          temperature: temp,
          wiringConfig: '3wire',
          leadResistance: rLead,
          trueRtdResistance: rTrue,
          measuredResistance: rTrue,
          leadWireErrorC: 0.0
        });
      } else if (simulator.type === 'fourier') {
        const harmonics = Math.round(params['harmonicsCount'] || 7);
        const f0 = params['fundamentalFreq'] || 50;
        const waveType = Math.round(params['waveformType'] || 0);
        const noisePct = Math.max(0, params['noiseLevel'] !== undefined ? params['noiseLevel'] : 0);
        const midY = h * 0.44;
        const plotW = w - 60;

        ctx.strokeStyle = 'rgba(236, 72, 153, 0.2)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(30, midY);
        ctx.lineTo(w - 30, midY);
        ctx.stroke();
        ctx.setLineDash([]);

        const workerSamples: number[] | null =
          latestWorkerTypeRef.current === 'fourier' &&
          Array.isArray(latestWorkerStateRef.current?.samples) &&
          latestWorkerStateRef.current.samples.length > 0
            ? latestWorkerStateRef.current.samples
            : null;

        // Composite waveform (prefers authoritative worker samples matching CSV export)
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (workerSamples) {
          for (let i = 0; i < workerSamples.length; i++) {
            const x = 30 + (i / (workerSamples.length - 1)) * plotW;
            const y = midY - workerSamples[i] * (h * 0.22);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        } else {
          let rng = 0x9e3779b9 ^ (harmonics * 2654435761) ^ (waveType * 2246822519);
          const nextU = () => {
            rng = (rng + 0x6D2B79F5) | 0;
            let z = Math.imul(rng ^ (rng >>> 15), 1 | rng);
            z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
            return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
          };
          const noiseScale = (noisePct / 100) * Math.sqrt(3);
          for (let i = 0; i <= 127; i++) {
            const x = 30 + (i / 127) * plotW;
            const tau = (i / 128) * 4 * Math.PI + localTime * (f0 * 0.05);
            let sum = 0;

            for (let n = 1; n <= harmonics; n += 2) {
              if (waveType === 0) {
                sum += (4 / Math.PI) * (1 / n) * Math.sin(n * tau);
              } else if (waveType === 1) {
                const sign = ((n - 1) / 2) % 2 === 0 ? 1 : -1;
                sum += (8 / (Math.PI * Math.PI)) * sign * (1 / (n * n)) * Math.sin(n * tau);
              } else {
                sum += (2 / Math.PI) * (1 / n) * Math.sin(n * tau);
              }
            }
            const noiseSample = noisePct > 0 ? (2 * nextU() - 1) * noiseScale : 0;
            const y = midY - (sum + noiseSample) * (h * 0.22);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.stroke();

        // FFT Spectrum bars at bottom
        const specY = h - 35;
        const barW = Math.min(18, (w - 80) / harmonics);
        ctx.fillStyle = '#64748b';
        ctx.font = '9px "IBM Plex Mono", monospace';
        ctx.fillText('DISCRETE FOURIER HARMONIC SPECTRUM |C_n|', 30, specY - 30);

        for (let n = 1, idx = 0; n <= harmonics; n += 2, idx++) {
          const amp = waveType === 0 ? (4 / (Math.PI * n)) : (8 / (Math.PI * Math.PI * n * n));
          const barH = amp * 28;
          const bx = 30 + idx * (barW + 6);
          ctx.fillStyle = idx === 0 ? '#06b6d4' : '#ec4899';
          ctx.fillRect(bx, specY - barH, barW, barH);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '8px "IBM Plex Mono", monospace';
          ctx.fillText(`n=${n}`, bx, specY + 12);
        }

        ctx.font = 'bold 11px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#ec4899';
        ctx.fillText(`FOURIER SERIES SYNTHESIZER (N = ${harmonics} Harmonics | f0 = ${f0} Hz)`, 30, 24);
      } else if (simulator.type === 'cstr') {
        const Tc = params['coolantTemp'] || 295;
        const T0 = params['feedTemp'] || 300;
        const F = params['flowRate'] || 15;
        const estT = Tc + 0.65 * (T0 - Tc) + 35;
        const isRunaway = estT > 370;

        // Jacketed CSTR Vessel on Left
        const rX = w * 0.28;
        const rY = h * 0.52;
        const rW = 140;
        const rH = 180;

        // Cooling Jacket
        ctx.fillStyle = isRunaway ? 'rgba(239, 68, 68, 0.25)' : 'rgba(6, 182, 212, 0.2)';
        ctx.strokeStyle = isRunaway ? '#ef4444' : '#06b6d4';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(rX - rW / 2 - 16, rY - rH / 2 + 20, rW + 32, rH - 15, [0, 0, 30, 30]);
        ctx.fill();
        ctx.stroke();

        // Reactor Fluid
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(rX - rW / 2, rY - rH / 2, rW, rH, [18, 18, 26, 26]);
        ctx.clip();
        ctx.fillStyle = isRunaway ? 'rgba(239, 68, 68, 0.85)' : 'rgba(124, 58, 237, 0.75)';
        ctx.fillRect(rX - rW / 2, rY - rH / 2 + 22, rW, rH - 22);

        // Agitator vortex bubbles
        for (let b = 0; b < 24; b++) {
          const ang = localTime * 4 + b * 0.6;
          const rad = (rW * 0.35) * (0.3 + 0.7 * Math.sin(ang));
          const bx = rX + Math.cos(ang) * rad;
          const by = rY - rH / 2 + 40 + ((b * 15 + localTime * 30) % (rH - 60));
          ctx.fillStyle = b % 2 === 0 ? '#fbbf24' : '#c084fc';
          ctx.beginPath();
          ctx.arc(bx, by, 2.5, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.restore();

        // Vessel wall
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(rX - rW / 2, rY - rH / 2, rW, rH, [18, 18, 26, 26]);
        ctx.stroke();

        // Agitator shaft and rotating turbine
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rX, rY - rH / 2);
        ctx.lineTo(rX, rY + rH * 0.25);
        ctx.stroke();

        ctx.save();
        ctx.translate(rX, rY + rH * 0.25);
        ctx.rotate(localTime * 8);
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos((i * Math.PI) / 2) * (rW * 0.32), Math.sin((i * Math.PI) / 2) * (rW * 0.32));
          ctx.stroke();
        }
        ctx.restore();

        // Right side: Van Heerden S-Curve
        const scX = w * 0.54;
        const scY = 40;
        const scW = w - scX - 30;
        const scH = h - 80;

        ctx.fillStyle = '#060a12';
        ctx.strokeStyle = '#1e293b';
        ctx.fillRect(scX, scY, scW, scH);
        ctx.strokeRect(scX, scY, scW, scH);

        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#c084fc';
        ctx.fillText('VAN HEERDEN HEAT GENERATION Qg(T) vs REMOVAL Qr(T)', scX + 12, scY + 18);

        // Heat removal line
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(scX + 20, scY + scH - 25);
        ctx.lineTo(scX + scW - 20, scY + 35);
        ctx.stroke();

        // Heat generation S-curve
        ctx.strokeStyle = isRunaway ? '#ef4444' : '#a855f7';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i <= scW - 40; i++) {
          const normT = i / (scW - 40);
          const sSig = 1 / (1 + Math.exp(-10 * (normT - 0.45)));
          const px = scX + 20 + i;
          const py = scY + scH - 25 - sSig * (scH - 65);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.font = '11px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#a855f7';
        ctx.fillText(`CSTR REACTOR & VAN HEERDEN HEAT BALANCE (T = ${estT.toFixed(1)} K)`, 30, 24);
      } else if (simulator.type === 'pn_junction') {
        const Va = params['biasVoltage'] !== undefined ? params['biasVoltage'] : 0.60;
        const logNa = params['acceptorDoping'] !== undefined ? params['acceptorDoping'] : 16;
        const logNd = params['donorDoping'] !== undefined ? params['donorDoping'] : 16;
        const T = Math.max(150, params['temp'] || 300);
        const q = 1.602176634e-19;
        const kB = 1.380649e-23;
        const epsS = 11.7 * 8.854187817e-12;
        const vt = (kB * T) / q;
        const ni_cm3 = 1.5e10 * Math.pow(T / 300, 1.5) * Math.exp((-1.12 * q / (2 * kB)) * (1 / T - 1 / 300));
        const Na_cm3 = Math.pow(10, logNa);
        const Nd_cm3 = Math.pow(10, logNd);
        const vBi = Math.max(0.1, vt * Math.log(Math.max(1.0, (Na_cm3 * Nd_cm3) / (ni_cm3 * ni_cm3))));
        const netBarrier = Math.max(0.02, vBi - Va);
        const wUm = Math.sqrt(((2 * epsS) / q) * (1 / (Na_cm3 * 1e6) + 1 / (Nd_cm3 * 1e6)) * netBarrier) * 1e6;
        // Simplified empirical saturation current scaling (matches worker solvePnJunction)
        const Is_A = 1e-9 * ((1 / Na_cm3 + 1 / Nd_cm3) / 2e-16) * Math.pow(ni_cm3 / 1.5e10, 2);
        const calcPnCurrentMa = (v: number) =>
          v > 0
            ? Math.min(250, Is_A * (Math.exp(Math.min(40, v / (1.15 * vt))) - 1) * 1e3)
            : -Math.max(1e-9, Is_A * 1e3);

        // Band diagram on left
        const bdX = 30;
        const bdY = 40;
        const bdW = w * 0.48;
        const bdH = h - 80;
        const jX = bdX + bdW / 2;
        const depW = Math.min(bdW * 0.45, Math.max(12, wUm * 165));

        ctx.fillStyle = '#060a12';
        ctx.strokeStyle = '#1e293b';
        ctx.fillRect(bdX, bdY, bdW, bdH);
        ctx.strokeRect(bdX, bdY, bdW, bdH);

        // Depletion zone
        ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
        ctx.fillRect(jX - depW / 2, bdY, depW, bdH);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(jX - depW / 2, bdY);
        ctx.lineTo(jX - depW / 2, bdY + bdH);
        ctx.moveTo(jX + depW / 2, bdY);
        ctx.lineTo(jX + depW / 2, bdY + bdH);
        ctx.stroke();
        ctx.setLineDash([]);

        // Energy band curves Ec & Ev
        const midY = bdY + bdH * 0.5;
        const egPix = 50;
        const deltaE = (netBarrier / vBi) * 35;

        // Ec (Sky)
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = bdX; x <= bdX + bdW; x++) {
          const bend = Math.tanh((x - jX) / (depW / 2));
          const y = (midY - egPix / 2) - bend * deltaE;
          if (x === bdX) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Ev (Indigo)
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = bdX; x <= bdX + bdW; x++) {
          const bend = Math.tanh((x - jX) / (depW / 2));
          const y = (midY + egPix / 2) - bend * deltaE;
          if (x === bdX) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Right side: Shockley I-V Curve
        const scX = w * 0.54;
        const scY = 40;
        const scW = w - scX - 30;
        const scH = h - 80;

        ctx.fillStyle = '#060a12';
        ctx.strokeStyle = '#1e293b';
        ctx.fillRect(scX, scY, scW, scH);
        ctx.strokeRect(scX, scY, scW, scH);

        const ivOriginX = scX + scW * 0.5;
        const ivOriginY = scY + scH * 0.7;

        ctx.strokeStyle = 'rgba(51, 65, 85, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(scX, ivOriginY);
        ctx.lineTo(scX + scW, ivOriginY);
        ctx.moveTo(ivOriginX, scY);
        ctx.lineTo(ivOriginX, scY + scH);
        ctx.stroke();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let vStep = -3.5; vStep <= 0.85; vStep += 0.05) {
          const currMa = calcPnCurrentMa(vStep);
          const px = ivOriginX + vStep * (scW * 0.4);
          const py = ivOriginY - Math.max(-scH * 0.25, Math.min(scH * 0.65, (currMa / 250) * (scH * 0.62)));
          if (vStep === -3.5) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Operating dot
        const curDotX = ivOriginX + Va * (scW * 0.4);
        const curMa = calcPnCurrentMa(Va);
        const curDotY = ivOriginY - Math.max(-scH * 0.25, Math.min(scH * 0.65, (curMa / 250) * (scH * 0.62)));
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(curDotX, curDotY, 5, 0, 2 * Math.PI);
        ctx.fill();

        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('Simplified empirical Is_A model', scX + 8, scY + scH - 8);

        ctx.font = '11px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`P-N JUNCTION ENERGY BAND BENDING (V_a = ${Va >= 0 ? '+' : ''}${Va.toFixed(2)} V)`, 30, 24);
      } else if (simulator.type === 'distillation_column') {
        renderDistillationColumn(rc, {
          refluxRatio: params['refluxRatio'] || 2.2,
          feedComposition: params['feedComposition'] || 0.45,
          relativeVolatility: params['relativeVolatility'] || 2.4,
          feedCondition: params['feedCondition'] !== undefined ? params['feedCondition'] : 1.0,
        });
      } else if (simulator.type === 'heat_exchanger') {
        renderHeatExchanger(rc, {
          hotInletTemp: params['hotInletTemp'] || 140,
          coldInletTemp: params['coldInletTemp'] || 25,
          hotFlowRate: params['hotFlowRate'] || 6.5,
          coldFlowRate: params['coldFlowRate'] || 10.0,
        });
      } else if (simulator.type === 'gas_absorption') {
        renderGasAbsorption(rc, {
          gasFlow: params['gasFlow'] || 18,
          liquidGasRatio: params['liquidGasRatio'] || 2.8,
          inletGasConc: params['inletGasConc'] || 8.0,
          henryConstant: params['henryConstant'] || 1.2,
        });
      } else if (simulator.type === 'sic_switching') {
        renderSicSwitching(rc, {
          busVoltage: params['busVoltage'] || 600,
          loadCurrent: params['loadCurrent'] || 35,
          gateResistance: params['gateResistance'] || 5,
          strayInductance: params['strayInductance'] || 15,
        });
      } else if (simulator.type === 'igbt_thermal') {
        renderIgbtThermal(rc, {
          switchingFreq: params['switchingFreq'] || 12,
          collectorCurrent: params['collectorCurrent'] || 90,
          dutyCycle: params['dutyCycle'] || 0.55,
          heatsinkRth: params['heatsinkRth'] || 0.22,
        });
      } else if (simulator.type === 'mosfet_channel') {
        renderMosfetChannel(rc, {
          gateVoltage: params['gateVoltage'] !== undefined ? params['gateVoltage'] : 1.8,
          drainVoltage: params['drainVoltage'] !== undefined ? params['drainVoltage'] : 1.2,
          oxideThickness: params['oxideThickness'] || 3.2,
          substrateDoping: params['substrateDoping'] || 17,
        });
      } else if (simulator.type === 'op_amp') {
        renderOpAmp(rc, {
          config: params['config'] || 0,
          rf: params['rf'] || 10,
          rin: params['rin'] || 2,
          vin: params['vin'] || 2.0,
          freq: params['freq'] || 1000,
          vsupply: params['vsupply'] || 15.0,
        });
      } else if (simulator.type === 'rc_transient') {
        renderRcTransient(rc, {
          circuitType: params['circuitType'] || 0,
          resistance: params['resistance'] || 100,
          reactanceVal: params['reactanceVal'] || 100,
          vSource: params['vSource'] || 10,
          switchingFreq: params['switchingFreq'] || 10,
        });
      } else if (simulator.type === 'otto_cycle') {
        renderOttoCycle(rc, {
          cycleType: params['cycleType'] || 0,
          compressionRatio: params['compressionRatio'] || 9.5,
          displacement: params['displacement'] || 2.0,
          rpm: params['rpm'] || 2400,
          pInlet: params['pInlet'] || 1.0,
          tMax: params['tMax'] || 2200,
        });
      } else if (simulator.type === 'projectile') {
        renderProjectile(rc, {
          launchVelocity: params['launchVelocity'] || 80,
          launchAngle: params['launchAngle'] || 45,
          launchHeight: params['launchHeight'] || 0,
          dragCoeff: params['dragCoeff'] !== undefined ? params['dragCoeff'] : 0.47,
          projectileMass: params['projectileMass'] || 2.0,
          crossSectionArea: params['crossSectionArea'] || 0.02,
        });
      } else if (simulator.type === 'photoelectric') {
        renderPhotoelectric(rc, {
          wavelength: params['wavelength'] || 380,
          intensity: params['intensity'] || 60,
          targetMaterial: params['targetMaterial'] || 2,
          retardingVoltage: params['retardingVoltage'] !== undefined ? params['retardingVoltage'] : 0.0,
        });
      } else if (simulator.type === 'bode_plot') {
        renderBodePlot(rc, {
          gainK: params['gainK'] || 2.0,
          naturalFreq: params['naturalFreq'] || 10.0,
          dampingRatio: params['dampingRatio'] || 0.4,
          timeDelay: params['timeDelay'] !== undefined ? params['timeDelay'] : 0.05,
          probeFreq: params['probeFreq'] || 10.0,
        });
      } else if (simulator.type === 'transformer_test') {
        renderTransformerTest(rc, {
          voc: params['voc'] || 230,
          ioc: params['ioc'] || 1.2,
          poc: params['poc'] || 85,
          vsc: params['vsc'] || 24,
          isc: params['isc'] || 10,
          psc: params['psc'] || 140,
          loadPowerFactor: params['loadPowerFactor'] || 0.85,
        });
      } else if (simulator.type === 'dc_motor') {
        renderDcMotor(rc, {
          armatureVoltage: params['armatureVoltage'] || 220,
          fieldCurrentRel: params['fieldCurrentRel'] || 1.0,
          extArmatureR: params['extArmatureR'] || 0.0,
          loadTorque: params['loadTorque'] || 25,
        });
      } else if (simulator.type === 'induction_motor') {
        renderInductionMotor(rc, {
          appliedVoltage: params['appliedVoltage'] || 400,
          poles: params['poles'] || 4,
          rStator: params['rStator'] || 0.4,
          xStator: params['xStator'] || 0.8,
          rRotor: params['rRotor'] || 0.35,
          xRotor: params['xRotor'] || 0.75,
          slip: params['slip'] !== undefined ? params['slip'] : 0.04,
        });
      } else if (simulator.type === 'solar_pv') {
        const ws = latestWorkerTypeRef.current === 'solar_pv' ? latestWorkerStateRef.current : null;
        renderSolarPv(rc, {
          irradiance: params['irradiance'] || 1000,
          cellTemp: params['cellTemp'] !== undefined ? params['cellTemp'] : 25,
          seriesCells: params['seriesCells'] || 60,
          rSeries: params['rSeries'] || 0.25,
          rShunt: params['rShunt'] || 350,
          ivSweep: Array.isArray(ws?.ivSweep) ? ws.ivSweep : undefined,
          workerVoc: typeof ws?.Voc === 'number' ? ws.Voc : undefined,
          workerIph: typeof ws?.Iph === 'number' ? ws.Iph : undefined,
          workerPmax: typeof ws?.Pmax === 'number' ? ws.Pmax : undefined,
          workerVmpp: typeof ws?.Vmpp === 'number' ? ws.Vmpp : undefined,
          workerImpp: typeof ws?.Impp === 'number' ? ws.Impp : undefined,
        });
      } else if (simulator.type === 'centrifugal_pump') {
        renderCentrifugalPump(rc, {
          pumpSpeed: params['pumpSpeed'] || 1750,
          impellerDia: params['impellerDia'] || 220,
          staticHead: params['staticHead'] || 15,
          systemResistanceK: params['systemResistanceK'] || 0.004,
        });
      } else if (simulator.type === 'refrigeration_cycle') {
        renderRefrigerationCycle(rc, {
          evapTemp: params['evapTemp'] !== undefined ? params['evapTemp'] : -5,
          condTemp: params['condTemp'] !== undefined ? params['condTemp'] : 45,
          subcooling: params['subcooling'] || 5,
          superheat: params['superheat'] || 6,
          compressorEff: params['compressorEff'] || 75,
          coolingCapacityKw: params['coolingCapacityKw'] || 10,
        });
      } else if (simulator.type === 'root_locus') {
        renderRootLocus(rc, {
          gainK: params['gainK'] || 5.0,
          pole1: params['pole1'] !== undefined ? params['pole1'] : 0,
          pole2: params['pole2'] !== undefined ? params['pole2'] : -2,
          pole3: params['pole3'] !== undefined ? params['pole3'] : -5,
          zero1: params['zero1'] !== undefined ? params['zero1'] : -4,
        });
      } else if (simulator.type === 'batch_pfr') {
        renderBatchPfr(rc, {
          reactorType: params['reactorType'] || 0,
          order: params['order'] || 1,
          kRate: params['kRate'] || 0.05,
          tempC: params['tempC'] || 65,
          actEnergy: params['actEnergy'] || 45,
          ca0: params['ca0'] || 2.0,
          volOrTime: params['volOrTime'] || 30,
        });
      } else if (simulator.type === 'rc_beam') {
        renderRcBeam(rc, {
          beamWidth: params['beamWidth'] || 300,
          beamDepth: params['beamDepth'] || 500,
          cover: params['cover'] || 40,
          fc: params['fc'] || 30,
          fy: params['fy'] || 500,
          rebarCount: params['rebarCount'] || 4,
          barDiameter: params['barDiameter'] || 20,
          appliedMoment: params['appliedMoment'] || 180,
        });
      } else if (simulator.type === 'column_buckling') {
        renderColumnBuckling(rc, {
          lengthL: params['length'] || 6.0,
          axialLoadP: params['axialLoad'] || 3500,
          kFactor: params['kFactor'] || 1.0,
          elasticModulusE: params['elasticModulus'] || 200,
          momentOfInertiaIy: params['momentOfInertia'] || 151,
          imperfectionDelta0: params['imperfection'] || 12,
          timeSec: localTime,
        });
      } else if (simulator.type === 'liquid_extraction') {
        renderLiquidExtraction(rc, {
          feedRateF: params['feedRate'] || 1000,
          soluteFeedConcXF: (params['soluteFeedConc'] || 30) / 100,
          solventRateS: params['solventRate'] || 1200,
          partitionCoeffM: params['partitionCoeff'] || 1.15,
          targetRecoveryRec: params['targetRecovery'] || 95.0,
          timeSec: localTime,
        });
      } else if (simulator.type === 'quantum_tunneling') {
        renderQuantumTunneling(rc, {
          barrierHeightV0: params['barrierHeight'] || 0.25,
          barrierWidthD: params['barrierWidth'] || 2.8,
          wellWidthW: params['wellWidth'] || 4.8,
          biasVoltageVa: params['biasVoltage'] || 0.14,
          tempK: params['tempK'] || 300,
          timeSec: localTime,
        });
      } else if (simulator.type === 'power_factor') {
        renderPowerFactor(rc, {
          activePowerKw: params['activePowerKw'] ?? 250,
          initialPf: params['initialPf'] ?? 0.72,
          targetPf: params['targetPf'] ?? 0.96,
          lineVoltage: params['lineVoltage'] ?? 400,
          frequency: params['frequency'] ?? 50,
        });
      } else if (simulator.type === 'pipe_flow') {
        renderPipeFlow(rc, {
          flowRateM3h: params['flowRateM3h'] ?? 45,
          pipeDiaMm: params['pipeDiaMm'] ?? 100,
          pipeLengthM: params['pipeLengthM'] ?? 100,
          roughnessMm: params['roughnessMm'] ?? 0.045,
          viscosityCp: params['viscosityCp'] ?? 1.0,
        });
      } else if (simulator.type === 'relay_tcc') {
        renderRelayTcc(rc, {
          faultCurrentA: params['faultCurrentA'] ?? 2400,
          pickupDownA: params['pickupDownA'] ?? 200,
          tmsDown: params['tmsDown'] ?? 0.15,
          pickupUpA: params['pickupUpA'] ?? 400,
          tmsUp: params['tmsUp'] ?? 0.40,
        });
      } else if (simulator.type === 'brayton_cycle') {
        renderBraytonCycle(rc, {
          pressureRatio: params['pressureRatio'] ?? 12,
          compInletTempC: params['compInletTempC'] ?? 15,
          turbineInletTempC: params['turbineInletTempC'] ?? 1150,
          compEff: params['compEff'] ?? 85,
          turbEff: params['turbEff'] ?? 88,
        });
      } else if (simulator.type === 'battery_bms') {
        renderBatteryBms(rc, {
          socPct: params['socPct'] ?? 75,
          cRate: params['cRate'] ?? 1.5,
          seriesCells: Math.round(params['seriesCells'] ?? 12),
          cellRintMohm: params['cellRintMohm'] ?? 25,
          ambientTempC: params['ambientTempC'] ?? 25,
        });
      } else if (simulator.type === 'cmos_inverter') {
        renderCmosInverter(rc, {
          vdd: params['vdd'] ?? 3.3,
          vin: params['vin'] ?? 1.65,
          betaRatio: params['betaRatio'] ?? 1.0,
          vthAbs: params['vthAbs'] ?? 0.70,
          switchFreqMhz: params['switchFreqMhz'] ?? 100,
        });
      } else if (simulator.type === 'open_channel') {
        renderOpenChannel(rc, {
          dischargeQ: params['dischargeQ'] ?? 6.0,
          channelWidthB: params['channelWidthB'] ?? 3.0,
          flowDepthY1: params['flowDepthY1'] ?? 0.45,
          bedSlopeS0: params['bedSlopeS0'] ?? 0.003,
          manningN: params['manningN'] ?? 0.013,
        });
      } else if (simulator.type === 'wheatstone_bridge') {
        renderWheatstoneBridge(rc, {
          excitationV: params['excitationV'] ?? 5.0,
          microstrain: params['microstrain'] ?? 1000,
          gaugeFactor: params['gaugeFactor'] ?? 2.1,
          bridgeConfig: params['bridgeConfig'] ?? 1,
          inaGain: params['inaGain'] ?? 200,
        });
      } else {
        const midY = h * 0.5;
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 30; x < w - 30; x++) {
          const t = localTime + ((x - 30) / (w - 60)) * 0.05;
          const y = midY - Math.sin(2 * Math.PI * 2 * t) * (h * 0.28);
          if (x === 30) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.font = '11px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#06b6d4';
        ctx.fillText(`${simulator.title} - Continuous Physics Active`, 40, 24);
      }

      // -----------------------------------------------------------------------
      // INTERACTIVE CANVAS PROBE RETICLE & PRECISION HUD
      // -----------------------------------------------------------------------
      if (probeCoord) {
        const px = probeCoord.x;
        const py = probeCoord.y;

        // Crosshair Lines
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.6)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, h);
        ctx.moveTo(0, py);
        ctx.lineTo(w, py);
        ctx.stroke();
        ctx.setLineDash([]);

        // Reticle Center
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.stroke();

        // Floating Precision Info Box
        const boxW = 150;
        const boxH = 44;
        const bx = Math.min(w - boxW - 8, Math.max(8, px + 14));
        const by = Math.min(h - boxH - 8, Math.max(8, py - 50));

        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.font = 'bold 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#06b6d4';
        ctx.fillText('CALIBRATED VECTOR PROBE', bx + 8, by + 14);

        ctx.font = '9px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`COORDS: (${Math.round(px)}px, ${Math.round(py)}px)`, bx + 8, by + 26);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`TIME: ${localTime.toFixed(2)}s | 60 FPS`, bx + 8, by + 38);
      }

      // -----------------------------------------------------------------------
      // SAFE OPERATING AREA (SOA) VS ALARM/TRIP ZONES SHADING OVERLAY
      // -----------------------------------------------------------------------
      if (showSoaOverlay) {
        renderSoaOverlay(ctx, w, h, simulator.type, rawParamsRef.current, isFaultActive);
      }

      // Precision Hover Crosshair & Coordinate HUD Pill
      if (probeCoord && !showDualCursors) {
        drawHoverCrosshairHUD(ctx, w, h, probeCoord, useDaylightCanvas);
      }

      // -----------------------------------------------------------------------
      // CRT PHOSPHOR GLOW DECAY & SCANLINE RASTER
      // -----------------------------------------------------------------------
      if (isCrtMode && !isProjectorMode) {
        ctx.save();
        // Faint cathode ray scanlines
        ctx.fillStyle = 'rgba(0, 255, 65, 0.032)';
        for (let y = 0; y < h; y += 4) {
          ctx.fillRect(0, y, w, 1.5);
        }

        // Phosphor vignette curvature
        const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(1, 'rgba(4, 32, 14, 0.42)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // CRT Phosphor HUD status watermark
        ctx.font = 'bold 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#4ade80';
        ctx.fillText('CRT P31 PHOSPHOR GLOW [PERSISTENCE: 240ms | 60Hz CALIBRATED]', 12, h - 12);
        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // CLASSROOM PROJECTOR MODE HUD WATERMARK
      // -----------------------------------------------------------------------
      if (isProjectorMode) {
        ctx.save();
        ctx.font = 'bold 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#0f172a';
        ctx.fillText('CLASSROOM PROJECTOR MODE [HIGH CONTRAST | 3px STROKES | 1.35x AXES]', 12, h - 12);
        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // DUAL-CURSOR SCOPE MEASUREMENT BARS (T1, T2, Δt, f=1/Δt, ΔV)
      // -----------------------------------------------------------------------
      if (showDualCursors) {
        const c1X = Math.round(w * cursor1Ratio);
        const c2X = Math.round(w * cursor2Ratio);
        const deltaRatio = Math.abs(cursor2Ratio - cursor1Ratio);
        // Calibrated horizontal timebase: 20.0ms full-scale sweep
        const dtMs = deltaRatio * 20.0;
        const dtSec = Math.max(0.00001, dtMs / 1000);
        const freqHz = 1 / dtSec;
        // Calibrated vertical amplitude estimate
        const vScale = rawParamsRef.current['busVoltage'] || rawParamsRef.current['amplitude'] || rawParamsRef.current['inletGasConc'] || 230;
        const dvEstimate = (deltaRatio * vScale * 1.414).toFixed(1);

        ctx.save();

        // Cursor 1 (T1 - Cyan / CRT Phosphor)
        ctx.strokeStyle = isCrtMode && !isProjectorMode ? '#4ade80' : (isProjectorMode ? '#0284c7' : '#06b6d4');
        ctx.lineWidth = isProjectorMode ? 3 : 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(c1X, 0);
        ctx.lineTo(c1X, h);
        ctx.stroke();

        // T1 Top Handle Tag
        ctx.fillStyle = isCrtMode && !isProjectorMode ? 'rgba(74, 222, 128, 0.25)' : (isProjectorMode ? 'rgba(2, 132, 199, 0.2)' : 'rgba(6, 182, 212, 0.25)');
        ctx.strokeStyle = isCrtMode && !isProjectorMode ? '#4ade80' : (isProjectorMode ? '#0284c7' : '#06b6d4');
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.roundRect(c1X - 16, 28, 32, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.font = 'bold 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = isCrtMode && !isProjectorMode ? '#4ade80' : (isProjectorMode ? '#0369a1' : '#38bdf8');
        ctx.textAlign = 'center';
        ctx.fillText('T1', c1X, 40);

        // Cursor 2 (T2 - Amber / CRT Bright Phosphor)
        ctx.strokeStyle = isCrtMode && !isProjectorMode ? '#86efac' : (isProjectorMode ? '#b45309' : '#f59e0b');
        ctx.lineWidth = isProjectorMode ? 3 : 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(c2X, 0);
        ctx.lineTo(c2X, h);
        ctx.stroke();

        // T2 Top Handle Tag
        ctx.fillStyle = isCrtMode && !isProjectorMode ? 'rgba(134, 239, 172, 0.25)' : (isProjectorMode ? 'rgba(180, 83, 9, 0.2)' : 'rgba(245, 158, 11, 0.25)');
        ctx.strokeStyle = isCrtMode && !isProjectorMode ? '#86efac' : (isProjectorMode ? '#b45309' : '#f59e0b');
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.roundRect(c2X - 16, 28, 32, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.font = 'bold 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = isCrtMode && !isProjectorMode ? '#86efac' : (isProjectorMode ? '#b45309' : '#fbbf24');
        ctx.textAlign = 'center';
        ctx.fillText('T2', c2X, 40);

        // Horizontal connecting measurement line
        const barY = 52;
        ctx.strokeStyle = isCrtMode && !isProjectorMode ? 'rgba(74, 222, 128, 0.6)' : (isProjectorMode ? 'rgba(15, 23, 42, 0.6)' : 'rgba(148, 163, 184, 0.6)');
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(c1X, barY);
        ctx.lineTo(c2X, barY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Floating Precision Scope Measurement Banner
        const hudW = Math.min(440, w - 24);
        const hudH = 34;
        const hudX = Math.max(12, (w - hudW) / 2);
        const hudY = 10;

        ctx.fillStyle = isProjectorMode ? 'rgba(241, 245, 249, 0.95)' : 'rgba(3, 7, 18, 0.92)';
        ctx.strokeStyle = isCrtMode && !isProjectorMode ? '#22c55e' : (isProjectorMode ? '#cbd5e1' : '#0284c7');
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, hudW, hudH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.font = 'bold 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = isCrtMode && !isProjectorMode ? '#4ade80' : (isProjectorMode ? '#0369a1' : '#38bdf8');
        ctx.fillText(`Δt = ${dtMs.toFixed(2)} ms`, hudX + 12, hudY + 21);

        ctx.fillStyle = isCrtMode && !isProjectorMode ? '#86efac' : (isProjectorMode ? '#b45309' : '#fbbf24');
        ctx.fillText(`f = ${freqHz.toFixed(1)} Hz`, hudX + 124, hudY + 21);

        ctx.fillStyle = isProjectorMode ? '#334155' : '#94a3b8';
        ctx.fillText(`ΔV ≈ ${dvEstimate} V`, hudX + 228, hudY + 21);

        ctx.font = '8px "IBM Plex Mono", monospace';
        ctx.fillStyle = isCrtMode && !isProjectorMode ? '#16a34a' : (isProjectorMode ? '#64748b' : '#64748b');
        ctx.fillText('DRAG T1/T2 TO MEASURE', hudX + 322, hudY + 21);

        ctx.restore();
      }

      animRef.current = requestAnimationFrame(render);
    };

    animRef.current = requestAnimationFrame(render);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      physicsAudio.stopAll();
    };
  }, [simulator, isRunning, simSpeed, params, showGrid, isMuted, probeCoord, showDualCursors, cursor1Ratio, cursor2Ratio, isCrtMode, showSoaOverlay, isFaultActive, isProjectorMode, hasGhostTrace, isLight]);

  // Peer simulators in same department
  const peerSimulators = ALL_AVAILABLE_SIMULATORS.filter(
    (s) => s.discipline === simulator.discipline && s.id !== simulator.id
  );

  return (
    <div className={`w-full flex flex-col bg-[#080d16] text-slate-100 ${isEmbedMode ? 'h-full overflow-hidden' : 'overflow-x-clip'} select-none`}>
      {/* 1. Sleek Breadcrumb & Peer Navigation Bar (Hidden in embed mode) */}
      {!isEmbedMode && (
        <nav aria-label="Breadcrumb & Laboratory Switcher" className="h-10 px-3 sm:px-5 bg-slate-950/95 border-b border-slate-800/80 flex items-center justify-between gap-2 shrink-0 z-30 shadow-sm">
          {/* Breadcrumbs & Peer Switcher */}
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400 min-w-0">
            {onBackToHome && (
              <>
                <button
                  onClick={onBackToHome}
                  className="hover:text-cyan-400 transition-colors shrink-0 hidden xs:inline"
                  title="Return to home page"
                >
                  Home
                </button>
                <span className="text-slate-600 shrink-0 hidden xs:inline">/</span>
              </>
            )}
            {onBackToDepartment && (
              <>
                <button
                  onClick={() => onBackToDepartment(simulator.discipline)}
                  className="hover:text-cyan-400 transition-colors flex items-center gap-1 font-bold text-slate-300 shrink-0"
                  title={`Return to ${simulator.disciplineName}`}
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span className="hidden sm:inline">{simulator.disciplineName}</span>
                  <span className="sm:hidden">{simulator.badge}</span>
                </button>
                <span className="text-slate-600 shrink-0">/</span>
              </>
            )}

            {/* Current Simulator Title with Peer Switcher Popover */}
            <div className="relative shrink min-w-0">
              <button
                onClick={() => setPeerDropdownOpen(!peerDropdownOpen)}
                className="flex items-center gap-1.5 text-cyan-300 font-bold hover:text-cyan-200 transition-colors bg-slate-900/80 px-2 py-1 rounded-lg border border-slate-800 text-xs truncate"
                title="Switch to another simulator in this department"
              >
                <span className="truncate text-xs font-bold text-cyan-300 leading-none">
                  {simulator.title}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {/* Peer Switcher Dropdown */}
              {peerDropdownOpen && onSelectSimulator && (
                <div className="absolute left-0 top-full mt-1 w-72 sm:w-80 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95">
                  <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider px-2 py-1 border-b border-slate-800 mb-1">
                    Switch Simulator ({simulator.disciplineName}):
                  </div>
                  <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1">
                    {peerSimulators.map((peer) => (
                      <button
                        key={peer.id}
                        onClick={() => onSelectSimulator(peer)}
                        className="w-full text-left p-2 rounded-xl hover:bg-slate-800 transition-colors flex items-start gap-2"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-white truncate">{peer.title}</div>
                          <div className="text-[10px] font-mono text-slate-400">{peer.badge} • {peer.difficulty}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-cyan-950/50 border border-cyan-800/40 text-cyan-400 font-mono text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <span>{simulator.difficulty}</span>
            </span>
          </div>
        </nav>
      )}

      {/* 2. Semantic Page Header: <h1> Title, Discipline Badge, and Concise 1-Sentence Technical Summary */}
      {!isEmbedMode && (
        <header className="px-3 sm:px-5 py-1.5 sm:py-2 bg-slate-950 border-b border-slate-800 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight leading-tight m-0">
                {simulator.title}
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono text-[10px] font-bold uppercase tracking-wider">
                {simulator.disciplineName}
              </span>
              {simulator.standardReference && (
                <span className="hidden md:inline-block px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/30 text-blue-400 font-mono text-[10px] truncate max-w-xs">
                  {simulator.standardReference.split('/')[0].trim()}
                </span>
              )}
            </div>
            <span className="hidden lg:inline-block px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[10px]">
              {simulator.badge}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-snug max-w-5xl m-0 mt-0.5 font-sans line-clamp-1" title={simulator.description}>
            {simulator.description}
          </p>
        </header>
      )}

      {/* 3. Interactive Toolbar Controls (Wrapped in <aside aria-label="Simulation Controls">) */}
      {!isEmbedMode && (
        <aside
          aria-label="Simulation Controls"
          data-nosnippet="true"
          className="px-3 sm:px-5 py-1.5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0 z-20 flex-wrap"
        >
          <div className="flex items-center gap-1.5" data-nosnippet="true">
            <span className="text-[10px] font-mono uppercase text-slate-500 tracking-wider font-bold hidden sm:inline" aria-hidden="true">
              Controls:
            </span>
            <button
              data-nosnippet="true"
              aria-hidden="true"
              onClick={() => setIsRunning(!isRunning)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                isRunning
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
              }`}
              title={isRunning ? 'Pause physics engine' : 'Run physics engine'}
            >
              {isRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{isRunning ? 'Pause' : 'Run'}</span>
            </button>

            {/* Simulation Speed */}
            <div data-nosnippet="true" aria-hidden="true" className="flex items-center gap-0.5 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
              {[0.5, 1.0, 2.0].map((spd) => (
                <button
                  key={spd}
                  data-nosnippet="true"
                  aria-hidden="true"
                  onClick={() => setSimSpeed(spd)}
                  className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold transition-colors ${
                    simSpeed === spd
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            {/* Guided Lab Experiments Modal Button */}
            <button
              data-nosnippet="true"
              aria-hidden="true"
              onClick={() => setShowExperimentsModal(true)}
              className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm"
              title="Open guided physics experiments and laboratory challenges"
            >
              <FlaskConical className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Guided Labs</span>
              <span className="text-[10px] px-1 py-0.2 rounded bg-amber-400/20 text-amber-300 font-mono">
                {completedLabIds.length > 0 ? `${completedLabIds.length}/${experiments.length}` : experiments.length}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0" data-nosnippet="true">
            {/* Acoustic Audio Toggle */}
            <button
              data-nosnippet="true"
              aria-hidden="true"
              onClick={() => {
                const newMuted = physicsAudio.toggleMute();
                setIsMuted(newMuted);
              }}
              className={`p-1.5 rounded-lg border text-xs transition-colors ${
                !isMuted
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                  : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
              title={!isMuted ? 'Acoustic feedback enabled' : 'Unmute realistic physics acoustics'}
            >
              {!isMuted ? <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            {/* Dual-Cursor Scope Toggle */}
            <button
              data-nosnippet="true"
              aria-hidden="true"
              onClick={() => setShowDualCursors(!showDualCursors)}
              className={`px-2 py-1 rounded-lg border text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                showDualCursors
                  ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-300 shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title="Toggle interactive dual-cursor scope measurement (Δt, f, ΔV)"
            >
              <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">Scope Cursors</span>
            </button>

            {/* Pin Ghost Trace (Before vs After Compare Mode) */}
            <button
              data-nosnippet="true"
              onClick={toggleGhostTrace}
              className={`px-2 py-1 rounded-lg border text-xs font-mono font-bold transition-all flex items-center gap-1 ${
                hasGhostTrace
                  ? 'bg-purple-500/20 border-purple-500/60 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.2)]'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title="Pin current canvas state as a ghost overlay to compare before & after parameter changes"
            >
              <Layers className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden md:inline">{hasGhostTrace ? 'Clear Ghost' : 'Pin Ghost'}</span>
            </button>

            {/* Display Options Popover (Projector, CRT, SOA, Grid) */}
            <div className="relative" data-nosnippet="true">
              <button
                data-nosnippet="true"
                aria-hidden="true"
                onClick={() => setDisplayMenuOpen(!displayMenuOpen)}
                className={`px-2 py-1 rounded-lg border text-xs font-mono font-bold transition-all flex items-center gap-1 ${
                  isProjectorMode || isCrtMode || showSoaOverlay
                    ? 'bg-slate-800 border-cyan-500/50 text-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                }`}
                title="Display modes: Projector, CRT Phosphor, SOA Zone, Background Grid"
              >
                <Sun className={`w-3.5 h-3.5 ${isProjectorMode ? 'text-amber-400' : 'text-cyan-400'}`} />
                <span className="hidden md:inline">Display</span>
                <ChevronDown className="w-2.5 h-2.5 text-slate-400" />
              </button>

              {displayMenuOpen && (
                <div
                  className="absolute right-0 top-full mt-1.5 w-52 rounded-xl bg-slate-900/98 border border-slate-700 shadow-2xl p-1.5 z-50 font-mono text-xs space-y-1 animate-in fade-in zoom-in-95 duration-150"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => { toggleProjectorMode(); setDisplayMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                      isProjectorMode ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5"><Sun className="w-3.5 h-3.5" /> Projector Mode</span>
                    <span className="text-[10px]">{isProjectorMode ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    onClick={() => { toggleCrtMode(); setDisplayMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                      isCrtMode && !isProjectorMode ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5"><Tv className="w-3.5 h-3.5 text-emerald-400" /> CRT Phosphor</span>
                    <span className="text-[10px]">{isCrtMode && !isProjectorMode ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    onClick={() => { setShowSoaOverlay(!showSoaOverlay); setDisplayMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                      showSoaOverlay ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> SOA Plot</span>
                    <span className="text-[10px]">{showSoaOverlay ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    onClick={() => { setShowGrid(!showGrid); setDisplayMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                      showGrid ? 'bg-slate-800 text-cyan-300 font-bold' : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5"><Grid className="w-3.5 h-3.5 text-cyan-400" /> Grid Overlay</span>
                    <span className="text-[10px]">{showGrid ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Reset Parameters */}
            <button
              data-nosnippet="true"
              aria-hidden="true"
              onClick={handleResetDefaults}
              className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors"
              title="Reset parameters to default"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            </button>

            {/* Printable 1-Page Lab Worksheet Button */}
            <button
              data-nosnippet="true"
              aria-hidden="true"
              onClick={handlePrintLabSheet}
              className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-300 hover:text-white transition-all flex items-center gap-1.5 shadow-sm"
              title="Print 1-Page University Lab & Engineering RCA Sheet (@media print)"
            >
              <Printer className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden md:inline">Print Lab Sheet</span>
            </button>

            {/* Export Dropdown Menu (Time-Series CSV & Annotated PNG) */}
            <div className="relative" data-nosnippet="true">
              <button
                data-nosnippet="true"
                aria-hidden="true"
                onClick={() => setExportMenuOpen(!exportMenuOpen)}
                className="px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-300 hover:text-white transition-all flex items-center gap-1 shadow-sm"
                title="Export telemetry CSV & annotated waveform PNG"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Export</span>
                <ChevronDown className="w-2.5 h-2.5 text-emerald-400" />
              </button>

              {exportMenuOpen && (
                <div 
                  className="absolute right-0 top-full mt-1.5 w-60 rounded-xl bg-slate-900/98 border border-slate-700 shadow-2xl p-1.5 z-50 font-sans text-xs animate-in fade-in zoom-in-95 duration-150"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={handleExportCSV}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-200 hover:bg-slate-800 hover:text-emerald-300 transition-colors text-left"
                  >
                    <div>
                      <div className="font-bold flex items-center gap-1.5">
                        <span>Time-Series (.CSV)</span>
                      </div>
                      <div className="text-[10px] text-slate-400">Buffered 200 samples & telemetry</div>
                    </div>
                    <Download className="w-4 h-4 text-emerald-400 shrink-0" />
                  </button>
                  <button
                    onClick={handleDownloadAnnotatedPng}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors text-left border-t border-slate-800/80 mt-1 pt-1.5"
                  >
                    <div>
                      <div className="font-bold flex items-center gap-1.5">
                        <span>Annotated Plot (.PNG)</span>
                      </div>
                      <div className="text-[10px] text-slate-400">Header & footer title, params, standards</div>
                    </div>
                    <Camera className="w-4 h-4 text-cyan-400 shrink-0" />
                  </button>
                  <button
                    onClick={() => { handleSnapshot(); setExportMenuOpen(false); }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-200 hover:bg-slate-800 hover:text-slate-300 transition-colors text-left"
                  >
                    <div>
                      <div className="font-medium text-slate-300">Raw Canvas (.PNG)</div>
                      <div className="text-[10px] text-slate-500">Unannotated oscilloscope waveform</div>
                    </div>
                    <Camera className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                </div>
              )}
            </div>

            {/* A/B Ghost Reference Snapshot Overlay */}
            <button
              data-nosnippet="true"
              onClick={toggleGhostReference}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-bold transition-colors ${
                ghostSnapshotUrl
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                  : 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300 hover:text-white'
              }`}
              title={ghostSnapshotUrl ? 'Clear pinned A/B reference overlay' : 'Pin current frame as A/B ghost reference overlay'}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{ghostSnapshotUrl ? 'Clear Ref' : 'Pin Ref'}</span>
            </button>

            {/* Keyboard Shortcuts Cheat-Sheet */}
            <button
              data-nosnippet="true"
              onClick={() => setShowShortcutsModal(true)}
              className="hidden sm:inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-cyan-300 text-xs font-mono font-bold transition-colors"
              title="Keyboard Shortcuts (?)"
              aria-label="Keyboard Shortcuts"
            >
              ?
            </button>

            {/* Fullscreen Toggle */}
            <button
              data-nosnippet="true"
              aria-hidden="true"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen Workbench'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-cyan-400" /> : <Maximize2 className="w-3.5 h-3.5 text-slate-400" />}
            </button>

            {/* LMS Embed Modal Button */}
            <button
              data-nosnippet="true"
              aria-hidden="true"
              onClick={() => setShowEmbedModal(true)}
              className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-purple-950/40 border border-slate-800 hover:border-purple-500/50 text-xs text-purple-300 hover:text-white transition-all flex items-center gap-1"
              title="Embed this interactive simulator in Canvas, Moodle, Blackboard, or LMS"
            >
              <Code className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden lg:inline">Embed in LMS</span>
            </button>

            {/* Share with Stateful Scenario Permalink & LMS Embed Menu */}
            <div className="relative" data-nosnippet="true">
              <button
                data-nosnippet="true"
                aria-hidden="true"
                onClick={() => setShareMenuOpen(!shareMenuOpen)}
                className="px-2 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-xs font-bold text-sky-300 hover:text-white transition-all flex items-center gap-1 shadow-sm"
                aria-expanded={shareMenuOpen}
                title="Share exact simulation scenario or copy LMS embed code"
              >
                <Share2 className="w-3 h-3 text-sky-400" />
                <span className="hidden sm:inline">{copiedLink ? 'Copied!' : 'Share Scenario'}</span>
                <ChevronDown className="w-2.5 h-2.5 text-sky-400" />
              </button>

              {shareMenuOpen && (
                <div 
                  className="absolute right-0 top-full mt-1.5 w-64 rounded-xl bg-slate-900/98 border border-slate-700 shadow-2xl p-2 z-50 font-sans text-xs animate-in fade-in zoom-in-95 duration-150"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-1.5 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold border-b border-slate-800 pb-1 mb-1.5">
                    Share Exact Scenario State
                  </div>
                  <button
                    onClick={handleCopyScenarioLink}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-slate-800/60 hover:bg-slate-800 text-slate-200 hover:text-cyan-300 transition-colors text-left"
                  >
                    <div>
                      <div className="font-bold flex items-center gap-1.5">
                        <span>Copy Scenario Link</span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[170px]">With active sliders & speed</div>
                    </div>
                    <Copy className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  </button>
                  <button
                    onClick={handleCopyScenarioEmbed}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-purple-950/40 hover:bg-purple-950/70 border border-purple-500/30 text-purple-200 hover:text-white transition-colors text-left mt-1.5"
                  >
                    <div>
                      <div className="font-bold flex items-center gap-1.5">
                        <span>Copy &lt;iframe&gt; Embed Code</span>
                      </div>
                      <div className="text-[10px] text-purple-300/80">For Canvas, Moodle, Blackboard, Notion</div>
                    </div>
                    <Code className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  </button>
                  <div className="border-t border-slate-800/80 mt-2 pt-1.5 space-y-0.5">
                    <button
                      onClick={() => handleSocialShare('linkedin')}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-blue-300 transition-colors text-left text-[11px]"
                    >
                      <span>Share on LinkedIn</span>
                      <span className="text-[10px] font-mono text-blue-400 font-bold">in</span>
                    </button>
                    <button
                      onClick={() => handleSocialShare('twitter')}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-sky-300 transition-colors text-left text-[11px]"
                    >
                      <span>Share on X (Twitter)</span>
                      <span className="text-[10px] font-mono text-sky-400 font-bold">𝕏</span>
                    </button>
                    {typeof navigator !== 'undefined' && !!(navigator as any).share && (
                      <button
                        onClick={() => handleSocialShare('web_share')}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-cyan-300 transition-colors text-left text-[11px] border-t border-slate-800/80 mt-1 pt-1"
                      >
                        <span>More Options...</span>
                        <Share2 className="w-3 h-3 text-slate-400" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      )}

      {/* Snapshot Toast notification */}
      {snapshotToast && (
        <div className="fixed top-14 right-4 z-50 px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs shadow-2xl flex items-center gap-1.5 animate-bounce">
          <Camera className="w-3.5 h-3.5" />
          <span>Canvas PNG captured!</span>
        </div>
      )}

      {/* Mobile-only Segmented Control (< lg) (Hidden in embed mode) */}
      {!isEmbedMode && (
        <div className="lg:hidden flex items-center bg-slate-950 border-b border-slate-800 p-1 shrink-0">
          <button
            onClick={() => setMobileTab('workbench')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all text-center ${
              mobileTab === 'workbench'
                ? 'bg-cyan-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Simulation Canvas
          </button>
          <button
            onClick={() => setMobileTab('parameters')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all text-center ${
              mobileTab === 'parameters'
                ? 'bg-cyan-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Parameters ({simulator.parameters.length})
          </button>
          <button
            onClick={() => setMobileTab('analysis')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all text-center ${
              mobileTab === 'analysis'
                ? 'bg-cyan-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Theory &amp; Insights
          </button>
        </div>
      )}

      {/* 3. Main Workbench Workspace: FIRST PRIORITY OPERATIONAL WORKBENCH (Dominant 100% Viewport Stage) */}
      <main
        id="workbench-stage"
        className={`w-full shrink-0 ${
          isEmbedMode
            ? 'h-full flex-1 p-0'
            : isFullscreen
              ? 'h-[calc(100vh-60px)] min-h-[600px] p-2'
              : 'h-[calc(100vh-195px)] min-h-[530px] max-h-[960px] p-1.5 sm:p-2'
        } overflow-hidden`}
      >
        <div className={`h-full w-full ${isEmbedMode ? 'flex flex-col' : 'grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-2.5'} overflow-hidden`}>
          
          {/* PRIMARY WORKBENCH STAGE: Giant Interactive Simulation Canvas */}
          <div
            className={`${
              isEmbedMode
                ? 'w-full h-full flex-1 rounded-none border-0'
                : 'lg:col-span-7 xl:col-span-7 2xl:col-span-7 rounded-xl border'
            } ${
              isProjectorMode ? 'bg-white border-slate-300 shadow-xl' : 'bg-slate-950 border-slate-800 shadow-2xl'
            } h-full flex flex-col min-h-0 overflow-hidden relative ${
              !isEmbedMode && (mobileTab === 'parameters' || mobileTab === 'analysis') ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Canvas Header Strip */}
            <div className={`h-7 px-3 border-b flex items-center justify-between text-[11px] font-mono shrink-0 ${
              isProjectorMode ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-slate-900/95 border-slate-800 text-slate-400'
            }`}>
              <div className="flex items-center gap-2.5">
                <span className={`flex items-center gap-1.5 font-bold ${isProjectorMode ? 'text-blue-700' : 'text-cyan-400'}`}>
                  <span className={`w-2 h-2 rounded-full animate-pulse ${isProjectorMode ? 'bg-blue-600' : 'bg-cyan-400'}`} />
                  <span>60 FPS FIRST-PRINCIPLES SOLVER</span>
                </span>
                <span className="text-slate-400 hidden sm:inline">|</span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-slate-500">
                  <Crosshair className="w-3 h-3 text-cyan-500" />
                  <span>Hover canvas for probe</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                {!isMuted && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-emerald-600 font-bold">
                    <Volume2 className="w-3 h-3" />
                    <span>Acoustics Active</span>
                  </span>
                )}
                <span className="truncate max-w-[200px] sm:max-w-none text-slate-500">
                  {simulator.physicalLaw}
                </span>
              </div>
            </div>

            {/* FULL-SIZE CANVAS VIEWPORT (Takes 100% of remaining vertical & horizontal space!) */}
            <div
              ref={canvasContainerRef}
              className={`flex-1 min-h-0 relative w-full h-full transition-colors duration-300 ${
                isProjectorMode ? 'bg-white' : (isCrtMode ? 'bg-[#021006] shadow-[inset_0_0_80px_rgba(34,197,94,0.12)]' : 'bg-[#060b13]')
              }`}
            >
              {ghostSnapshotUrl && (
                <>
                  <img
                    src={ghostSnapshotUrl}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-contain opacity-35 pointer-events-none z-10 select-none"
                  />
                  <div className="absolute top-3 left-3 z-20 pointer-events-none inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-950/85 border border-amber-500/40 text-[10px] font-mono font-bold text-amber-300 shadow-lg">
                    <Layers className="w-3 h-3" />
                    <span>A/B GHOST REFERENCE ACTIVE</span>
                  </div>
                </>
              )}
              {/* Embed mode floating quick controls */}
              {isEmbedMode && (
                <div className="absolute top-2 right-2 z-40 flex items-center gap-1.5 bg-slate-950/85 backdrop-blur-md border border-slate-800 rounded-lg px-2.5 py-1 shadow-lg text-[11px] font-mono">
                  <button
                    onClick={() => setIsRunning(!isRunning)}
                    className="text-slate-300 hover:text-white flex items-center gap-1"
                    title={isRunning ? 'Pause' : 'Run'}
                  >
                    {isRunning ? <Pause className="w-3 h-3 text-amber-400" /> : <Play className="w-3 h-3 text-emerald-400" />}
                    <span className="text-[10px]">{isRunning ? 'Pause' : 'Run'}</span>
                  </button>
                  <span className="text-slate-700">|</span>
                  <button
                    onClick={handleResetDefaults}
                    className="text-slate-300 hover:text-white flex items-center gap-1"
                    title="Reset Parameters"
                  >
                    <RotateCcw className="w-3 h-3 text-cyan-400" />
                    <span className="text-[10px]">Reset</span>
                  </button>
                  <span className="text-slate-700">|</span>
                  <a
                    href={`https://livesimulators.com/simulator/${simulator.id}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 hover:underline flex items-center gap-0.5 text-[10px]"
                    title="Open full interactive lab on LiveSimulators.com"
                  >
                    <span>LiveSimulators</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              )}

              {/* Active Guided Lab Mission Overlay Banner */}
              {activeExperiment && (
                <div className="absolute top-2 left-2 z-30 max-w-sm sm:max-w-md px-3 py-2 rounded-xl bg-slate-950/90 border border-amber-500/50 shadow-2xl backdrop-blur-md flex items-center justify-between gap-2.5 text-xs font-sans">
                  <div className="flex items-center gap-2 min-w-0">
                    <FlaskConical className="w-4 h-4 text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-amber-300 text-[11px] truncate">{activeExperiment.title}</div>
                      <div className="text-[10px] text-slate-300 truncate" title={activeExperiment.goal}>{activeExperiment.goal}</div>
                    </div>
                  </div>
                  {labVerified ? (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-500/25 border border-emerald-400/60 text-emerald-300 font-bold font-mono text-[10px] flex items-center gap-1 shrink-0 animate-bounce shadow-lg">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      <span>Lab Objective Verified!</span>
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono text-[10px] shrink-0">
                      Target Goal...
                    </span>
                  )}
                  <button
                    onClick={() => setActiveExperiment(null)}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors shrink-0"
                    title="Exit active lab challenge"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {activeDragLabel && (
                <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-md bg-cyan-950/90 border border-cyan-400/50 text-cyan-200 font-mono text-[10px] font-bold shadow-lg pointer-events-none">
                  DIRECT DRAG: {activeDragLabel}
                </div>
              )}

              <canvas
                ref={canvasRef}
                className="interactive-canvas w-full h-full block absolute inset-0 cursor-crosshair touch-none"
                onMouseDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX - rect.left;
                  const y = e.clientY - rect.top;
                  if (showDualCursors) {
                    const c1X = rect.width * cursor1Ratio;
                    const c2X = rect.width * cursor2Ratio;
                    if (Math.abs(x - c1X) <= 18) {
                      draggingCursorRef.current = 'c1';
                      return;
                    } else if (Math.abs(x - c2X) <= 18) {
                      draggingCursorRef.current = 'c2';
                      return;
                    }
                  }
                  isDraggingParamRef.current = true;
                  const mapped = mapCanvasDragToParam(simulator.type, x, y, rect.width, rect.height, simulator.parameters, params);
                  if (mapped) {
                    handleParamChange(mapped.paramId, mapped.value);
                    setActiveDragLabel(`${mapped.label} = ${mapped.value}`);
                  }
                }}
                onMouseUp={() => {
                  draggingCursorRef.current = null;
                  isDraggingParamRef.current = false;
                  setActiveDragLabel(null);
                }}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX - rect.left;
                  const y = e.clientY - rect.top;
                  if (showDualCursors && draggingCursorRef.current === 'c1') {
                    const r = Math.max(0.02, Math.min(cursor2Ratio - 0.03, x / rect.width));
                    setCursor1Ratio(r);
                  } else if (showDualCursors && draggingCursorRef.current === 'c2') {
                    const r = Math.max(cursor1Ratio + 0.03, Math.min(0.98, x / rect.width));
                    setCursor2Ratio(r);
                  } else if (isDraggingParamRef.current) {
                    const mapped = mapCanvasDragToParam(simulator.type, x, y, rect.width, rect.height, simulator.parameters, params);
                    if (mapped) {
                      handleParamChange(mapped.paramId, mapped.value);
                      setActiveDragLabel(`${mapped.label} = ${mapped.value}`);
                    }
                    setProbeCoord({ x, y });
                  } else {
                    setProbeCoord({ x, y });
                  }
                }}
                onMouseLeave={() => {
                  draggingCursorRef.current = null;
                  isDraggingParamRef.current = false;
                  setActiveDragLabel(null);
                  setProbeCoord(null);
                }}
                onTouchStart={(e) => {
                  if (e.touches.length > 0) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = e.touches[0].clientX - rect.left;
                    const y = e.touches[0].clientY - rect.top;
                    if (showDualCursors) {
                      const c1X = rect.width * cursor1Ratio;
                      const c2X = rect.width * cursor2Ratio;
                      if (Math.abs(x - c1X) <= 22) {
                        draggingCursorRef.current = 'c1';
                        setProbeCoord({ x, y });
                        return;
                      } else if (Math.abs(x - c2X) <= 22) {
                        draggingCursorRef.current = 'c2';
                        setProbeCoord({ x, y });
                        return;
                      }
                    }
                    isDraggingParamRef.current = true;
                    const mapped = mapCanvasDragToParam(simulator.type, x, y, rect.width, rect.height, simulator.parameters, params);
                    if (mapped) {
                      handleParamChange(mapped.paramId, mapped.value);
                      setActiveDragLabel(`${mapped.label} = ${mapped.value}`);
                    }
                    setProbeCoord({ x, y });
                  }
                }}
                onTouchMove={(e) => {
                  if (e.touches.length > 0) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = e.touches[0].clientX - rect.left;
                    const y = e.touches[0].clientY - rect.top;
                    if (showDualCursors && draggingCursorRef.current === 'c1') {
                      const r = Math.max(0.02, Math.min(cursor2Ratio - 0.03, x / rect.width));
                      setCursor1Ratio(r);
                    } else if (showDualCursors && draggingCursorRef.current === 'c2') {
                      const r = Math.max(cursor1Ratio + 0.03, Math.min(0.98, x / rect.width));
                      setCursor2Ratio(r);
                    } else if (isDraggingParamRef.current) {
                      const mapped = mapCanvasDragToParam(simulator.type, x, y, rect.width, rect.height, simulator.parameters, params);
                      if (mapped) {
                        handleParamChange(mapped.paramId, mapped.value);
                        setActiveDragLabel(`${mapped.label} = ${mapped.value}`);
                      }
                      setProbeCoord({ x, y });
                    } else {
                      setProbeCoord({ x, y });
                    }
                  }
                }}
                onTouchEnd={() => {
                  draggingCursorRef.current = null;
                  isDraggingParamRef.current = false;
                  setActiveDragLabel(null);
                  setProbeCoord(null);
                }}
              />
            </div>

            {/* Canvas Bottom Live HUD Strip (Dynamic State + Real-time Telemetry Ticker) */}
            <div className="h-10 px-3 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0 z-10 text-xs">
              {/* Dynamic Status Interpretation */}
              <div className="flex items-center gap-2 min-w-0">
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase shrink-0 border ${getStatusBadgeStyle(liveResult.statusType)}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                  <span>{liveResult.badgeLabel}</span>
                </span>
                <span className="text-xs font-semibold text-slate-200 truncate hidden sm:inline" title={liveResult.headline}>
                  {liveResult.headline}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveIntelTab('insight');
                    if (mobileTab === 'workbench') setMobileTab('analysis');
                  }}
                  className="text-[10px] font-mono font-bold text-cyan-400 hover:text-cyan-300 underline underline-offset-2 shrink-0 flex items-center gap-0.5"
                  title="View in-depth physics explanation in inspector"
                >
                  <span>Why?</span>
                  <ArrowRight className="w-2.5 h-2.5" />
                </button>

                {/* Related Physics Cross-Discipline Link in Canvas HUD */}
                {crossEquivalents.length > 0 && (
                  <a
                    href={`/simulator/${crossEquivalents[0].targetSimulatorId}/`}
                    onClick={(e) => {
                      const target = ALL_AVAILABLE_SIMULATORS.find((s) => s.id === crossEquivalents[0].targetSimulatorId);
                      if (!e.ctrlKey && !e.metaKey && !e.shiftKey && onSelectSimulator && target) {
                        e.preventDefault();
                        onSelectSimulator(target);
                      }
                    }}
                    className="hidden xl:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-950/40 hover:bg-cyan-900/60 border border-cyan-800/50 text-[10px] font-mono text-cyan-300 hover:text-white transition-colors shrink-0 truncate max-w-[240px]"
                    title={crossEquivalents[0].tooltipText}
                  >
                    <Network className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{crossEquivalents[0].anchorText}</span>
                    <ArrowRight className="w-2 h-2 text-cyan-400 shrink-0" />
                  </a>
                )}
              </div>

              {/* Real-time Telemetry Readouts (Live Ticker) */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 overflow-x-auto custom-scrollbar">
                {effectiveMetrics.slice(0, 4).map((m, idx) => (
                  <div key={idx} className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono shrink-0 shadow-inner">
                    <span className="text-slate-400 text-[10px]">{m.label.split(' ')[0]}:</span>
                    <span className={`font-bold ${
                      m.status === 'alert' ? 'text-rose-400' : m.status === 'warning' ? 'text-amber-400' : 'text-cyan-300'
                    }`}>
                      {m.value}
                    </span>
                    <span className="text-slate-500 text-[10px]">{m.unit}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* LIVE STEP-BY-STEP WORKED CALCULATION DRAWER */}
            <WorkedCalculationDrawer simulator={simulator} calculation={workedCalc} />
          </div>

          {/* RIGHT DESK: INSPECTOR & INTELLIGENCE CONSOLE (Desktop: 5 cols - Hidden in embed mode) */}
          {!isEmbedMode && (
            <div
              className={`lg:col-span-5 xl:col-span-5 2xl:col-span-5 h-full flex flex-col min-h-0 gap-2 overflow-hidden ${
                mobileTab === 'workbench' ? 'hidden lg:flex' : 'flex'
              }`}
            >
            {/* Top Deck: Parameter Controls (First Priority Sliders Stage) */}
            <div
              className={`flex-1 min-h-0 flex flex-col bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 shadow-lg overflow-hidden ${
                mobileTab === 'analysis' ? 'hidden' : 'flex'
              }`}
            >
              {/* Parameters Header */}
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-800 shrink-0">
                <h2 className="text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wider font-mono">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Parameters</span>
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleResetDefaults}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                    title="Reset parameters to default"
                  >
                    <RotateCcw className="w-3 h-3 text-amber-400" />
                  </button>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-cyan-300">
                    Live Sliders
                  </span>
                </div>
              </div>

              {/* Presets & Fault Injection Bar */}
              <div className="pt-1.5 pb-1 shrink-0 overflow-x-auto custom-scrollbar flex items-center gap-1.5">
                {/* Amber/Red Industrial Fault Preset Chip */}
                <button
                  data-nosnippet="true"
                  aria-hidden="true"
                  onClick={handleInjectFault}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-all whitespace-nowrap shrink-0 shadow-sm border ${
                    isFaultActive
                      ? 'bg-rose-500/25 border-rose-500 text-rose-300 shadow-rose-950/50'
                      : 'bg-rose-950/40 hover:bg-rose-900/60 border-rose-500/40 text-rose-300 hover:text-rose-200'
                  }`}
                  title={`Inject industrial fault: ${faultPreset.title} (${faultPreset.standardReference})`}
                >
                  <AlertTriangle className={`w-3 h-3 text-rose-400 ${isFaultActive ? 'animate-bounce' : 'animate-pulse'}`} />
                  <span>Inject Fault</span>
                </button>

                {simulator.presetNames && simulator.presetNames.map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleApplyPreset(preset.values)}
                    className="px-2 py-0.5 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-[10px] font-semibold text-slate-300 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
                    title={preset.label}
                  >
                    {preset.label.split('(')[0].trim()}
                  </button>
                ))}
              </div>

              {/* Scrollable Parameter List */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-1 pt-1 space-y-1.5 custom-scrollbar">
                {simulator.parameters.map((p) => {
                  const val = params[p.id] ?? p.default;
                  return (
                    <div
                      key={p.id}
                      className="p-1.5 rounded-lg bg-slate-950/80 border border-slate-800/90 space-y-1 shadow-inner"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200 truncate pr-1">
                          {p.name} <span className="font-mono text-cyan-400 text-[10px]">({p.symbol})</span>
                        </span>
                        <span className="font-mono text-cyan-300 font-bold bg-slate-900 px-1.5 py-0.2 rounded text-[11px] shrink-0 border border-slate-800">
                          {val} {p.unit}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          data-nosnippet="true"
                          aria-hidden="true"
                          onClick={() =>
                            handleParamChange(
                              p.id,
                              Math.max(p.min, parseFloat((val - p.step).toFixed(3)))
                            )
                          }
                          className="w-5 h-5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold flex items-center justify-center text-xs shrink-0 transition-colors"
                          title="Nudge decrement"
                        >
                          –
                        </button>

                        <input
                          type="range"
                          id={`param-slider-${p.id}`}
                          min={p.min}
                          max={p.max}
                          step={p.step}
                          value={val}
                          onChange={(e) => handleParamChange(p.id, parseFloat(e.target.value))}
                          className="flex-1 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                          aria-label={`${p.name} (${p.symbol}) in ${p.unit}`}
                          aria-valuenow={val}
                          aria-valuemin={p.min}
                          aria-valuemax={p.max}
                          aria-valuetext={`${val} ${p.unit}`}
                        />

                        <button
                          data-nosnippet="true"
                          aria-hidden="true"
                          onClick={() =>
                            handleParamChange(
                              p.id,
                              Math.min(p.max, parseFloat((val + p.step).toFixed(3)))
                            )
                          }
                          className="w-5 h-5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold flex items-center justify-center text-xs shrink-0 transition-colors"
                          title="Nudge increment"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                        <span>{p.min}</span>
                        <span className="truncate max-w-[120px] text-slate-400" title={p.description}>
                          {p.description}
                        </span>
                        <span>{p.max}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Deck: Quick Reference Intelligence & Theory Console */}
            <div
              className={`h-[155px] sm:h-[170px] shrink-0 flex flex-col bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-lg ${
                mobileTab === 'parameters' ? 'hidden' : 'flex'
              }`}
            >
              {/* Tab Bar */}
              <div
                role="tablist"
                aria-label="Simulator intelligence panels"
                className="shrink-0 px-1.5 pt-1.5 pb-1 border-b border-slate-800 bg-slate-950 flex items-center gap-1 overflow-x-auto no-scrollbar"
              >
                <button
                  type="button"
                  role="tab"
                  id="tab-insight"
                  aria-controls="tabpanel-insight"
                  aria-selected={activeIntelTab === 'insight'}
                  onClick={() => setActiveIntelTab('insight')}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold flex items-center gap-1 transition-all shrink-0 ${
                    activeIntelTab === 'insight'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>Insight</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  id="tab-theory"
                  aria-controls="tabpanel-theory"
                  aria-selected={activeIntelTab === 'theory'}
                  onClick={() => setActiveIntelTab('theory')}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold flex items-center gap-1 transition-all shrink-0 ${
                    activeIntelTab === 'theory'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <BookOpen className="w-3 h-3 text-cyan-400" />
                  <span>Theory</span>
                </button>

                {crossEquivalents.length > 0 && (
                  <button
                    type="button"
                    role="tab"
                    id="tab-equivalents"
                    aria-controls="tabpanel-equivalents"
                    aria-selected={activeIntelTab === 'equivalents'}
                    onClick={() => setActiveIntelTab('equivalents')}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold flex items-center gap-1 transition-all shrink-0 ${
                      activeIntelTab === 'equivalents'
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/50 shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <Network className="w-3 h-3 text-sky-400" />
                    <span>Equivalents</span>
                  </button>
                )}

                <button
                  type="button"
                  role="tab"
                  id="tab-telemetry"
                  aria-controls="tabpanel-telemetry"
                  aria-selected={activeIntelTab === 'telemetry'}
                  onClick={() => setActiveIntelTab('telemetry')}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold flex items-center gap-1 transition-all shrink-0 ${
                    activeIntelTab === 'telemetry'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Activity className="w-3 h-3 text-emerald-400" />
                  <span>Telemetry</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  id="tab-standards"
                  aria-controls="tabpanel-standards"
                  aria-selected={activeIntelTab === 'standards'}
                  onClick={() => setActiveIntelTab('standards')}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold flex items-center gap-1 transition-all shrink-0 ${
                    activeIntelTab === 'standards'
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/50 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Award className="w-3 h-3 text-blue-400" />
                  <span>Standards</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  id="tab-curriculum"
                  aria-controls="tabpanel-curriculum"
                  aria-selected={activeIntelTab === 'curriculum'}
                  onClick={() => setActiveIntelTab('curriculum')}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold flex items-center gap-1 transition-all shrink-0 ${
                    activeIntelTab === 'curriculum'
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/50 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <GraduationCap className="w-3 h-3 text-purple-400" />
                  <span>Curriculum</span>
                </button>
              </div>

              {/* Tab Content (All 5 panels pre-rendered in static HTML DOM on load; visibility toggled via CSS block/hidden & aria-hidden) */}
              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3 custom-scrollbar text-xs">
                {/* Tab 1: Insight */}
                <div
                  id="tabpanel-insight"
                  role="tabpanel"
                  aria-labelledby="tab-insight"
                  aria-hidden={activeIntelTab !== 'insight'}
                  className={`space-y-2.5 ${activeIntelTab === 'insight' ? 'block animate-in fade-in duration-150' : 'hidden'}`}
                >
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-bold uppercase border ${getStatusBadgeStyle(liveResult.statusType)}`}>
                        {liveResult.badgeLabel}
                      </span>
                      <span className="text-[10px] font-mono text-cyan-400 font-bold">
                        {liveResult.primaryMetric}
                      </span>
                    </div>
                    <h3 className="text-xs font-bold text-white pt-1">
                      {liveResult.headline}
                    </h3>
                    <RichMathText as="p" className="text-[11px] text-slate-300 leading-relaxed font-sans m-0">
                      {liveResult.summary}
                    </RichMathText>
                  </div>

                  {whyDetail.simpleExplanation && whyDetail.simpleExplanation.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/90 space-y-1.5">
                      <div className="text-[10px] font-mono uppercase text-amber-400 font-bold flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        <span>Physical Mechanism</span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-slate-300 leading-relaxed list-disc pl-4 font-sans m-0">
                        {whyDetail.simpleExplanation.map((exp, i) => (
                          <li key={i}>
                            <RichMathText as="span">{exp}</RichMathText>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {whyDetail.realWorldImpact && (
                    <div className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-800/40 space-y-1">
                      <div className="text-[10px] font-mono uppercase text-amber-400 font-bold flex items-center gap-1">
                        <TrendingUp className="w-3 h-3 text-amber-400" />
                        <span>Industrial Reality</span>
                      </div>
                      <RichMathText as="p" className="text-[11px] text-slate-300 leading-relaxed font-sans m-0">
                        {whyDetail.realWorldImpact}
                      </RichMathText>
                    </div>
                  )}

                  {whyDetail.interactiveChallenges && whyDetail.interactiveChallenges.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-[10px] font-mono uppercase text-cyan-400 font-bold">
                        Try In Simulator:
                      </div>
                      {whyDetail.interactiveChallenges.map((ch, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleApplyPreset(ch.targetParams)}
                          className="w-full text-left p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 transition-colors flex items-center justify-between group"
                        >
                          <div>
                            <div className="text-xs font-semibold text-slate-200 group-hover:text-cyan-300">{ch.label}</div>
                            <div className="text-[10px] text-slate-400">{ch.actionText}</div>
                          </div>
                          <ArrowRight className="w-3 h-3 text-slate-500 group-hover:text-cyan-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Cross-Discipline Related Concepts Link in Default Insight View */}
                  <RelatedPhysicsConcepts compact currentSimulatorId={simulator.id} onSelectSimulator={onSelectSimulator} />

                  {/* Jump link to full section below */}
                  <div className="pt-1.5 border-t border-slate-800/80">
                    <a
                      href="#section-insight"
                      className="inline-flex items-center gap-1.5 text-[11px] text-amber-400 hover:text-amber-300 font-medium transition-colors"
                    >
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span>Read Full Insight &amp; Physical Analysis below &darr;</span>
                    </a>
                  </div>
                </div>

                {/* Tab 2: Theory & Math */}
                <div
                  id="tabpanel-theory"
                  role="tabpanel"
                  aria-labelledby="tab-theory"
                  aria-hidden={activeIntelTab !== 'theory'}
                  className={`space-y-2.5 ${activeIntelTab === 'theory' ? 'block animate-in fade-in duration-150' : 'hidden'}`}
                >
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                      Governing Formulation ({simulator.physicalLaw}):
                    </div>
                    <div className="my-1 text-cyan-300 py-1 overflow-x-auto text-xs">
                      <MathView math={simulator.governingEquation} block />
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {simulator.equationDescription}
                    </p>
                  </div>

                  {simulator.analyticalProof && (
                    <div className="p-2.5 rounded-lg bg-slate-950/70 border border-cyan-900/40 space-y-1">
                      <div className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1">
                        <BookOpen className="w-3 h-3" />
                        <span>First-Principles Analytical Derivation:</span>
                      </div>
                      <RichMathText as="p" className="text-slate-300 text-[11px] leading-relaxed font-sans">
                        {simulator.analyticalProof}
                      </RichMathText>
                    </div>
                  )}

                  {/* Compact Technical Formulation Guide */}
                  <EngineeringTheoryFormulas compact simulator={simulator} />

                  {/* Cross-Discipline Mathematical Equivalents in Theory Tab */}
                  <RelatedPhysicsConcepts compact currentSimulatorId={simulator.id} onSelectSimulator={onSelectSimulator} />

                  {/* Jump link to full section below */}
                  <div className="pt-1.5 border-t border-slate-800/80">
                    <a
                      href="#section-theory"
                      className="inline-flex items-center gap-1.5 text-[11px] text-cyan-400 hover:text-cyan-300 font-medium transition-colors"
                    >
                      <BookOpen className="w-3 h-3 text-cyan-400" />
                      <span>Read Full Theory, Proof &amp; Formulations below &darr;</span>
                    </a>
                  </div>
                </div>

                {/* Tab: Equivalents */}
                {crossEquivalents.length > 0 && (
                  <div
                    id="tabpanel-equivalents"
                    role="tabpanel"
                    aria-labelledby="tab-equivalents"
                    aria-hidden={activeIntelTab !== 'equivalents'}
                    className={`space-y-2.5 ${activeIntelTab === 'equivalents' ? 'block animate-in fade-in duration-150' : 'hidden'}`}
                  >
                    <RelatedPhysicsConcepts compact currentSimulatorId={simulator.id} onSelectSimulator={onSelectSimulator} />
                  </div>
                )}

                {/* Tab 3: Telemetry */}
                <div
                  id="tabpanel-telemetry"
                  role="tabpanel"
                  aria-labelledby="tab-telemetry"
                  aria-hidden={activeIntelTab !== 'telemetry'}
                  className={`space-y-2 ${activeIntelTab === 'telemetry' ? 'block animate-in fade-in duration-150' : 'hidden'}`}
                >
                  <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <Activity className="w-3 h-3 text-emerald-400" />
                    <span>Real-Time Sensor &amp; Solver Telemetry</span>
                  </div>
                  <div className="space-y-1.5">
                    {effectiveMetrics.map((m, i) => (
                      <div
                        key={i}
                        className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between shadow-inner"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="text-xs font-semibold text-slate-200 truncate">{m.label}</div>
                          <div className="text-[10px] text-slate-400 truncate" title={m.description}>{m.description}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className={`text-sm font-mono font-bold ${
                            m.status === 'alert' ? 'text-rose-400' : m.status === 'warning' ? 'text-amber-400' : 'text-cyan-300'
                          }`}>
                            {m.value}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 font-bold ml-1">{m.unit}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Jump link to full section below */}
                  <div className="pt-1.5 border-t border-slate-800/80">
                    <a
                      href="#section-telemetry"
                      className="inline-flex items-center gap-1.5 text-[11px] text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
                    >
                      <Activity className="w-3 h-3 text-emerald-400" />
                      <span>Read Full Telemetry Register &amp; Probe Specs below &darr;</span>
                    </a>
                  </div>
                </div>

                {/* Tab 4: Standards */}
                <div
                  id="tabpanel-standards"
                  role="tabpanel"
                  aria-labelledby="tab-standards"
                  aria-hidden={activeIntelTab !== 'standards'}
                  className={`space-y-2.5 ${activeIntelTab === 'standards' ? 'block animate-in fade-in duration-150' : 'hidden'}`}
                >
                  <div className="p-2.5 rounded-lg bg-blue-950/20 border border-blue-800/40 space-y-1">
                    <div className="flex items-center gap-1.5 text-blue-400 font-bold font-mono text-[10px] uppercase">
                      <Award className="w-3.5 h-3.5" />
                      <span>Published Engineering Standard</span>
                    </div>
                    <div className="text-xs font-bold text-white">
                      {simulator.standardReference || simulator.badge}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Published By: {simulator.standardBody || 'ISO / IEC / IEEE / AISC Standards'}
                    </div>
                  </div>

                  {simulator.validationTest && (
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-emerald-900/40 space-y-1">
                      <div className="text-[10px] font-mono font-bold text-emerald-400 uppercase flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Numerical Benchmark (Error &lt; 0.2%)</span>
                      </div>
                      <RichMathText as="p" className="text-slate-300 text-[11px] font-mono leading-relaxed">
                        {simulator.validationTest}
                      </RichMathText>
                    </div>
                  )}

                  {simulator.colorStandardRule && (
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                      <div className="text-[10px] font-mono text-slate-400 uppercase">
                        Waveform &amp; Color Topology Rule:
                      </div>
                      <RichMathText as="p" className="text-slate-300 text-[11px] font-mono">
                        {simulator.colorStandardRule}
                      </RichMathText>
                    </div>
                  )}

                  {/* Jump link to full section below */}
                  <div className="pt-1.5 border-t border-slate-800/80">
                    <a
                      href="#section-standards"
                      className="inline-flex items-center gap-1.5 text-[11px] text-blue-400 hover:text-blue-300 font-medium transition-colors"
                    >
                      <Award className="w-3 h-3 text-blue-400" />
                      <span>Read Full Applicable Standards &amp; Failure RCA below &darr;</span>
                    </a>
                  </div>
                </div>

                {/* Tab 5: Curriculum */}
                <div
                  id="tabpanel-curriculum"
                  role="tabpanel"
                  aria-labelledby="tab-curriculum"
                  aria-hidden={activeIntelTab !== 'curriculum'}
                  className={`space-y-2.5 ${activeIntelTab === 'curriculum' ? 'block animate-in fade-in duration-150' : 'hidden'}`}
                >
                  <div className="p-2.5 rounded-lg bg-purple-950/20 border border-purple-800/40 space-y-1">
                    <div className="text-[10px] font-mono font-bold text-purple-400 uppercase flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>University Course Alignment</span>
                    </div>
                    <p className="text-xs font-mono text-slate-200">
                      {simulator.courseMapping || 'ENG-101 / Engineering Core Curriculum'}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                    <div className="text-[10px] font-mono font-bold text-cyan-400 uppercase flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Standard Textbook References</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {simulator.textbookReferences || 'First-Principles Engineering Curriculum Standard References'}
                    </p>
                  </div>

                  {/* FAQs */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                      Frequently Asked Questions:
                    </div>
                    {(simulator.faqs && simulator.faqs.length > 0 ? simulator.faqs : [
                      {
                        question: `What is the physical principle underlying ${simulator.title}?`,
                        answer: `The simulation numerically models ${simulator.physicalLaw} governed by ${simulator.governingEquation}. Dynamic 60 FPS integration visualizes real-time transient and steady-state responses as parameters vary.`
                      }
                    ]).map((faq, idx) => (
                      <details key={idx} className="p-2 rounded-lg bg-slate-950 border border-slate-800 group">
                        <summary className="font-semibold text-slate-200 text-xs cursor-pointer select-none flex items-center justify-between">
                          <span>{faq.question}</span>
                          <ChevronDown className="w-3 h-3 text-slate-500 group-open:rotate-180 transition-transform shrink-0" />
                        </summary>
                        <p className="text-slate-400 text-[11px] mt-1.5 pl-1 leading-relaxed border-t border-slate-800 pt-1.5">
                          {faq.answer}
                        </p>
                      </details>
                    ))}
                  </div>

                  {/* Jump link to full section below */}
                  <div className="pt-1.5 border-t border-slate-800/80">
                    <a
                      href="#section-curriculum"
                      className="inline-flex items-center gap-1.5 text-[11px] text-purple-400 hover:text-purple-300 font-medium transition-colors"
                    >
                      <GraduationCap className="w-3 h-3 text-purple-400" />
                      <span>Read Full Curriculum Mapping &amp; Scenarios below &darr;</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
          )}

        </div>
      </main>

      {/* Flagship Simulator LMS Embed Panel (placed below workbench to keep simulator above the fold) */}
      {TOP_FLAGSHIP_EMBED_SLUGS.includes(simulator.id as any) && !isEmbedMode && (
        <div data-nosnippet="" className="px-2 sm:px-4 py-2 shrink-0 bg-slate-950/80 border-t border-slate-800/70">
          <details className="p-2 sm:px-3 sm:py-2 bg-slate-900/90 border border-purple-500/30 rounded-xl text-xs shadow-sm">
            <summary className="font-mono font-bold text-purple-300 cursor-pointer hover:text-purple-200 select-none flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Code className="w-3.5 h-3.5 text-purple-400" />
                <span>Embed this lab</span>
              </span>
              <span className="text-[10px] font-normal text-slate-500 hidden sm:inline">Click to reveal LMS iframe snippet</span>
            </summary>
            <div className="mt-2 space-y-1.5 pt-1.5 border-t border-slate-800/80">
              <textarea
                readOnly
                rows={9}
                onClick={(e) => {
                  const target = e.target as HTMLTextAreaElement;
                  target.select();
                  const snippet = getEmbedSnippet(simulator.id, simulator.title, 'responsive');
                  navigator.clipboard.writeText(snippet);
                  if (typeof (window as any).gtag === 'function') {
                    (window as any).gtag('event', 'embed_copy', { simulator: simulator.title });
                  }
                  trackEmbedCopy(simulator.title);
                }}
                className="w-full bg-slate-950 text-purple-300 border border-slate-800 rounded-lg p-2 font-mono text-[11px] focus:outline-none focus:border-purple-500 cursor-pointer select-all resize-y leading-relaxed"
                defaultValue={getEmbedSnippet(simulator.id, simulator.title, 'responsive')}
              />
              <p className="text-[11px] text-slate-400 m-0">
                Click snippet to copy. Includes responsive 16:9 container and automatic canonical attribution.
              </p>
            </div>
          </details>
        </div>
      )}

      {/* 4. Secondary Engineering Documentation & Standards (Second Priority - Rendered Below Workbench) */}
      {!isEmbedMode && (
        <>
          <div className="w-full bg-slate-950/90 border-t border-b border-slate-800/80 px-4 py-2.5 flex items-center justify-between text-xs font-mono text-slate-400 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="font-bold text-slate-200 uppercase tracking-wider text-[11px] truncate">
                First-Principles Theory, Standards &amp; Curriculum Mapping
              </span>
              <span className="text-slate-500 hidden md:inline text-[10px] truncate">
                &mdash; Second Priority Academic Reference Documentation (Scroll down to view)
              </span>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowDocumentation(!showDocumentation)}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-[11px] text-slate-300 hover:text-white transition-colors flex items-center gap-1 font-mono"
              >
                <span>{showDocumentation ? 'Collapse Theory' : 'Expand Theory'}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDocumentation ? 'rotate-180' : ''}`} />
              </button>
              <a
                href="#simulator-engineering-content"
                className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-[11px] text-cyan-300 hover:text-white transition-colors flex items-center gap-1 font-mono font-bold"
              >
                <span>Read Full Theory &darr;</span>
              </a>
            </div>
          </div>

          {showDocumentation && (
            <SimulatorEngineeringSections
              simulator={simulator}
              params={params}
              metrics={effectiveMetrics}
              onApplyParameters={handleApplyPreset}
              onSelectSimulator={onSelectSimulator}
            />
          )}
        </>
      )}

      {/* Fullscreen Guided Lab Manual Modal */}
      {showExperimentsModal && (
        <div 
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 overflow-y-auto"
          onClick={() => setShowExperimentsModal(false)}
        >
          <div 
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Laboratory Curriculum & Guided Investigations</span>
                    <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-bold">
                      {simulator.title}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Standard-Referenced Physical Investigations (Educational Use Only)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowExperimentsModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar">
              {/* Dynamic Live Physics State */}
              <div className="p-4 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold uppercase text-cyan-400 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>Current Machine State Evaluation</span>
                  </span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {getDynamicPhysicsExplanation(simulator.type, params)}
                </p>
              </div>

              {/* Experiments List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">
                    Available Lab Experiments ({experiments.length})
                  </h4>
                  {completedLabIds.length > 0 && (
                    <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{completedLabIds.length} of {experiments.length} Missions Completed</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {experiments.map((exp, idx) => (
                    <div
                      key={exp.id}
                      className={`p-4 rounded-xl bg-slate-950 border transition-all flex flex-col justify-between space-y-3 ${
                        isLabCompleted(exp.id)
                          ? 'border-emerald-500/40 hover:border-emerald-400/60'
                          : 'border-slate-800 hover:border-amber-500/50'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-bold text-white flex items-center gap-2">
                            <span className={`w-5 h-5 rounded-full font-mono text-xs flex items-center justify-center font-bold ${
                              isLabCompleted(exp.id)
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}>
                              {idx + 1}
                            </span>
                            <span>{exp.title}</span>
                          </span>
                          {isLabCompleted(exp.id) ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center gap-1 shrink-0">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              <span>Verified ✓</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-amber-500/20 text-amber-300 shrink-0">
                              Lab {idx + 1}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-amber-300/90 font-medium leading-relaxed">
                          <strong>Goal:</strong> {exp.goal}
                        </p>

                        <p className="text-xs text-slate-300 leading-relaxed">
                          {exp.description}
                        </p>

                        <div className="p-2 rounded-lg bg-slate-900 border border-slate-800/80 text-[11px] font-mono text-emerald-400">
                          🎯 <strong>Expected Phenomenon:</strong> {exp.expectedObservation}
                        </div>

                        <div className="p-2 rounded-lg bg-slate-900 border border-slate-800/80 text-[11px] font-mono text-cyan-300">
                          📐 <strong>Governing Law:</strong> {exp.governingLaw}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                        <span className="text-[11px] font-mono text-slate-400">
                          Interactive Mission
                        </span>
                        <button
                          onClick={() => {
                            handleApplyPreset(exp.parameters);
                            setActiveExperiment(exp);
                            setSelectedExperiment(exp);
                            setLabVerified(false);
                            setShowExperimentsModal(false);
                          }}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors flex items-center gap-1 shadow-lg ${
                            isLabCompleted(exp.id)
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          }`}
                        >
                          <span>{isLabCompleted(exp.id) ? 'Replay Mission' : 'Load & Run Experiment'}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between shrink-0">
              <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>All experiments validated against analytical textbook derivations</span>
              </span>
              <button
                onClick={() => setShowExperimentsModal(false)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LMS & Web Embed Code Modal */}
      {showEmbedModal && (
        <div 
          data-nosnippet=""
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setShowEmbedModal(false)}
        >
          <div 
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/40">
                  <Code className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Embed in LMS or Course Website</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Live 60 FPS interactive physics widget for Canvas, Moodle, Blackboard, Notion, or HTML
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowEmbedModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 space-y-4">
              {/* Dimensions Customizer */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <div className="font-mono text-slate-300">
                  Target Simulator: <span className="text-cyan-400 font-bold">{simulator.title}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-400">Layout Format:</span>
                  <select
                    value={embedFormat}
                    onChange={(e) => setEmbedFormat(e.target.value as 'responsive' | 'fixed')}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 font-mono text-xs focus:border-purple-500 focus:outline-none"
                  >
                    <option value="responsive">Responsive 16:9 (Recommended)</option>
                    <option value="fixed">Fixed Height ({embedHeight}px)</option>
                  </select>
                  {embedFormat === 'fixed' && (
                    <select
                      value={embedHeight}
                      onChange={(e) => setEmbedHeight(e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 font-mono text-xs focus:border-purple-500 focus:outline-none"
                    >
                      <option value="550">550 px (Compact)</option>
                      <option value="650">650 px (Standard)</option>
                      <option value="750">750 px (Expanded)</option>
                    </select>
                  )}
                </div>
              </div>

              {/* Code Snippet Box */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold uppercase text-slate-400">
                    HTML Embed Code with Canonical Attribution:
                  </span>
                  <button
                    onClick={() => {
                      const snippet = getEmbedSnippet(simulator.id, simulator.title, embedFormat, embedHeight);
                      navigator.clipboard.writeText(snippet);
                      setEmbedCopied(true);
                      if (typeof (window as any).gtag === 'function') {
                        (window as any).gtag('event', 'embed_copy', { 'simulator': simulator.title });
                      }
                      trackEmbedCopy(simulator.title);
                      setTimeout(() => setEmbedCopied(false), 2500);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all flex items-center gap-1.5 ${
                      embedCopied
                        ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30'
                        : 'bg-purple-600 hover:bg-purple-500 text-white'
                    }`}
                  >
                    {embedCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{embedCopied ? 'Copied to Clipboard!' : 'Copy Embed Code'}</span>
                  </button>
                </div>

                <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-purple-300 break-all select-all leading-relaxed whitespace-pre-wrap">
                  {getEmbedSnippet(simulator.id, simulator.title, embedFormat, embedHeight)}
                </pre>
                <p className="text-[11px] text-slate-400">
                  Includes semantic attribution back to <code className="text-cyan-400 font-mono">https://livesimulators.com/simulator/{simulator.id}/</code> for academic citation &amp; SEO integrity.
                </p>
              </div>

              {/* LMS Quick Instructions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                    <span>Canvas LMS</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Edit page &gt; Click <strong>Insert &gt; Embed</strong> or switch to HTML view (`&lt;/&gt;`) and paste.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                    <span>Moodle LMS</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Add an Activity &gt; <strong>Page or Label</strong> &gt; Toggle HTML toolbar &gt; Paste iframe code.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                    <span>Blackboard / Web</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Add Content &gt; <strong>Web Link / Embed HTML</strong> &gt; Paste and check 'Open in frame'.
                  </p>
                </div>
              </div>

              {/* Live Preview Button */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <a
                  href={`/embed/${simulator.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                >
                  <span>Preview standalone embed window</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  onClick={() => setShowEmbedModal(false)}
                  className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Cheat-Sheet Modal */}
      {showShortcutsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
          onClick={() => setShowShortcutsModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-modal-title"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/60">
              <h2 id="shortcuts-modal-title" className="text-sm font-bold text-white m-0">
                Workbench Keyboard Shortcuts
              </h2>
              <button
                onClick={() => setShowShortcutsModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                aria-label="Close keyboard shortcuts"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              {[
                { key: 'Space', desc: 'Play / Pause simulation' },
                { key: 'R', desc: 'Reset parameters to defaults' },
                { key: 'F', desc: 'Toggle fullscreen workbench' },
                { key: '?', desc: 'Show or hide this shortcuts guide' },
                { key: 'Esc', desc: 'Close modal / exit fullscreen' },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between py-1.5 border-b border-slate-800/70 last:border-b-0"
                >
                  <span className="text-slate-300">{item.desc}</span>
                  <kbd className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-cyan-300 font-mono text-[11px] font-bold">
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Action Toast Confirmation */}
      {actionToast && (
        <div 
          role="status" 
          aria-live="polite" 
          className="fixed bottom-6 right-6 z-50 bg-slate-900/95 border border-cyan-500/50 shadow-2xl backdrop-blur-md rounded-xl px-4 py-3 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200 pointer-events-none"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <p className="text-xs font-bold text-white m-0">{actionToast.message}</p>
            {actionToast.subtext && <p className="text-[11px] text-slate-400 m-0">{actionToast.subtext}</p>}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------- */}
      {/* 4. PRINTABLE 1-PAGE LABORATORY & RCA WORKSHEET (@media print)      */}
      {/* ------------------------------------------------------------------- */}
      <section className="hidden print:block print-worksheet font-sans text-slate-900 p-6 bg-white min-h-screen">
        {/* Lab Header */}
        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3 mb-4">
          <div>
            <div className="text-[10px] font-mono tracking-widest uppercase text-slate-500 font-bold">
              LiveSimulators.com • Engineering Laboratory & RCA Worksheet
            </div>
            <h1 className="text-xl font-extrabold text-slate-950 m-0 tracking-tight">
              {simulator.title}
            </h1>
            <div className="text-xs text-slate-600 mt-0.5 font-medium flex items-center gap-2">
              <span>{simulator.disciplineName} ({simulator.discipline.toUpperCase()})</span>
              <span>•</span>
              <span>{simulator.difficulty} Engineering Level</span>
              <span>•</span>
              <span className="font-mono">{simulator.standardReference || 'IEC / IEEE / ASME / ISO Standard'}</span>
            </div>
          </div>
          <div className="border border-slate-300 rounded px-3 py-1.5 text-right font-mono text-[10px] bg-slate-50">
            <div>Verification Ref: #{simulator.id.toUpperCase()}</div>
            <div>Date Generated: {new Date().toLocaleDateString()}</div>
            <div className="font-bold text-slate-700">60 FPS RK4 Verified</div>
          </div>
        </div>

        {/* Student / Investigator Fill-in Box */}
        <div className="border border-slate-400 rounded-md p-2.5 mb-4 bg-slate-50/80 text-[11px] grid grid-cols-2 gap-x-6 gap-y-2">
          <div>
            <span className="font-bold text-slate-700">Student / Engineer:</span>{' '}
            <span className="border-b border-dotted border-slate-600 inline-block w-48"></span>
          </div>
          <div>
            <span className="font-bold text-slate-700">Student ID / Badge #:</span>{' '}
            <span className="border-b border-dotted border-slate-600 inline-block w-40"></span>
          </div>
          <div>
            <span className="font-bold text-slate-700">Course / Section:</span>{' '}
            <span className="border-b border-dotted border-slate-600 inline-block w-48"></span>
          </div>
          <div>
            <span className="font-bold text-slate-700">Workstation / Rig:</span>{' '}
            <span className="border-b border-dotted border-slate-600 inline-block w-40"></span>
          </div>
        </div>

        {/* Section 1: Governing Physics & Mathematical Derivation */}
        <div className="mb-4 print-avoid-break">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2 flex items-center justify-between">
            <span>1. Governing Physics &amp; Step-by-Step Numerical Derivation</span>
            <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
              workedCalc.regime === 'fault' 
                ? 'bg-rose-100 text-rose-800 border border-rose-300' 
                : workedCalc.regime === 'marginal'
                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
            }`}>
              Operating Regime: {workedCalc.regimeTitle.toUpperCase()}
            </span>
          </h2>
          <div className="grid grid-cols-3 gap-3 text-[11px] bg-slate-50 p-2.5 rounded border border-slate-200">
            <div>
              <div className="text-[10px] font-mono text-slate-500 font-bold uppercase">Symbolic Law</div>
              <div className="text-slate-900 mt-1 font-semibold">
                <MathView math={workedCalc.symbolicLatex || simulator.governingEquation} block className="!text-slate-900 text-xs" />
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono text-slate-500 font-bold uppercase">Active Numerical Substitution</div>
              <div className="text-slate-900 mt-1 font-semibold">
                <MathView math={workedCalc.substitutionLatex || workedCalc.symbolicLatex} block className="!text-slate-900 text-xs" />
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono text-slate-500 font-bold uppercase">Solved Value &amp; Regime</div>
              <div className="text-slate-900 mt-1 font-bold">
                <MathView math={`\\text{Result: } ${workedCalc.solvedValueFormatted}`} block className="!text-slate-900 text-xs" />
              </div>
              <div className="text-[10px] text-slate-600 mt-0.5">{workedCalc.regimeDescription}</div>
            </div>
          </div>
        </div>

        {/* Section 2: Active Parameters & Real-Time Telemetry Measurements */}
        <div className="grid grid-cols-2 gap-4 mb-4 print-avoid-break">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-1.5">
              Active Slider Parameters
            </h2>
            <table className="w-full text-[10px] border border-slate-300">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="text-left p-1 border-b border-r border-slate-300">Parameter</th>
                  <th className="text-right p-1 border-b border-r border-slate-300">Active Value</th>
                  <th className="text-left p-1 border-b border-slate-300">Units</th>
                </tr>
              </thead>
              <tbody>
                {simulator.parameters.map((p) => (
                  <tr key={p.id} className="border-b border-slate-200">
                    <td className="p-1 border-r border-slate-200 font-medium">{p.name}</td>
                    <td className="p-1 border-r border-slate-200 text-right font-mono font-bold text-slate-950">
                      {params[p.id] ?? p.default}
                    </td>
                    <td className="p-1 text-slate-600 font-mono">{p.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-1.5">
              Real-Time Telemetry Sensors
            </h2>
            <table className="w-full text-[10px] border border-slate-300">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="text-left p-1 border-b border-r border-slate-300">Metric</th>
                  <th className="text-right p-1 border-b border-r border-slate-300">Measured</th>
                  <th className="text-left p-1 border-b border-slate-300">Operational State</th>
                </tr>
              </thead>
              <tbody>
                {effectiveMetrics.map((m, idx) => (
                  <tr key={idx} className="border-b border-slate-200">
                    <td className="p-1 border-r border-slate-200 font-medium">{m.label}</td>
                    <td className="p-1 border-r border-slate-200 text-right font-mono font-bold text-slate-950">
                      {m.value} {m.unit}
                    </td>
                    <td className="p-1 font-mono text-[10px] text-slate-700">{m.description || 'Verified'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 3: Live Waveform Plot Snapshot */}
        <div className="mb-4 print-avoid-break">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2 flex items-center justify-between">
            <span>2. Real-Time Oscilloscope / Vector Waveform Capture</span>
            <span className="text-[10px] font-mono text-slate-500">Timestamp: {new Date().toLocaleTimeString()}</span>
          </h2>
          <div className="border border-slate-300 rounded bg-white p-1 text-center">
            {worksheetSnapshotUrl ? (
              <img
                src={worksheetSnapshotUrl}
                alt={`${simulator.title} Waveform Capture`}
                className="w-full h-44 object-contain mx-auto"
              />
            ) : (
              <div className="h-44 border border-dashed border-slate-300 rounded flex items-center justify-center text-slate-400 font-mono text-xs">
                [ Oscilloscope Waveform Plot Rendered Here ]
              </div>
            )}
          </div>
        </div>

        {/* Section 4: 3 Guided Lab Questions & Engineering RCA Observations */}
        <div className="mb-4 print-avoid-break">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
            3. Guided Laboratory Experimental Missions & Root Cause Analysis (RCA)
          </h2>
          <div className="space-y-3">
            {experiments.map((exp, idx) => (
              <div key={exp.id} className="border border-slate-300 rounded p-2 bg-slate-50/60 text-[10px]">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900 text-[11px]">
                    Mission {idx + 1}: {exp.title}
                  </span>
                  <span className="font-mono text-slate-500 uppercase text-[10px]">
                    Challenge ID: {exp.id}
                  </span>
                </div>
                <p className="text-slate-700 mb-1.5 leading-relaxed m-0">{exp.description}</p>
                <div className="bg-white border border-slate-200 rounded p-1 mb-1 font-mono text-[10px] text-slate-800">
                  <span className="font-bold text-slate-900">Goal:</span> {exp.goal}
                </div>
                <div className="pt-1">
                  <span className="font-bold text-slate-700 text-[10px] uppercase tracking-wide">
                    Engineer / Student Observations & % Error Calculation:
                  </span>
                  <div className="border-b border-slate-300 h-4 mt-0.5"></div>
                  <div className="border-b border-slate-300 h-4 mt-1"></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sign-off Footer */}
        <div className="border-t-2 border-slate-800 pt-2 flex items-center justify-between text-[10px] text-slate-600 print-avoid-break">
          <div>
            <span className="font-bold text-slate-800">Instructor / RCA Lead Sign-off:</span>{' '}
            <span className="border-b border-slate-500 inline-block w-44"></span>
          </div>
          <div>
            <span className="font-bold text-slate-800">Score / Verdict:</span>{' '}
            <span className="border border-slate-400 px-2 py-0.5 rounded font-mono font-bold">[ &nbsp; ] Pass &nbsp; [ &nbsp; ] Revision Required</span>
          </div>
          <div className="font-mono text-[10px] text-slate-500">
            Powered by LiveSimulators.com (Open Physics & Industrial Standard LMS)
          </div>
        </div>
      </section>
    </div>
  );
};
