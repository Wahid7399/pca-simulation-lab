export interface Point2D {
  id: number;
  x: number;
  y: number;
  cluster?: number;
}

export interface Point3D {
  id: number;
  x: number;
  y: number;
  z: number;
  cluster?: number;
}

export interface PCAResult2D {
  n: number;
  mean: [number, number];
  std: [number, number];
  cov: [[number, number], [number, number]];
  corr: [[number, number], [number, number]];
  eigenvalues: [number, number];
  eigenvectors: [[number, number], [number, number]];
  explainedRatio: [number, number];
  pc1AngleDeg: number;
  totalVariance: number;
  reconstructionMse1D: number;
  centeredPoints: { id: number; x: number; y: number }[];
  scores: { id: number; z1: number; z2: number }[];
  reconstructed1D: { id: number; x: number; y: number; errorSq: number }[];
}

export interface PCAResult3D {
  n: number;
  mean: [number, number, number];
  eigenvalues: [number, number, number];
  eigenvectors: [[number, number, number], [number, number, number], [number, number, number]];
  explainedRatio: [number, number, number];
  cumulativeRatio: [number, number, number];
  centeredPoints: { id: number; x: number; y: number; z: number; cluster?: number }[];
  projected2DPlane: { id: number; x: number; y: number; z: number; z1: number; z2: number; residual: number }[];
}

export type DatasetPreset = 'correlated' | 'unscaled' | 'clusters' | 'circular' | 'custom';

/**
 * Deterministic Mulberry32 PRNG so dataset presets remain reproducible across steps.
 */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianPair(rng: () => number): [number, number] {
  const u1 = Math.max(1e-9, rng());
  const u2 = rng();
  const mag = Math.sqrt(-2.0 * Math.log(u1));
  return [mag * Math.cos(2 * Math.PI * u2), mag * Math.sin(2 * Math.PI * u2)];
}

export function generateDataset2D(
  preset: DatasetPreset,
  count = 36,
  angleDeg = 34,
  noiseLevel = 0.65,
  seed = 42
): Point2D[] {
  const rng = createRng(seed + count * 17 + Math.round(angleDeg * 3));
  const pts: Point2D[] = [];
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  if (preset === 'correlated') {
    const cx = 1.4;
    const cy = 0.9;
    for (let i = 0; i < count; i++) {
      const [g1, g2] = gaussianPair(rng);
      const major = g1 * 2.15;
      const minor = g2 * noiseLevel;
      const x = cx + major * cos - minor * sin;
      const y = cy + major * sin + minor * cos;
      pts.push({ id: i + 1, x: clamp(x, -4.6, 4.6), y: clamp(y, -4.6, 4.6) });
    }
  } else if (preset === 'unscaled') {
    // Represents Feature X1 with large scale (e.g., Area) vs small scale Feature X2 (e.g., Rooms)
    for (let i = 0; i < count; i++) {
      const [g1, g2] = gaussianPair(rng);
      const x = 0.3 + g1 * 2.4;
      const y = 0.2 + 0.16 * g1 + g2 * (0.28 * noiseLevel + 0.12);
      pts.push({ id: i + 1, x: clamp(x, -4.6, 4.6), y: clamp(y, -4.6, 4.6) });
    }
  } else if (preset === 'clusters') {
    const half = Math.floor(count / 2);
    for (let i = 0; i < count; i++) {
      const isB = i >= half;
      const [g1, g2] = gaussianPair(rng);
      const cx = isB ? 1.85 : -1.65;
      const cy = isB ? 1.45 : -1.25;
      const x = cx + g1 * (0.65 + noiseLevel * 0.45);
      const y = cy + g2 * (0.65 + noiseLevel * 0.45);
      pts.push({ id: i + 1, x: clamp(x, -4.6, 4.6), y: clamp(y, -4.6, 4.6), cluster: isB ? 1 : 0 });
    }
  } else {
    // Circular / isotropic cloud where PCA directions are nearly arbitrary
    for (let i = 0; i < count; i++) {
      const [g1, g2] = gaussianPair(rng);
      const x = 0.4 + g1 * 1.35;
      const y = 0.3 + g2 * 1.32;
      pts.push({ id: i + 1, x: clamp(x, -4.6, 4.6), y: clamp(y, -4.6, 4.6) });
    }
  }
  return pts;
}

