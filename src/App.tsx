import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  FlaskConical,
  HelpCircle,
  Layers,
  RefreshCw,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CURRICULUM_MODULES,
  type SimVisualConfig,
} from './data/lessons';
import {
  computePCA2D,
  computePCA3D,
  type DatasetPreset,
  generateDataset2D,
  generateDataset3D,
  type Point2D,
} from './math/pca';
import { Canvas2D } from './components/Canvas2D';
import { Canvas3D } from './components/Canvas3D';
import { MathInspector } from './components/MathInspector';
import { PlaybackBar } from './components/PlaybackBar';
import { PracticeTab } from './components/PracticeTab';

type AppTab = 'guided' | 'sandbox' | 'practice';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('guided');

  // Guided Walkthrough State
  const [moduleIdx, setModuleIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [probeAngleDeg, setProbeAngleDeg] = useState(12);

  // Sandbox State
  const [sandboxPreset, setSandboxPreset] = useState<DatasetPreset>('correlated');
  const [sandboxCount, setSandboxCount] = useState(36);
  const [sandboxAngle, setSandboxAngle] = useState(34);
  const [sandboxNoise, setSandboxNoise] = useState(0.65);
  const [sandboxSeed, setSandboxSeed] = useState(42);
  const [customPoints, setCustomPoints] = useState<Point2D[]>(() =>
    generateDataset2D('correlated', 36, 34, 0.65, 42)
  );
  const [sandboxVisual, setSandboxVisual] = useState<SimVisualConfig>({
    showMean: true,
    centerData: false,
    standardize: false,
    showEllipse: true,
    showEigenvectors: true,
    showAngleProbe: false,
    showProjections: true,
    collapseTo1D: false,
  });

  const currentModule = CURRICULUM_MODULES[moduleIdx];
  const currentStep = currentModule.steps[stepIdx] ?? currentModule.steps[0];

  // Regenerate sandbox dataset when generator controls change
  const regenerateSandbox = useCallback(
    (preset: DatasetPreset, count: number, angle: number, noise: number, seed: number) => {
      if (preset === 'custom') return;
      setCustomPoints(generateDataset2D(preset, count, angle, noise, seed));
    },
    []
  );

  // Guided module points
  const guidedPreset: DatasetPreset = currentStep.visual.highlightPreset ?? currentModule.preset;
  const guidedPoints2D = useMemo(
    () => generateDataset2D(guidedPreset, 36, 34, 0.62, 42),
    [guidedPreset]
  );
  const guidedPoints3D = useMemo(() => generateDataset3D(46, 0.42, 101), []);

  const activePoints2D = activeTab === 'guided' ? guidedPoints2D : customPoints;
  const activeVisual = activeTab === 'guided' ? currentStep.visual : sandboxVisual;

  const pca2d = useMemo(
    () => computePCA2D(activePoints2D, activeVisual.standardize),
    [activePoints2D, activeVisual.standardize]
  );
  const pca3d = useMemo(
    () => computePCA3D(guidedPoints3D, activeVisual.standardize),
    [guidedPoints3D, activeVisual.standardize]
  );

  // Auto-advance playback timer for Guided Mode
  useEffect(() => {
    if (!isPlaying || activeTab !== 'guided') return;
    const intervalMs = Math.round(3200 / speed);
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev < currentModule.steps.length - 1) {
          return prev + 1;
        }
        setIsPlaying(false);
        return prev;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speed, activeTab, currentModule.steps.length]);

  // Keyboard shortcuts (Space, Left/Right arrows)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'guided') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setStepIdx((s) => Math.min(currentModule.steps.length - 1, s + 1));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setStepIdx((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, currentModule.steps.length]);

  const handleSelectModule = (idx: number) => {
    setIsPlaying(false);
    setModuleIdx(idx);
    setStepIdx(0);
    setProbeAngleDeg(12);
  };

  const handleAddPoint = (x: number, y: number) => {
    setSandboxPreset('custom');
    setCustomPoints((prev) => {
      const nextId = prev.length > 0 ? Math.max(...prev.map((p) => p.id)) + 1 : 1;
      return [...prev, { id: nextId, x: Math.max(-5.2, Math.min(5.2, x)), y: Math.max(-3.9, Math.min(3.9, y)) }];
    });
  };

  const handleMovePoint = (id: number, x: number, y: number) => {
    setCustomPoints((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, x: Math.max(-5.2, Math.min(5.2, x)), y: Math.max(-3.9, Math.min(3.9, y)) }
          : p
      )
    );
  };

  const handleRemovePoint = (id: number) => {
    setCustomPoints((prev) => (prev.length > 2 ? prev.filter((p) => p.id !== id) : prev));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0f19] text-slate-100">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0d1321]/95 backdrop-blur-md">
        <div className="max-w-[1480px] mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-emerald-400 flex items-center justify-center text-slate-950 font-bold text-sm shadow-md shadow-sky-500/20">
              λ
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-white">PCA Visual Lab</h1>
                <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                  Interactive Simulator
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Step-by-step Principal Component Analysis · Covariance, Eigenbasis &amp; Subspace Projection
              </p>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <nav className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'guided', label: 'Guided Walkthrough', icon: BookOpen },
              { id: 'sandbox', label: 'Interactive Sandbox', icon: FlaskConical },
              { id: 'practice', label: 'Practice Lab', icon: HelpCircle },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveTab(tab.id as AppTab);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="md:hidden">{tab.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      {activeTab === 'practice' ? (
        <main className="flex-1 overflow-y-auto">
          <PracticeTab />
        </main>
      ) : (
        <main className="flex-1 max-w-[1480px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
          {/* LEFT SIDEBAR: Curriculum Modules OR Sandbox Controls */}
          <aside className="lg:col-span-3 flex flex-col gap-3">
            {activeTab === 'guided' ? (
              <div className="p-3 rounded-xl bg-[#101727] border border-slate-800/90 space-y-2">
                <div className="flex items-center justify-between px-1 pb-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-sky-400" />
                    Curriculum ({CURRICULUM_MODULES.length} Modules)
                  </span>
                </div>
                <div className="space-y-1.5">
                  {CURRICULUM_MODULES.map((mod, idx) => {
                    const active = idx === moduleIdx;
                    return (
                      <button
                        key={mod.id}
                        onClick={() => handleSelectModule(idx)}
                        className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-sky-500/12 border-sky-500/45 shadow-sm'
                            : 'bg-slate-900/50 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                              active ? 'bg-sky-500/25 text-sky-300' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {mod.number}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">{mod.steps.length} steps</span>
                        </div>
                        <div className={`text-xs font-semibold mt-1.5 ${active ? 'text-white' : 'text-slate-200'}`}>
                          {mod.title}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{mod.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Sandbox Controls */
              <div className="p-3.5 rounded-xl bg-[#101727] border border-slate-800/90 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-sky-400" />
                    Dataset &amp; Layer Controls
                  </span>
                  <button
                    onClick={() => {
                      const nextSeed = sandboxSeed + 7;
                      setSandboxSeed(nextSeed);
                      const presetToUse = sandboxPreset === 'custom' ? 'correlated' : sandboxPreset;
                      setSandboxPreset(presetToUse);
                      regenerateSandbox(presetToUse, sandboxCount, sandboxAngle, sandboxNoise, nextSeed);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 transition cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Reseed
                  </button>
                </div>

                {/* Dataset Presets */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-slate-400">Distribution Preset</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'correlated', label: 'Correlated' },
                        { id: 'unscaled', label: 'Unscaled Units' },
                        { id: 'clusters', label: 'Two Clusters' },
                        { id: 'circular', label: 'Isotropic Circle' },
                      ] as { id: DatasetPreset; label: string }[]
                    ).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setSandboxPreset(p.id);
                          regenerateSandbox(p.id, sandboxCount, sandboxAngle, sandboxNoise, sandboxSeed);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                          sandboxPreset === p.id
                            ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sliders */}
                <div className="space-y-3 pt-1 border-t border-slate-800/80">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Sample Points (N)</span>
                      <span className="font-mono text-sky-300">{customPoints.length}</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={80}
                      value={sandboxCount}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setSandboxCount(n);
                        const pr = sandboxPreset === 'custom' ? 'correlated' : sandboxPreset;
                        setSandboxPreset(pr);
                        regenerateSandbox(pr, n, sandboxAngle, sandboxNoise, sandboxSeed);
                      }}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Cloud Orientation (θ)</span>
                      <span className="font-mono text-sky-300">{sandboxAngle}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={180}
                      value={sandboxAngle}
                      onChange={(e) => {
                        const a = Number(e.target.value);
                        setSandboxAngle(a);
                        const pr = sandboxPreset === 'custom' ? 'correlated' : sandboxPreset;
                        setSandboxPreset(pr);
                        regenerateSandbox(pr, sandboxCount, a, sandboxNoise, sandboxSeed);
                      }}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Orthogonal Noise (σ)</span>
                      <span className="font-mono text-sky-300">{sandboxNoise.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1.6}
                      step={0.05}
                      value={sandboxNoise}
                      onChange={(e) => {
                        const ns = Number(e.target.value);
                        setSandboxNoise(ns);
                        const pr = sandboxPreset === 'custom' ? 'correlated' : sandboxPreset;
                        setSandboxPreset(pr);
                        regenerateSandbox(pr, sandboxCount, sandboxAngle, ns, sandboxSeed);
                      }}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Visual Layer Toggles */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                  <div className="text-[11px] font-medium text-slate-400 mb-1">Simulation Layers</div>
                  {[
                    { key: 'standardize', label: 'Z-Score Standardize (x/σ)' },
                    { key: 'centerData', label: 'Mean Center to (0, 0)' },
                    { key: 'showEllipse', label: 'Covariance Ellipse (1σ, 2σ)' },
                    { key: 'showEigenvectors', label: 'Principal Axes (PC1, PC2)' },
                    { key: 'showProjections', label: 'Orthogonal Residuals' },
                    { key: 'collapseTo1D', label: 'Collapse 2D → 1D PC1' },
                    { key: 'showAngleProbe', label: 'Angle Probe Explorer u(θ)' },
                  ].map((item) => {
                    const k = item.key as keyof SimVisualConfig;
                    const checked = Boolean(sandboxVisual[k]);
                    return (
                      <label
                        key={item.key}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-900 border border-slate-800/70 cursor-pointer text-xs"
                      >
                        <span className="text-slate-300">{item.label}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSandboxVisual((prev) => ({
                              ...prev,
                              [k]: e.target.checked,
                            }))
                          }
                          className="accent-sky-400 w-3.5 h-3.5 cursor-pointer"
                        />
                      </label>
                    );
                  })}
                </div>

                <button
                  onClick={() => {
                    setSandboxPreset('custom');
                    setCustomPoints([
                      { id: 1, x: -2.2, y: -1.4 },
                      { id: 2, x: 0.0, y: 0.1 },
                      { id: 3, x: 2.3, y: 1.5 },
                    ]);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Reset to Minimal 3 Points
                </button>
              </div>
            )}
          </aside>

          {/* CENTER STAGE: Interactive Visual Canvas + Explanation + Playback */}
          <section className="lg:col-span-6 flex flex-col rounded-xl bg-[#101727] border border-slate-800/90 overflow-hidden">
            {/* Step / Sandbox Header */}
            <div className="p-4 border-b border-slate-800/90 space-y-2">
              {activeTab === 'guided' ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono text-[11px] font-semibold">
                        Module {currentModule.number} · Step {stepIdx + 1}/{currentModule.steps.length}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium">
                        {currentStep.tag}
                      </span>
                    </div>
                    {currentStep.formula && (
                      <code className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-[11px] text-amber-300 font-mono">
                        {currentStep.formula}
                      </code>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-white">{currentStep.title}</h2>
                  <p className="text-xs text-slate-300 leading-relaxed">{currentStep.summary}</p>
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Compass className="w-4 h-4 text-sky-400" />
                      <h2 className="text-base font-bold text-white">Interactive PCA Sandbox</h2>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Add, drag, or Shift+Click points directly on the simulation plane to watch eigenvalues and PCs update in real time.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 font-mono text-[11px] text-sky-300">
                    PC1 angle: {pca2d.pc1AngleDeg.toFixed(1)}°
                  </span>
                </div>
              )}
            </div>

            {/* Interactive Simulation Viewport */}
            <div className="flex-1 p-3 flex flex-col justify-center min-h-[420px]">
              {activeTab === 'guided' && activeVisual.show3DView ? (
                <Canvas3D
                  points={guidedPoints3D}
                  pca3d={pca3d}
                  showPlaneProjection={activeVisual.showProjections}
                />
              ) : (
                <Canvas2D
                  points={activePoints2D}
                  pca={pca2d}
                  visual={activeVisual}
                  probeAngleDeg={probeAngleDeg}
                  editable={activeTab === 'sandbox'}
                  onAddPoint={handleAddPoint}
                  onMovePoint={handleMovePoint}
                  onRemovePoint={handleRemovePoint}
                />
              )}
            </div>

            {/* Key Takeaway Banner (Guided Mode) + Playback Bar */}
            {activeTab === 'guided' && (
              <>
                <div className="px-4 py-2.5 bg-slate-900/70 border-t border-slate-800/80 flex items-start gap-2 text-xs text-slate-300">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-amber-300">Key Intuition: </span>
                    {currentStep.takeaway}
                  </div>
                </div>

                <PlaybackBar
                  currentStep={stepIdx}
                  totalSteps={currentModule.steps.length}
                  isPlaying={isPlaying}
                  speed={speed}
                  stepTitles={currentModule.steps.map((s) => s.title)}
                  onTogglePlay={() => {
                    if (!isPlaying && stepIdx >= currentModule.steps.length - 1) {
                      setStepIdx(0);
                    }
                    setIsPlaying((p) => !p);
                  }}
                  onPrev={() => {
                    setIsPlaying(false);
                    setStepIdx((s) => Math.max(0, s - 1));
                  }}
                  onNext={() => {
                    setIsPlaying(false);
                    setStepIdx((s) => Math.min(currentModule.steps.length - 1, s + 1));
                  }}
                  onReset={() => {
                    setIsPlaying(false);
                    setStepIdx(0);
                  }}
                  onSelectStep={(idx) => {
                    setIsPlaying(false);
                    setStepIdx(idx);
                  }}
                  onSpeedChange={setSpeed}
                />
              </>
            )}
          </section>

          {/* RIGHT INSPECTOR: Live Matrices, Variance Conservation & Angle Explorer */}
          <aside className="lg:col-span-3 space-y-3">
            <div className="p-3.5 rounded-xl bg-[#101727] border border-slate-800/90">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Live Linear Algebra Telemetry
              </div>
              <MathInspector
                pca2d={pca2d}
                pca3d={pca3d}
                is3D={activeTab === 'guided' && Boolean(activeVisual.show3DView)}
                showAngleProbe={activeVisual.showAngleProbe}
                probeAngleDeg={probeAngleDeg}
                onProbeAngleChange={setProbeAngleDeg}
                standardize={activeVisual.standardize}
              />
            </div>

            {/* Quick Algorithm Steps Reference Card */}
            <div className="p-3.5 rounded-xl bg-[#101727] border border-slate-800/90 space-y-2 text-[11px]">
              <div className="font-semibold uppercase tracking-wider text-slate-400">PCA Pipeline Checklist</div>
              <ol className="space-y-1.5 text-slate-300 font-mono">
                <li className={activeVisual.centerData || activeVisual.showMean ? 'text-amber-300' : 'text-slate-500'}>
                  1. Center: X_c = X − μ {activeVisual.standardize ? '(/ σ)' : ''}
                </li>
                <li className={activeVisual.showEllipse ? 'text-sky-300' : 'text-slate-500'}>
                  2. Covariance: Σ = X_cᵀX_c / (n−1)
                </li>
                <li className={activeVisual.showEigenvectors ? 'text-emerald-300' : 'text-slate-500'}>
                  3. Eigen-solve: Σvₖ = λₖvₖ
                </li>
                <li className={activeVisual.showProjections || activeVisual.collapseTo1D ? 'text-rose-300' : 'text-slate-500'}>
                  4. Project: Z = X_c Wₖ
                </li>
              </ol>
            </div>
          </aside>
        </main>
      )}
    </div>
  );
}

export default App;
