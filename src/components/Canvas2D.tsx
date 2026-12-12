import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { PCAResult2D, Point2D } from '../math/pca';
import type { SimVisualConfig } from '../data/lessons';

interface Canvas2DProps {
  points: Point2D[];
  pca: PCAResult2D;
  visual: SimVisualConfig;
  probeAngleDeg: number;
  editable?: boolean;
  onAddPoint?: (x: number, y: number) => void;
  onMovePoint?: (id: number, x: number, y: number) => void;
  onRemovePoint?: (id: number) => void;
}

const WIDTH = 640;
const HEIGHT = 480;
const WORLD_HALF_X = 5.6;
const WORLD_HALF_Y = 4.2; // Keeps 1:1 aspect ratio with 640x480!

function worldToSvg(wx: number, wy: number): [number, number] {
  const sx = WIDTH / 2 + (wx / WORLD_HALF_X) * (WIDTH / 2);
  const sy = HEIGHT / 2 - (wy / WORLD_HALF_Y) * (HEIGHT / 2);
  return [sx, sy];
}

function svgToWorld(sx: number, sy: number): [number, number] {
  const wx = ((sx - WIDTH / 2) / (WIDTH / 2)) * WORLD_HALF_X;
  const wy = -((sy - HEIGHT / 2) / (HEIGHT / 2)) * WORLD_HALF_Y;
  return [wx, wy];
}