export function generateDataset3D(count = 45, noise = 0.42, seed = 101): Point3D[] {
  const rng = createRng(seed);
  const pts: Point3D[] = [];
  for (let i = 0; i < count; i++) {
    const [g1, g2] = gaussianPair(rng);
    const [g3] = gaussianPair(rng);
    // Planar tilted cloud with thin z-thickness so PC1 + PC2 explain ~95% variance
    const u = g1 * 2.1;
    const v = g2 * 1.25;
    const w = g3 * noise;
    const x = 0.72 * u - 0.52 * v + 0.45 * w;
    const y = 0.58 * u + 0.78 * v - 0.22 * w;
    const z = -0.38 * u + 0.34 * v + 0.86 * w;
    pts.push({ id: i + 1, x, y, z, cluster: u > 0 ? 1 : 0 });
  }
  return pts;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Exact closed-form 2D PCA with optional Z-score standardization.
 */
export function computePCA2D(points: Point2D[], standardize = false): PCAResult2D {
  const n = points.length;
  if (n < 2) {
    const mx = n === 1 ? points[0].x : 0;
    const my = n === 1 ? points[0].y : 0;
    return {
      n,
      mean: [mx, my],
      std: [1, 1],
      cov: [[0, 0], [0, 0]],
      corr: [[1, 0], [0, 1]],
      eigenvalues: [0, 0],
      eigenvectors: [[1, 0], [0, 1]],
      explainedRatio: [1, 0],
      pc1AngleDeg: 0,
      totalVariance: 0,
      reconstructionMse1D: 0,
      centeredPoints: points.map((p) => ({ id: p.id, x: 0, y: 0 })),
      scores: points.map((p) => ({ id: p.id, z1: 0, z2: 0 })),
      reconstructed1D: points.map((p) => ({ id: p.id, x: mx, y: my, errorSq: 0 })),
    };
  }

  let sumX = 0;
  let sumY = 0;
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
  }
  const mx = sumX / n;
  const my = sumY / n;

  let varX = 0;
  let varY = 0;
  for (const p of points) {
    varX += (p.x - mx) ** 2;
    varY += (p.y - my) ** 2;
  }
  const sx = Math.sqrt(varX / (n - 1)) || 1e-6;
  const sy = Math.sqrt(varY / (n - 1)) || 1e-6;

  const scaleX = standardize ? sx : 1;
  const scaleY = standardize ? sy : 1;

  const centeredPoints = points.map((p) => ({
    id: p.id,
    x: (p.x - mx) / scaleX,
    y: (p.y - my) / scaleY,
  }));

  let cxx = 0;
  let cyy = 0;
  let cxy = 0;
  for (const cp of centeredPoints) {
    cxx += cp.x * cp.x;
    cyy += cp.y * cp.y;
    cxy += cp.x * cp.y;
  }
  cxx /= n - 1;
  cyy /= n - 1;
  cxy /= n - 1;

  // Also compute Pearson correlation matrix for reference
  let rawCxy = 0;
  for (const p of points) {
    rawCxy += (p.x - mx) * (p.y - my);
  }
  rawCxy /= n - 1;
  const rxy = clamp(rawCxy / (sx * sy), -1, 1);

  // Eigenvalues of 2x2 symmetric [[cxx, cxy], [cxy, cyy]]
  const trace = cxx + cyy;
  const diff = cxx - cyy;
  const disc = Math.sqrt(diff * diff + 4 * cxy * cxy);
  const lambda1 = Math.max(0, 0.5 * (trace + disc));
  const lambda2 = Math.max(0, 0.5 * (trace - disc));

  // Primary eigenvector v1
  let v1x: number;
  let v1y: number;
  if (Math.abs(cxy) > 1e-10) {
    v1x = lambda1 - cyy;
    v1y = cxy;
  } else if (cxx >= cyy) {
    v1x = 1;
    v1y = 0;
  } else {
    v1x = 0;
    v1y = 1;
  }
  const norm1 = Math.hypot(v1x, v1y) || 1;
  v1x /= norm1;
  v1y /= norm1;

  // Consistent sign convention: prefer positive x (or positive y if vertical)
  if (v1x < -1e-6 || (Math.abs(v1x) <= 1e-6 && v1y < 0)) {
    v1x = -v1x;
    v1y = -v1y;
  }

  // Orthogonal v2 (90 degrees CCW)
  const v2x = -v1y;
  const v2y = v1x;

  const totalVariance = lambda1 + lambda2;
  const ratio1 = totalVariance > 1e-12 ? lambda1 / totalVariance : 0.5;
  const ratio2 = totalVariance > 1e-12 ? lambda2 / totalVariance : 0.5;
  const pc1AngleDeg = ((Math.atan2(v1y, v1x) * 180) / Math.PI + 360) % 180;

  const scores: { id: number; z1: number; z2: number }[] = [];
  const reconstructed1D: { id: number; x: number; y: number; errorSq: number }[] = [];
  let sumErrorSq = 0;

  for (const cp of centeredPoints) {
    const z1 = cp.x * v1x + cp.y * v1y;
    const z2 = cp.x * v2x + cp.y * v2y;
    const rx = z1 * v1x;
    const ry = z1 * v1y;
    const errSq = (cp.x - rx) ** 2 + (cp.y - ry) ** 2;
    sumErrorSq += errSq;
    scores.push({ id: cp.id, z1, z2 });
    reconstructed1D.push({ id: cp.id, x: rx, y: ry, errorSq: errSq });
  }

  return {
    n,
    mean: [mx, my],
    std: [sx, sy],
    cov: [
      [cxx, cxy],
      [cxy, cyy],
    ],
    corr: [
      [1, rxy],
      [rxy, 1],
    ],
    eigenvalues: [lambda1, lambda2],
    eigenvectors: [
      [v1x, v1y],
      [v2x, v2y],
    ],
    explainedRatio: [ratio1, ratio2],
    pc1AngleDeg,
    totalVariance,
    reconstructionMse1D: sumErrorSq / (n - 1),
    centeredPoints,
    scores,
    reconstructed1D,
  };
}

