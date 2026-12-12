import React, { useMemo } from 'react';
import { varianceAlongAngle, type PCAResult2D, type PCAResult3D } from '../math/pca';

interface MathInspectorProps {
  pca2d: PCAResult2D;
  pca3d: PCAResult3D;
  is3D: boolean;
  showAngleProbe: boolean;
  probeAngleDeg: number;
  onProbeAngleChange: (angle: number) => void;
  standardize: boolean;
}

export const MathInspector: React.FC<MathInspectorProps> = ({
  pca2d,
  pca3d,
  is3D,
  showAngleProbe,
  probeAngleDeg,
  onProbeAngleChange,
  standardize,
}) => {
  const probeVariance = useMemo(
    () => varianceAlongAngle(pca2d.cov, probeAngleDeg),
    [pca2d.cov, probeAngleDeg]
  );

  // Build SVG polyline for Variance(theta) curve from 0 to 180 deg
  const angleCurve = useMemo(() => {
    const pts: { a: number; v: number }[] = [];
    for (let a = 0; a <= 180; a += 3) {
      pts.push({ a, v: varianceAlongAngle(pca2d.cov, a) });
    }
    const maxV = Math.max(pca2d.eigenvalues[0], 0.1) * 1.12;
    const W = 260;
    const H = 86;
    const poly = pts
      .map((pt) => {
        const x = 10 + (pt.a / 180) * (W - 20);
        const y = H - 12 - (pt.v / maxV) * (H - 22);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const curX = 10 + (probeAngleDeg / 180) * (W - 20);
    const curY = H - 12 - (probeVariance / maxV) * (H - 22);
    const peakX = 10 + (pca2d.pc1AngleDeg / 180) * (W - 20);
    const peakY = H - 12 - (pca2d.eigenvalues[0] / maxV) * (H - 22);
    return { W, H, poly, curX, curY, peakX, peakY };
  }, [pca2d.cov, pca2d.eigenvalues, pca2d.pc1AngleDeg, probeAngleDeg, probeVariance]);

  if (is3D) {
    const cum1 = pca3d.cumulativeRatio[0] * 100;
    const cum2 = pca3d.cumulativeRatio[1] * 100;
    const cum3 = pca3d.cumulativeRatio[2] * 100;
    return (
      <div className="space-y-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Scree Plot &amp; Cumulative Variance (3D → 2D)
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'PC1', l: pca3d.eigenvalues[0], pct: pca3d.explainedRatio[0] * 100, cum: cum1, color: 'bg-sky-400', text: 'text-sky-300' },
              { label: 'PC2', l: pca3d.eigenvalues[1], pct: pca3d.explainedRatio[1] * 100, cum: cum2, color: 'bg-emerald-400', text: 'text-emerald-300' },
              { label: 'PC3', l: pca3d.eigenvalues[2], pct: pca3d.explainedRatio[2] * 100, cum: cum3, color: 'bg-rose-400', text: 'text-rose-300' },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between font-mono text-[11px]">
                  <span className={`font-semibold ${row.text}`}>
                    {row.label} (λ={row.l.toFixed(2)})
                  </span>
                  <span className="text-slate-300">
                    {row.pct.toFixed(1)}% <span className="text-slate-500">· cum {row.cum.toFixed(1)}%</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div className={`h-full ${row.color} rounded-full transition-all duration-300`} style={{ width: `${row.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">2D Subspace Retained:</span>
            <span className="font-mono font-semibold text-sky-300">{cum2.toFixed(1)}%</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 font-mono text-[11px] space-y-1.5">
          <div className="text-[11px] font-sans font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Orthonormal Basis Matrix W
          </div>
          {pca3d.eigenvectors.map((v, i) => (
            <div key={i} className="flex justify-between text-slate-300">
              <span className={i === 0 ? 'text-sky-300' : i === 1 ? 'text-emerald-300' : 'text-rose-300'}>
                v{i + 1}:
              </span>
              <span>
                [{v[0].toFixed(2)}, {v[1].toFixed(2)}, {v[2].toFixed(2)}]ᵀ
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const pct1 = pca2d.explainedRatio[0] * 100;
  const pct2 = pca2d.explainedRatio[1] * 100;

  return (
    <div className="space-y-3 text-xs">
      {/* Angle Probe Explorer (Module 4) */}
      {showAngleProbe && (
        <div className="p-3 rounded-xl bg-violet-950/30 border border-violet-500/40 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">
              Probe Axis u(θ) Explorer
            </span>
            <button
              onClick={() => onProbeAngleChange(Math.round(pca2d.pc1AngleDeg))}
              className="px-2 py-0.5 rounded bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/40 text-[10px] font-mono text-violet-200 transition cursor-pointer"
            >
              Snap to PC1 ({pca2d.pc1AngleDeg.toFixed(0)}°)
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={180}
              step={1}
              value={probeAngleDeg}
              onChange={(e) => onProbeAngleChange(Number(e.target.value))}
              className="w-full accent-violet-400 cursor-pointer"
            />
            <span className="font-mono text-violet-200 w-10 text-right">{probeAngleDeg}°</span>
          </div>
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-slate-400">u(θ)ᵀΣu(θ):</span>
            <span className="text-violet-300 font-semibold">{probeVariance.toFixed(3)}</span>
          </div>
          <svg viewBox={`0 0 ${angleCurve.W} ${angleCurve.H}`} className="w-full h-22 bg-slate-950/70 rounded-lg border border-slate-800/80">
            <polyline fill="none" stroke="#a78bfa" strokeWidth="2" points={angleCurve.poly} />
            <circle cx={angleCurve.peakX} cy={angleCurve.peakY} r={3.5} fill="#38bdf8" />
            <circle cx={angleCurve.curX} cy={angleCurve.curY} r={4.5} fill="#c4b5fd" stroke="#0f172a" strokeWidth="1.2" />
            <text x={8} y={13} fill="#94a8b8" fontSize="9" className="font-mono">
              Var(θ) vs θ ∈ [0°,180°]
            </text>
          </svg>
        </div>
      )}

      {/* Variance Conservation Meter */}
      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Variance–Error Conservation
          </span>
          <span className="font-mono text-[11px] text-slate-400">n = {pca2d.n}</span>
        </div>

        <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden flex">
          <div
            className="h-full bg-sky-400 transition-all duration-300"
            style={{ width: `${pct1}%` }}
            title={`PC1 Retained: ${pct1.toFixed(1)}%`}
          />
          <div
            className="h-full bg-rose-400/80 transition-all duration-300"
            style={{ width: `${pct2}%` }}
            title={`PC2 Residual / MSE: ${pct2.toFixed(1)}%`}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
          <div className="p-2 rounded-lg bg-sky-950/30 border border-sky-500/20">
            <div className="text-sky-400 text-[10px]">PC1 Retained (λ₁)</div>
            <div className="text-slate-100 font-semibold text-xs">
              {pca2d.eigenvalues[0].toFixed(3)}{' '}
              <span className="text-sky-300">({pct1.toFixed(1)}%)</span>
            </div>
          </div>
          <div className="p-2 rounded-lg bg-rose-950/30 border border-rose-500/20">
            <div className="text-rose-400 text-[10px]">1D MSE Loss (λ₂)</div>
            <div className="text-slate-100 font-semibold text-xs">
              {pca2d.eigenvalues[1].toFixed(3)}{' '}
              <span className="text-rose-300">({pct2.toFixed(1)}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Covariance & Eigenvector Matrix Readout */}
      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5 font-mono text-[11px]">
        <div className="flex items-center justify-between font-sans">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {standardize ? 'Correlation Matrix (Z-Scored)' : 'Sample Covariance Matrix Σ'}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
            r = {pca2d.corr[0][1].toFixed(2)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-slate-950/70 p-2 rounded-lg border border-slate-800/80 text-center">
          <div className="py-1 rounded bg-slate-900/90 text-slate-200">{pca2d.cov[0][0].toFixed(3)}</div>
          <div className="py-1 rounded bg-slate-900/90 text-amber-300">{pca2d.cov[0][1].toFixed(3)}</div>
          <div className="py-1 rounded bg-slate-900/90 text-amber-300">{pca2d.cov[1][0].toFixed(3)}</div>
          <div className="py-1 rounded bg-slate-900/90 text-slate-200">{pca2d.cov[1][1].toFixed(3)}</div>
        </div>

        <div className="space-y-1 pt-1 border-t border-slate-800/80">
          <div className="flex justify-between">
            <span className="text-amber-300">μ (Mean):</span>
            <span className="text-slate-200">
              [{pca2d.mean[0].toFixed(2)}, {pca2d.mean[1].toFixed(2)}]ᵀ
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sky-300">v₁ (PC1):</span>
            <span className="text-slate-200">
              [{pca2d.eigenvectors[0][0].toFixed(3)}, {pca2d.eigenvectors[0][1].toFixed(3)}]ᵀ
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-emerald-300">v₂ (PC2):</span>
            <span className="text-slate-200">
              [{pca2d.eigenvectors[1][0].toFixed(3)}, {pca2d.eigenvectors[1][1].toFixed(3)}]ᵀ
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
