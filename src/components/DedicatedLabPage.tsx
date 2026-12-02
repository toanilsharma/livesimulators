import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Share2,
  Check,
  ShieldCheck,
  CheckCircle2,
  Layers,
  Award,
  ExternalLink,
  Cpu,
  Zap,
  Activity,
  Code,
  Copy,
  X
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { LABS } from '../config/labs';
import { trackEmbedCopy } from '../utils/analytics';

interface DedicatedLabPageProps {
  labId: string;
  onBack: () => void;
}

export const DedicatedLabPage: React.FC<DedicatedLabPageProps> = ({ labId, onBack }) => {
  const { isLight } = useTheme();
  const lab = LABS.find((l) => l.id === labId) || LABS[0];
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [iframeLoading, setIframeLoading] = useState(true);
  const [showEmbedModal, setShowEmbedModal] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);
  const [embedHeight, setEmbedHeight] = useState('750');

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && !isFullscreen) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {
          setIsFullscreen(true);
        });
      } else {
        setIsFullscreen(true);
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {
        setIsFullscreen(false);
      });
    } else {
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    if (!showEmbedModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowEmbedModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showEmbedModal]);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const stripBtnCls =
    'px-2 py-0.5 rounded-md border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 hover:text-white text-[11px] font-mono transition-colors flex items-center gap-1.5';

  const scrollToOverview = () => {
    const el = document.getElementById('lab-overview');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      className={`w-full ${
        isFullscreen
          ? 'fixed inset-0 z-50 overflow-hidden bg-[#050811] text-slate-100 flex flex-col'
          : isLight
            ? 'min-h-screen bg-slate-50 text-slate-900'
            : 'min-h-screen bg-[#070b14] text-slate-100'
      }`}
    >
      {/* Unified 40px Lab Workbench Bar (replaces main Navbar on /lab/* to maximize viewport) */}
      <div className="sticky top-0 z-40 w-full border-b shrink-0 bg-[#04070e]/95 backdrop-blur-xl border-white/[0.08] text-slate-200">
        <div className="w-full max-w-[1720px] 2xl:max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 h-10 flex items-center justify-between gap-3">
          {/* Left: Compact Brand + Breadcrumbs + Standards Tag */}
          <div className="flex items-center gap-2 text-xs font-medium min-w-0">
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 text-white hover:text-cyan-400 transition-colors shrink-0 font-display font-bold tracking-tight"
              title="Back to LiveSimulators Home"
            >
              <span className="w-6 h-6 rounded-md bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
              </span>
              <span className="hidden sm:inline">
                LIVE<span className="text-cyan-400">SIMULATORS</span>
              </span>
            </button>
            <span className="text-slate-700 shrink-0 hidden sm:inline">|</span>
            <button
              onClick={onBack}
              className="text-slate-400 hover:text-cyan-400 transition-colors flex items-center gap-1 shrink-0"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Labs</span>
            </button>
            <span className="text-slate-600 shrink-0">/</span>
            <span className="font-semibold truncate max-w-[160px] sm:max-w-[280px] text-white">
              {lab.name}
            </span>
            <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono border shrink-0 bg-white/[0.04] border-white/[0.08] text-slate-400">
              <Award className="w-3 h-3 text-cyan-400" />
              <span>{lab.standardBadge}</span>
            </span>
          </div>

          {/* Right: Compact Utility Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {!isFullscreen && (
              <button
                type="button"
                onClick={scrollToOverview}
                title="Jump to included modules and technical specs"
                className={stripBtnCls}
              >
                <Layers className="w-3 h-3 text-cyan-400" />
                <span className="hidden md:inline">Specs &amp; Modules ↓</span>
              </button>
            )}

            <button
              onClick={handleCopyLink}
              title="Copy link to lab"
              className={stripBtnCls}
            >
              {copiedLink ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3 h-3 opacity-70" />
                  <span className="hidden sm:inline">Share</span>
                </>
              )}
            </button>

            <button
              onClick={() => setShowEmbedModal(true)}
              title="Embed this industrial lab into Canvas, Moodle, or Blackboard LMS"
              className={stripBtnCls}
            >
              <Code className="w-3 h-3 text-purple-400" />
              <span className="hidden sm:inline">Embed</span>
            </button>

            {(lab.standaloneUrl || lab.embedUrl) && (
              <a
                href={lab.standaloneUrl || lab.embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open standalone portal in new tab"
                className={stripBtnCls}
              >
                <ExternalLink className="w-3 h-3 opacity-70" />
                <span className="hidden sm:inline">Open Tab</span>
              </a>
            )}

            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Workbench'}
              className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-semibold transition-colors flex items-center gap-1.5 bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-400/35 text-cyan-300"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Exit</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Fullscreen</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Edge-to-Edge Full-Bleed Workbench Frame */}
      <div
        className={`relative w-full bg-[#050811] overflow-hidden ${
          isFullscreen ? 'flex-1' : 'h-[calc(100vh-104px)] min-h-[620px] border-b border-white/[0.08]'
        }`}
      >
        {iframeLoading && (
          <div className="absolute inset-0 z-10 bg-[#050811] flex flex-col items-center justify-center gap-4 text-center p-6">
            <div className="relative w-14 h-14">
              <div className="absolute inset-0 rounded-full border-2 border-slate-800" />
              <div className="absolute inset-0 rounded-full border-2 border-t-cyan-400 border-r-cyan-400 border-b-transparent border-l-transparent animate-spin" />
              <div className="absolute inset-2 rounded-full bg-slate-900 flex items-center justify-center">
                <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
              </div>
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Initializing {lab.name}</h3>
              <p className="text-xs font-mono text-slate-400 mt-1">
                Loading numerical solvers &amp; multi-domain physical models...
              </p>
            </div>
          </div>
        )}

        <iframe
          src={lab.embedUrl}
          title={lab.name}
          onLoad={() => setIframeLoading(false)}
          className="w-full h-full border-0 block"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
        />
      </div>

      {/* Below-the-Fold Lab Directory, Capabilities & Technical Overview */}
      {!isFullscreen && (
        <div id="lab-overview" className="w-full max-w-[1720px] 2xl:max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 py-10 space-y-8">
          {/* 4 Feature Highlights Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <div className={`p-4 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/90 border-slate-800'}`}>
              <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Architecture</div>
              <div className={`text-sm sm:text-base font-bold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{lab.modules} Interactive Modules</span>
              </div>
            </div>

            <div className={`p-4 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/90 border-slate-800'}`}>
              <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Standards Body</div>
              <div className={`text-sm sm:text-base font-bold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">{lab.standardBadge}</span>
              </div>
            </div>

            <div className={`p-4 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/90 border-slate-800'}`}>
              <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Deployment Suite</div>
              <div className={`text-sm sm:text-base font-bold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                <Cpu className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">{lab.deploymentType}</span>
              </div>
            </div>

            <div className={`p-4 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/90 border-slate-800'}`}>
              <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Computational Engine</div>
              <div className={`text-sm sm:text-base font-bold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                <Zap className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Float64 Real-Time Solver</span>
              </div>
            </div>
          </div>

          {/* Included Modules Directory (Moved cleanly below workbench) */}
          {lab.moduleList && lab.moduleList.length > 0 && (
            <div className={`p-6 sm:p-7 rounded-2xl border space-y-4 ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/60 border-slate-800'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className={`text-base sm:text-lg font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Included Workbench Modules ({lab.modules})
                </h2>
                <span className="text-[11px] font-mono text-slate-500">
                  Switch modules directly inside the live workbench toolbar above
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {lab.moduleList.map((mod, idx) => (
                  <div
                    key={mod.id}
                    className={`p-3.5 rounded-xl border space-y-1 ${
                      isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/70 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold shrink-0"
                        style={{ backgroundColor: `${lab.accent}22`, color: lab.accent }}
                      >
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {mod.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">{mod.tag}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* In-Depth Engineering Details Card */}
          <div
            className={`p-6 sm:p-7 rounded-2xl border space-y-6 ${
              isLight ? 'bg-white border-slate-200' : 'bg-gradient-to-b from-slate-900/90 to-slate-950 border-slate-800'
            }`}
          >
            <div>
              <h2 className={`text-lg sm:text-xl font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                About {lab.name}
              </h2>
              <p className={`mt-2 text-sm leading-relaxed font-sans max-w-4xl ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                {lab.tagline} Engineered for university engineering faculties, industrial electrical engineers, and utility operators requiring verified first-principles behavioral simulations under international engineering codes.
              </p>
            </div>

            {/* Primary Industry Sectors */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2.5 font-bold">
                Target Industry Sectors:
              </h3>
              <div className="flex flex-wrap gap-2">
                {lab.sectors.map((sector, sIdx) => (
                  <span
                    key={sIdx}
                    className={`px-3 py-1 rounded-lg text-xs font-medium border ${
                      isLight ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-slate-950 border-slate-800 text-slate-200'
                    }`}
                  >
                    {sector}
                  </span>
                ))}
              </div>
            </div>

            {/* Core Engineering Capabilities */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2.5 font-bold">
                Core Technical Capabilities &amp; Analytical Solvers:
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {lab.capabilities.map((cap, cIdx) => (
                  <div
                    key={cIdx}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs sm:text-sm ${
                      isLight ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-slate-950/70 border-slate-800/80 text-slate-200'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">{cap}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Academic & Industrial Disclaimer Banner */}
            <div
              className={`p-4 rounded-xl border flex items-start gap-3 text-xs font-sans ${
                isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong className={isLight ? 'text-slate-900' : 'text-slate-200'}>Engineering Reference Context:</strong> Mathematical formulations, boundary conditions, and device curves execute client-side using deterministic physics equations referencing published industry standard literature ({lab.standardBadge}) for educational exploration. No endorsement or formal affiliation is implied.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Universal LMS & Course Embed Modal */}
      {showEmbedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setShowEmbedModal(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-5 sm:p-6 space-y-4 font-sans max-h-[90vh] overflow-y-auto custom-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                  <Code className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm sm:text-base">
                    Embed {lab.name} in LMS / Portal
                  </h3>
                  <p className="text-xs text-slate-400">
                    Seamless responsive iFrame for Canvas, Moodle, Blackboard, or Intranet
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowEmbedModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Height Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <span className="text-xs font-mono text-slate-300">Target Display Height:</span>
              <div className="flex items-center gap-1.5">
                {['600', '750', '900', '100%'].map((hVal) => (
                  <button
                    key={hVal}
                    onClick={() => setEmbedHeight(hVal)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                      embedHeight === hVal
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {hVal === '100%' ? '100%' : `${hVal}px`}
                  </button>
                ))}
              </div>
            </div>

            {/* Code Snippet Box */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase text-slate-400">
                  HTML Embed Code:
                </span>
                <button
                  onClick={() => {
                    const snippet = `<iframe src="https://livesimulators.com/lab/${lab.id}" width="100%" height="${embedHeight}" style="border:1px solid #1e293b; border-radius:12px; max-width:100%;" allow="fullscreen" loading="lazy"></iframe>`;
                    navigator.clipboard.writeText(snippet);
                    setEmbedCopied(true);
                    trackEmbedCopy(lab.name);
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

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-purple-300 break-all select-all leading-relaxed">
                {`<iframe src="https://livesimulators.com/lab/${lab.id}" width="100%" height="${embedHeight}" style="border:1px solid #1e293b; border-radius:12px; max-width:100%;" allow="fullscreen" loading="lazy"></iframe>`}
              </div>
            </div>

            {/* LMS Instructions Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                  <span>Canvas LMS</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Edit Page &gt; Click <strong>Insert &gt; Embed</strong> or switch to HTML view (`&lt;/&gt;`) and paste snippet.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                  <span>Moodle LMS</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Add Activity &gt; <strong>Page or Label</strong> &gt; Toggle HTML toolbar button &gt; Paste iframe code.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                  <span>Blackboard / Web</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Build Content &gt; <strong>Item / Embed HTML</strong> &gt; Paste and check &apos;Open in frame&apos;.
                </p>
              </div>
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <a
                href={`/lab/${lab.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
              >
                <span>Direct canonical link</span>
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
      )}
    </div>
  );
};