export const Canvas2D: React.FC<Canvas2DProps> = ({
  points,
  pca,
  visual,
  probeAngleDeg,
  editable = false,
  onAddPoint,
  onMovePoint,
  onRemovePoint,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);

  // Target display positions per point depending on step visual state
  const targetCoords = useMemo(() => {
    const map = new Map<number, { x: number; y: number; origX: number; origY: number }>();
    const [mx, my] = pca.mean;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const cp = pca.centeredPoints[i] ?? { x: 0, y: 0 };
      const rec = pca.reconstructed1D[i] ?? { x: 0, y: 0 };

      let tx: number;
      let ty: number;

      if (visual.collapseTo1D) {
        if (visual.centerData) {
          tx = rec.x;
          ty = rec.y;
        } else {
          // Reconstruct in original raw space around mean
          const sx = visual.standardize ? pca.std[0] : 1;
          const sy = visual.standardize ? pca.std[1] : 1;
          tx = mx + rec.x * sx;
          ty = my + rec.y * sy;
        }
      } else if (visual.centerData) {
        tx = cp.x;
        ty = cp.y;
      } else {
        tx = p.x;
        ty = p.y;
      }
      map.set(p.id, { x: tx, y: ty, origX: p.x, origY: p.y });
    }
    return map;
  }, [points, pca, visual]);

  // Smoothly interpolated positions for fluid step transitions
  const [animatedCoords, setAnimatedCoords] = useState<Map<number, { x: number; y: number }>>(new Map());
  const animRef = useRef<number | null>(null);
  const currentRef = useRef<Map<number, { x: number; y: number }>>(new Map());

  useEffect(() => {
    if (draggingId !== null) {
      const next = new Map<number, { x: number; y: number }>();
      targetCoords.forEach((v, k) => next.set(k, { x: v.x, y: v.y }));
      currentRef.current = next;
      return;
    }

    const animate = () => {
      let moving = false;
      const next = new Map<number, { x: number; y: number }>();
      targetCoords.forEach((target, id) => {
        const cur = currentRef.current.get(id) ?? { x: target.x, y: target.y };
        const dx = target.x - cur.x;
        const dy = target.y - cur.y;
        if (Math.abs(dx) > 0.004 || Math.abs(dy) > 0.004) {
          moving = true;
          next.set(id, { x: cur.x + dx * 0.22, y: cur.y + dy * 0.22 });
        } else {
          next.set(id, { x: target.x, y: target.y });
        }
      });
      currentRef.current = next;
      setAnimatedCoords(next);
      if (moving) {
        animRef.current = requestAnimationFrame(animate);
      }
    };
    animRef.current = requestAnimationFrame(animate);
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, [targetCoords, draggingId]);

  const displayCoords = draggingId !== null ? targetCoords : animatedCoords;

  const anchorWorld: [number, number] = visual.centerData ? [0, 0] : pca.mean;
  const [anchorSvgX, anchorSvgY] = worldToSvg(anchorWorld[0], anchorWorld[1]);

  // Scale factor converting centered space to display space
  const dispScaleX = visual.centerData ? 1 : visual.standardize ? pca.std[0] : 1;
  const dispScaleY = visual.centerData ? 1 : visual.standardize ? pca.std[1] : 1;

  const [v1, v2] = pca.eigenvectors;
  const [l1, l2] = pca.eigenvalues;

  // Arrow length proportional to 2 * sqrt(lambda) for visual clarity
  const len1 = Math.max(0.65, Math.min(3.8, 2 * Math.sqrt(Math.max(l1, 0.02))));
  const len2 = Math.max(0.45, Math.min(3.2, 2 * Math.sqrt(Math.max(l2, 0.02))));

  const pc1End = worldToSvg(anchorWorld[0] + v1[0] * len1, anchorWorld[1] + v1[1] * len1);
  const pc2End = worldToSvg(anchorWorld[0] + v2[0] * len2, anchorWorld[1] + v2[1] * len2);

  // Full axis dashed line endpoints for PC1
  const pc1LineA = worldToSvg(anchorWorld[0] - v1[0] * 10, anchorWorld[1] - v1[1] * 10);
  const pc1LineB = worldToSvg(anchorWorld[0] + v1[0] * 10, anchorWorld[1] + v1[1] * 10);

  // Probe vector u(theta)
  const probeRad = (probeAngleDeg * Math.PI) / 180;
  const ux = Math.cos(probeRad);
  const uy = Math.sin(probeRad);
  const probeLineA = worldToSvg(anchorWorld[0] - ux * 10, anchorWorld[1] - uy * 10);
  const probeLineB = worldToSvg(anchorWorld[0] + ux * 10, anchorWorld[1] + uy * 10);
  const probeTip = worldToSvg(anchorWorld[0] + ux * 2.4, anchorWorld[1] + uy * 2.4);

  // Pixels per world unit (since 640 / (2*5.6) = 57.143 px/unit, same on Y)
  const pxPerUnit = WIDTH / (2 * WORLD_HALF_X);
  const rx1Sigma = Math.sqrt(Math.max(l1, 0.001)) * pxPerUnit;
  const ry1Sigma = Math.sqrt(Math.max(l2, 0.001)) * pxPerUnit;
  const ellipseAngleSvg = -((Math.atan2(v1[1], v1[0]) * 180) / Math.PI);

  const getClientWorldCoords = (e: React.MouseEvent<SVGSVGElement>): [number, number] | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * WIDTH;
    const sy = ((e.clientY - rect.top) / rect.height) * HEIGHT;
    return svgToWorld(sx, sy);
  };

  const handleSvgMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!editable || draggingId !== null) return;
    // Ignore if user clicked directly on a point circle (handled by point handler)
    if ((e.target as HTMLElement).dataset.pointId) return;
    const coords = getClientWorldCoords(e);
    if (!coords || !onAddPoint) return;
    // If centered view is active, shift back to raw space when adding point
    const [wx, wy] = coords;
    if (visual.centerData) {
      onAddPoint(wx + pca.mean[0], wy + pca.mean[1]);
    } else {
      onAddPoint(wx, wy);
    }
  };

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!editable || draggingId === null || !onMovePoint) return;
    const coords = getClientWorldCoords(e);
    if (!coords) return;
    const [wx, wy] = coords;
    if (visual.centerData) {
      onMovePoint(draggingId, wx + pca.mean[0], wy + pca.mean[1]);
    } else {
      onMovePoint(draggingId, wx, wy);
    }
  };

  const handleSvgMouseUp = () => {
    if (draggingId !== null) setDraggingId(null);
  };

  const hoveredPoint = useMemo(() => {
    if (hoveredId === null) return null;
    const idx = points.findIndex((p) => p.id === hoveredId);
    if (idx === -1) return null;
    return {
      point: points[idx],
      score: pca.scores[idx],
      rec: pca.reconstructed1D[idx],
    };
  }, [hoveredId, points, pca]);

  const gridTicksX = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
  const gridTicksY = [-4, -3, -2, -1, 0, 1, 2, 3, 4];

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#090d16] rounded-xl border border-slate-800/90 overflow-hidden select-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className={`w-full h-full max-h-[520px] ${editable ? 'cursor-crosshair' : 'cursor-default'}`}
        onMouseDown={handleSvgMouseDown}
        onMouseMove={handleSvgMouseMove}
        onMouseUp={handleSvgMouseUp}
        onMouseLeave={handleSvgMouseUp}
      >
        <defs>
          <marker id="arrow-pc1" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
          </marker>
          <marker id="arrow-pc2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
          </marker>
          <marker id="arrow-probe" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#a78bfa" />
          </marker>
          <radialGradient id="cloud-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Grid lines */}
        <g stroke="#1e293b" strokeWidth="1" opacity="0.55">
          {gridTicksX.map((gx) => {
            const [sx] = worldToSvg(gx, 0);
            return <line key={`gx-${gx}`} x1={sx} y1={0} x2={sx} y2={HEIGHT} />;
          })}
          {gridTicksY.map((gy) => {
            const [, sy] = worldToSvg(0, gy);
            return <line key={`gy-${gy}`} x1={0} y1={sy} x2={WIDTH} y2={sy} />;
          })}
        </g>

        {/* Coordinate Axes */}
        <g>
          <line x1={0} y1={HEIGHT / 2} x2={WIDTH} y2={HEIGHT / 2} stroke="#334155" strokeWidth="1.5" />
          <line x1={WIDTH / 2} y1={0} x2={WIDTH / 2} y2={HEIGHT} stroke="#334155" strokeWidth="1.5" />
          <text x={WIDTH - 48} y={HEIGHT / 2 - 8} fill="#64748b" fontSize="11" className="font-mono">
            {visual.standardize ? 'z₁ (x₁)' : 'x₁'}
          </text>
          <text x={WIDTH / 2 + 8} y={18} fill="#64748b" fontSize="11" className="font-mono">
            {visual.standardize ? 'z₂ (x₂)' : 'x₂'}
          </text>
        </g>

        {/* 1-sigma & 2-sigma Covariance Ellipse */}
        {visual.showEllipse && pca.n >= 2 && (
          <g transform={`translate(${anchorSvgX}, ${anchorSvgY}) rotate(${ellipseAngleSvg})`}>
            <ellipse
              cx={0}
              cy={0}
              rx={rx1Sigma * 2}
              ry={ry1Sigma * 2}
              fill="url(#cloud-glow)"
              stroke="#38bdf8"
              strokeOpacity="0.32"
              strokeWidth="1.25"
              strokeDasharray="5 4"
            />
            <ellipse
              cx={0}
              cy={0}
              rx={rx1Sigma}
              ry={ry1Sigma}
              fill="#38bdf8"
              fillOpacity="0.06"
              stroke="#38bdf8"
              strokeOpacity="0.55"
              strokeWidth="1.4"
            />
          </g>
        )}

        {/* PC1 Infinite Subspace Line */}
        {(visual.showEigenvectors || visual.showProjections || visual.collapseTo1D) && (
          <line
            x1={pc1LineA[0]}
            y1={pc1LineA[1]}
            x2={pc1LineB[0]}
            y2={pc1LineB[1]}
            stroke="#38bdf8"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
        )}

        {/* Candidate Probe Axis u(theta) for Module 4 */}
        {visual.showAngleProbe && (
          <g>
            <line
              x1={probeLineA[0]}
              y1={probeLineA[1]}
              x2={probeLineB[0]}
              y2={probeLineB[1]}
              stroke="#a78bfa"
              strokeOpacity="0.45"
              strokeWidth="1.6"
              strokeDasharray="4 4"
            />
            {points.map((p, idx) => {
              const cp = pca.centeredPoints[idx];
              if (!cp) return null;
              const proj = cp.x * ux + cp.y * uy;
              const px = anchorWorld[0] + proj * ux;
              const py = anchorWorld[1] + proj * uy;
              const [pSvgX, pSvgY] = worldToSvg(px, py);
              const cur = displayCoords.get(p.id) ?? { x: cp.x, y: cp.y };
              const [dSvgX, dSvgY] = worldToSvg(cur.x, cur.y);
              return (
                <g key={`probe-${p.id}`}>
                  <line
                    x1={dSvgX}
                    y1={dSvgY}
                    x2={pSvgX}
                    y2={pSvgY}
                    stroke="#a78bfa"
                    strokeOpacity="0.32"
                    strokeWidth="1"
                  />
                  <circle cx={pSvgX} cy={pSvgY} r={3.2} fill="#a78bfa" opacity="0.88" />
                </g>
              );
            })}
            <line
              x1={anchorSvgX}
              y1={anchorSvgY}
              x2={probeTip[0]}
              y2={probeTip[1]}
              stroke="#a78bfa"
              strokeWidth="2.5"
              markerEnd="url(#arrow-probe)"
            />
            <text
              x={probeTip[0] + 8}
              y={probeTip[1] - 6}
              fill="#c4b5fd"
              fontSize="11"
              fontWeight="600"
              className="font-mono"
            >
              u({Math.round(probeAngleDeg)}°)
            </text>
          </g>
        )}

        {/* Orthogonal Projection Residuals onto PC1 */}
        {visual.showProjections &&
          points.map((p, idx) => {
            const rec = pca.reconstructed1D[idx];
            if (!rec) return null;
            const targetX = visual.centerData ? rec.x : pca.mean[0] + rec.x * dispScaleX;
            const targetY = visual.centerData ? rec.y : pca.mean[1] + rec.y * dispScaleY;
            const rawX = visual.centerData ? pca.centeredPoints[idx].x : p.x;
            const rawY = visual.centerData ? pca.centeredPoints[idx].y : p.y;
            const [rx1, ry1] = worldToSvg(rawX, rawY);
            const [rx2, ry2] = worldToSvg(targetX, targetY);
            return (
              <g key={`res-${p.id}`}>
                <line
                  x1={rx1}
                  y1={ry1}
                  x2={rx2}
                  y2={ry2}
                  stroke="#fb7185"
                  strokeWidth="1.25"
                  strokeOpacity="0.72"
                  strokeDasharray="3 3"
                />
                {!visual.collapseTo1D && (
                  <circle cx={rx2} cy={ry2} r={3.3} fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />
                )}
                {visual.collapseTo1D && (
                  <circle cx={rx1} cy={ry1} r={3.2} fill="none" stroke="#64748b" strokeOpacity="0.4" strokeWidth="1" />
                )}
              </g>
            );
          })}

        {/* Principal Component Eigenvector Arrows */}
        {visual.showEigenvectors && pca.n >= 2 && (
          <g>
            <line
              x1={anchorSvgX}
              y1={anchorSvgY}
              x2={pc2End[0]}
              y2={pc2End[1]}
              stroke="#34d399"
              strokeWidth="2.6"
              markerEnd="url(#arrow-pc2)"
            />
            <line
              x1={anchorSvgX}
              y1={anchorSvgY}
              x2={pc1End[0]}
              y2={pc1End[1]}
              stroke="#38bdf8"
              strokeWidth="3.0"
              markerEnd="url(#arrow-pc1)"
            />
            <text
              x={pc1End[0] + (v1[0] >= 0 ? 8 : -34)}
              y={pc1End[1] + (v1[1] >= 0 ? -8 : 14)}
              fill="#38bdf8"
              fontSize="12"
              fontWeight="700"
              className="font-mono"
            >
              PC1
            </text>
            <text
              x={pc2End[0] + (v2[0] >= 0 ? 8 : -34)}
              y={pc2End[1] + (v2[1] >= 0 ? -8 : 14)}
              fill="#34d399"
              fontSize="12"
              fontWeight="700"
              className="font-mono"
            >
              PC2
            </text>
          </g>
        )}

        {/* Mean Crosshair */}
        {visual.showMean && (
          <g transform={`translate(${anchorSvgX}, ${anchorSvgY})`}>
            <circle cx={0} cy={0} r={7} fill="#f59e0b" fillOpacity="0.18" stroke="#f59e0b" strokeWidth="1.5" />
            <line x1={-10} y1={0} x2={10} y2={0} stroke="#f59e0b" strokeWidth="1.5" />
            <line x1={0} y1={-10} x2={0} y2={10} stroke="#f59e0b" strokeWidth="1.5" />
            <text x={11} y={-8} fill="#fbbf24" fontSize="11" fontWeight="600" className="font-mono">
              {visual.centerData ? 'μ = (0,0)' : 'μ'}
            </text>
          </g>
        )}

        {/* Data Points */}
        <g>
          {points.map((p) => {
            const cur = displayCoords.get(p.id) ?? { x: p.x, y: p.y };
            const [sx, sy] = worldToSvg(cur.x, cur.y);
            const isHovered = hoveredId === p.id;
            const fill =
              p.cluster === 1 ? '#f472b6' : p.cluster === 0 ? '#38bdf8' : visual.collapseTo1D ? '#38bdf8' : '#e2e8f0';
            return (
              <circle
                key={p.id}
                data-point-id={p.id}
                cx={sx}
                cy={sy}
                r={isHovered ? 7 : 4.8}
                fill={fill}
                stroke={isHovered ? '#ffffff' : '#0f172a'}
                strokeWidth={isHovered ? 2 : 1.4}
                className={editable ? 'cursor-grab active:cursor-grabbing transition-all duration-75' : 'cursor-pointer'}
                onMouseEnter={() => setHoveredId(p.id)}
                onMouseLeave={() => setHoveredId(null)}
                onMouseDown={(e) => {
                  if (editable) {
                    e.stopPropagation();
                    if (e.shiftKey && onRemovePoint) {
                      onRemovePoint(p.id);
                    } else {
                      setDraggingId(p.id);
                    }
                  }
                }}
              />
            );
          })}
        </g>
      </svg>

      {/* Top-Left Stage Legend Overlay */}
      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 pointer-events-none">
        {visual.showEigenvectors && (
          <>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-900/85 border border-sky-500/30 text-[11px] text-sky-300 font-mono">
              <span className="w-2 h-2 rounded-full bg-sky-400" /> PC1 ({(pca.explainedRatio[0] * 100).toFixed(1)}%)
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-900/85 border border-emerald-500/30 text-[11px] text-emerald-300 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> PC2 ({(pca.explainedRatio[1] * 100).toFixed(1)}%)
            </span>
          </>
        )}
        {visual.showProjections && (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-900/85 border border-rose-500/30 text-[11px] text-rose-300 font-mono">
            <span className="w-2 h-0.5 bg-rose-400" /> Residuals
          </span>
        )}
      </div>

      {/* Editable Hint */}
      {editable && (
        <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-slate-900/85 border border-slate-700/80 text-[11px] text-slate-300 pointer-events-none">
          Click canvas to add · Drag point to move · Shift+Click to delete
        </div>
      )}

      {/* Hovered Point Inspector */}
      {hoveredPoint && (
        <div className="absolute top-3 right-3 px-3 py-2 rounded-lg bg-slate-900/95 border border-slate-700 shadow-xl text-xs font-mono text-slate-200 pointer-events-none">
          <div className="text-sky-400 font-semibold mb-0.5">Point #{hoveredPoint.point.id}</div>
          <div>
            raw: ({hoveredPoint.point.x.toFixed(2)}, {hoveredPoint.point.y.toFixed(2)})
          </div>
          {hoveredPoint.score && (
            <div className="text-emerald-300">
              z₁: {hoveredPoint.score.z1.toFixed(2)} | z₂: {hoveredPoint.score.z2.toFixed(2)}
            </div>
          )}
          {hoveredPoint.rec && (
            <div className="text-rose-300">err²: {hoveredPoint.rec.errorSq.toFixed(3)}</div>
          )}
        </div>
      )}
    </div>
  );
};