/**
 * Computes sample variance along an arbitrary unit direction u = (cos(theta), sin(theta)).
 */
export function varianceAlongAngle(cov: [[number, number], [number, number]], angleDeg: number): number {
  const rad = (angleDeg * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  return ux * (cov[0][0] * ux + cov[0][1] * uy) + uy * (cov[1][0] * ux + cov[1][1] * uy);
}

/**
 * 3x3 Jacobi eigendecomposition for real-time 3D PCA subspace simulation.
 */
export function computePCA3D(points: Point3D[], standardize = false): PCAResult3D {
  const n = points.length;
  if (n < 3) {
    return {
      n,
      mean: [0, 0, 0],
      eigenvalues: [1, 0, 0],
      eigenvectors: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
      explainedRatio: [1, 0, 0],
      cumulativeRatio: [1, 1, 1],
      centeredPoints: points.map((p) => ({ ...p })),
      projected2DPlane: points.map((p) => ({ ...p, z1: p.x, z2: p.y, residual: 0 })),
    };
  }

  let mx = 0, my = 0, mz = 0;
  for (const p of points) {
    mx += p.x;
    my += p.y;
    mz += p.z;
  }
  mx /= n;
  my /= n;
  mz /= n;

  let vx = 0, vy = 0, vz = 0;
  for (const p of points) {
    vx += (p.x - mx) ** 2;
    vy += (p.y - my) ** 2;
    vz += (p.z - mz) ** 2;
  }
  const sx = standardize ? Math.sqrt(vx / (n - 1)) || 1 : 1;
  const sy = standardize ? Math.sqrt(vy / (n - 1)) || 1 : 1;
  const sz = standardize ? Math.sqrt(vz / (n - 1)) || 1 : 1;

  const centered = points.map((p) => ({
    id: p.id,
    x: (p.x - mx) / sx,
    y: (p.y - my) / sy,
    z: (p.z - mz) / sz,
    cluster: p.cluster,
  }));

  const A = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const p of centered) {
    const arr = [p.x, p.y, p.z];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        A[r][c] += arr[r] * arr[c];
      }
    }
  }
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      A[r][c] /= n - 1;
    }
  }

  // Jacobi rotations on 3x3 symmetric matrix
  const V = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let iter = 0; iter < 30; iter++) {
    let p = 0, q = 1;
    let maxVal = Math.abs(A[0][1]);
    if (Math.abs(A[0][2]) > maxVal) {
      p = 0; q = 2; maxVal = Math.abs(A[0][2]);
    }
    if (Math.abs(A[1][2]) > maxVal) {
      p = 1; q = 2; maxVal = Math.abs(A[1][2]);
    }
    if (maxVal < 1e-10) break;

    const app = A[p][p];
    const aqq = A[q][q];
    const apq = A[p][q];
    const phi = 0.5 * Math.atan2(2 * apq, aqq - app);
    const c = Math.cos(phi);
    const s = Math.sin(phi);

    for (let k = 0; k < 3; k++) {
      if (k !== p && k !== q) {
        const akp = A[k][p];
        const akq = A[k][q];
        A[k][p] = A[p][k] = c * akp - s * akq;
        A[k][q] = A[q][k] = s * akp + c * akq;
      }
    }
    A[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
    A[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
    A[p][q] = A[q][p] = 0;

    for (let k = 0; k < 3; k++) {
      const vkp = V[k][p];
      const vkq = V[k][q];
      V[k][p] = c * vkp - s * vkq;
      V[k][q] = s * vkp + c * vkq;
    }
  }

  const pairs = [0, 1, 2].map((i) => ({
    val: Math.max(0, A[i][i]),
    vec: [V[0][i], V[1][i], V[2][i]] as [number, number, number],
  }));
  pairs.sort((a, b) => b.val - a.val);

  const l1 = pairs[0].val;
  const l2 = pairs[1].val;
  const l3 = pairs[2].val;
  const tot = l1 + l2 + l3 || 1;
  const r1 = l1 / tot;
  const r2 = l2 / tot;
  const r3 = l3 / tot;

  const v1 = pairs[0].vec;
  const v2 = pairs[1].vec;
  const v3 = pairs[2].vec;

  const projected2DPlane = centered.map((p) => {
    const z1 = p.x * v1[0] + p.y * v1[1] + p.z * v1[2];
    const z2 = p.x * v2[0] + p.y * v2[1] + p.z * v2[2];
    const px = z1 * v1[0] + z2 * v2[0];
    const py = z1 * v1[1] + z2 * v2[1];
    const pz = z1 * v1[2] + z2 * v2[2];
    const residual = Math.hypot(p.x - px, p.y - py, p.z - pz);
    return { id: p.id, x: px, y: py, z: pz, z1, z2, residual };
  });

  return {
    n,
    mean: [mx, my, mz],
    eigenvalues: [l1, l2, l3],
    eigenvectors: [v1, v2, v3],
    explainedRatio: [r1, r2, r3],
    cumulativeRatio: [r1, r1 + r2, 1],
    centeredPoints: centered,
    projected2DPlane,
  };
}
