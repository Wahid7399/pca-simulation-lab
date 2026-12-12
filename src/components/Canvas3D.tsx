import React, { useMemo, useState } from 'react';
import type { PCAResult3D, Point3D } from '../math/pca';

interface Canvas3DProps {
  points: Point3D[];
  pca3d: PCAResult3D;
  showPlaneProjection: boolean;
}

const W = 640;
const H = 480;

export const Canvas3D: React.FC<Canvas3DProps> = ({ points, pca3d, showPlaneProjection }) => {
  const [yaw, setYaw] = useState(0.65);
  const [pitch, setPitch] = useState(0.42);
  const [dragging, setDragging] = useState(false);
  const [lastMouse, setLastMouse] = useState<{ x: number; y: number } | null>(null);

  const project3D = useMemo(() => {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    return (x: number, y: number, z: number): { sx: number; sy: number; depth: number } => {
      // Rotate around Y (yaw) then X (pitch)
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;

      const camDist = 9.5;
      const scale = (camDist / (camDist - z2)) * 68;
      return {
        sx: W / 2 + x1 * scale,
        sy: H / 2 - y2 * scale,
        depth: z2,
      };
    };
  }, [yaw, pitch]);

  const [v1, v2, v3] = pca3d.eigenvectors;
  const [l1, l2, l3] = pca3d.eigenvalues;

  // Principal 2D subspace plane quad corners in span(v1, v2)
  const planeCorners = useMemo(() => {
    const s1 = 2.8;
    const s2 = 2.2;
    const corners = [
      [-s1, -s2],
      [s1, -s2],
      [s1, s2],
      [-s1, s2],
    ].map(([a, b]) =>
      project3D(
        a * v1[0] + b * v2[0],
        a * v1[1] + b * v2[1],
        a * v1[2] + b * v2[2]
      )
    );
    return corners.map((c) => `${c.sx.toFixed(1)},${c.sy.toFixed(1)}`).join(' ');
  }, [v1, v2, project3D]);

  // Depth-sorted points for clean painter's algorithm rendering
  const renderedPoints = useMemo(() => {
    return pca3d.centeredPoints
      .map((cp, idx) => {
        const proj = pca3d.projected2DPlane[idx];
        const p3 = project3D(cp.x, cp.y, cp.z);
        const pPlane = project3D(proj.x, proj.y, proj.z);
        return {
          id: cp.id,
          cluster: points[idx]?.cluster,
          p3,
          pPlane,
        };
      })
      .sort((a, b) => a.p3.depth - b.p3.depth);
  }, [pca3d, points, project3D]);

  const origin = project3D(0, 0, 0);
  const axisLen1 = Math.max(1.2, Math.sqrt(l1) * 1.4);
  const axisLen2 = Math.max(1.0, Math.sqrt(l2) * 1.4);
  const axisLen3 = Math.max(0.7, Math.sqrt(l3) * 1.4);

  const tip1 = project3D(v1[0] * axisLen1, v1[1] * axisLen1, v1[2] * axisLen1);
  const tip2 = project3D(v2[0] * axisLen2, v2[1] * axisLen2, v2[2] * axisLen2);
  const tip3 = project3D(v3[0] * axisLen3, v3[1] * axisLen3, v3[2] * axisLen3);

  // World coordinate triad
  const wx = project3D(3.2, 0, 0);
  const wy = project3D(0, 3.2, 0);
  const wz = project3D(0, 0, 3.2);

  return (
    <div className="relative w-full h-full flex flex-col bg-[#090d16] rounded-xl border border-slate-800/90 overflow-hidden select-none">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-full max-h-[520px] cursor-grab active:cursor-grabbing"
        onMouseDown={(e) => {
          setDragging(true);
          setLastMouse({ x: e.clientX, y: e.clientY });
        }}
        onMouseMove={(e) => {
          if (!dragging || !lastMouse) return;
          const dx = e.clientX - lastMouse.x;
          const dy = e.clientY - lastMouse.y;
          setYaw((y) => y + dx * 0.008);
          setPitch((p) => Math.max(-1.4, Math.min(1.4, p + dy * 0.008)));
          setLastMouse({ x: e.clientX, y: e.clientY });
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
      >
        <defs>
          <marker id="arr3d-1" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
          </marker>
          <marker id="arr3d-2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
          </marker>
          <marker id="arr3d-3" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185" />
          </marker>
        </defs>

        {/* Faint 3D World Reference Axes */}
        <g stroke="#334155" strokeWidth="1" strokeDasharray="4 4">
          <line x1={origin.sx} y1={origin.sy} x2={wx.sx} y2={wx.sy} />
          <line x1={origin.sx} y1={origin.sy} x2={wy.sx} y2={wy.sy} />
          <line x1={origin.sx} y1={origin.sy} x2={wz.sx} y2={wz.sy} />
          <text x={wx.sx + 4} y={wx.sy} fill="#64748b" fontSize="11" className="font-mono">x₁</text>
          <text x={wy.sx + 4} y={wy.sy} fill="#64748b" fontSize="11" className="font-mono">x₂</text>
          <text x={wz.sx + 4} y={wz.sy} fill="#64748b" fontSize="11" className="font-mono">x₃</text>
        </g>

        {/* 2D Principal Subspace Plane */}
        <polygon
          points={planeCorners}
          fill="#38bdf8"
          fillOpacity={showPlaneProjection ? 0.14 : 0.08}
          stroke="#38bdf8"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Points & Optional Orthogonal Drop Lines onto 2D Plane */}
        {renderedPoints.map((pt) => {
          const radius = Math.max(2.6, Math.min(5.8, 3.8 + pt.p3.depth * 0.45));
          return (
            <g key={pt.id}>
              {showPlaneProjection && (
                <>
                  <line
                    x1={pt.p3.sx}
                    y1={pt.p3.sy}
                    x2={pt.pPlane.sx}
                    y2={pt.pPlane.sy}
                    stroke="#fb7185"
                    strokeWidth="1.2"
                    strokeOpacity="0.7"
                    strokeDasharray="3 2"
                  />
                  <circle cx={pt.pPlane.sx} cy={pt.pPlane.sy} r={2.8} fill="#38bdf8" opacity="0.85" />
                </>
              )}
              <circle
                cx={pt.p3.sx}
                cy={pt.p3.sy}
                r={radius}
                fill={pt.cluster === 1 ? '#f472b6' : '#e2e8f0'}
                fillOpacity={showPlaneProjection ? 0.45 : 0.92}
                stroke="#0f172a"
                strokeWidth="1.1"
              />
            </g>
          );
        })}

        {/* 3D Principal Eigenvectors */}
        <g>
          <line x1={origin.sx} y1={origin.sy} x2={tip1.sx} y2={tip1.sy} stroke="#38bdf8" strokeWidth="2.8" markerEnd="url(#arr3d-1)" />
          <line x1={origin.sx} y1={origin.sy} x2={tip2.sx} y2={tip2.sy} stroke="#34d399" strokeWidth="2.5" markerEnd="url(#arr3d-2)" />
          <line x1={origin.sx} y1={origin.sy} x2={tip3.sx} y2={tip3.sy} stroke="#fb7185" strokeWidth="2.2" markerEnd="url(#arr3d-3)" />
          <text x={tip1.sx + 6} y={tip1.sy - 4} fill="#38bdf8" fontSize="11" fontWeight="700" className="font-mono">PC1</text>
          <text x={tip2.sx + 6} y={tip2.sy - 4} fill="#34d399" fontSize="11" fontWeight="700" className="font-mono">PC2</text>
          <text x={tip3.sx + 6} y={tip3.sy - 4} fill="#fb7185" fontSize="11" fontWeight="700" className="font-mono">PC3</text>
        </g>
      </svg>

      {/* Top Overlay Badges */}
      <div className="absolute top-3 left-3 flex flex-wrap gap-2 pointer-events-none">
        <span className="px-2 py-0.5 rounded bg-slate-900/85 border border-sky-500/30 text-[11px] font-mono text-sky-300">
          PC1: {(pca3d.explainedRatio[0] * 100).toFixed(1)}%
        </span>
        <span className="px-2 py-0.5 rounded bg-slate-900/85 border border-emerald-500/30 text-[11px] font-mono text-emerald-300">
          PC2: {(pca3d.explainedRatio[1] * 100).toFixed(1)}%
        </span>
        <span className="px-2 py-0.5 rounded bg-slate-900/85 border border-rose-500/30 text-[11px] font-mono text-rose-300">
          PC3: {(pca3d.explainedRatio[2] * 100).toFixed(1)}%
        </span>
      </div>

      <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-slate-900/85 border border-slate-700/80 text-[11px] text-slate-300 pointer-events-none">
        Drag anywhere on the 3D view to orbit camera
      </div>
    </div>
  );
};
