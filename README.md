# PCA Visual Lab — Interactive Principal Component Analysis Simulator

An interactive, web-based educational simulation platform for **Principal Component Analysis (PCA)**, inspired by the step-by-step animated learning mechanics of [*Designed to Scale*](https://designed-to-scale.vercel.app) and [*Byte-Sized Algorithms*](https://byte-sized-algorithms.vercel.app/#/big-o/1).

Built with **React 19**, **TypeScript**, **Vite**, and **Tailwind CSS**, featuring a zero-dependency linear algebra engine (`src/math/pca.ts`) that computes real-time covariance matrices, closed-form 2D eigendecompositions, 3D Jacobi eigensolvers, orthogonal projections, and reconstruction errors directly in the browser.

---

## Key Features

### 1. Guided Walkthrough (6 Interactive Modules)
Step-by-step animated simulations with **Play/Pause**, **Step Back/Forward**, **Playback Speed (`0.5x`–`2x`)**, clickable step pills, and keyboard shortcuts (`Space`, `←`, `→`):
- **01 · Feature Redundancy & Intuition:** Observe correlated features, anchor the centroid $\mu$, discover orthogonal principal axes, and animate 2D $\rightarrow$ 1D compression.
- **02 · Centering & Z-Score Scaling:** Contrast unscaled unit bias against mean-centering and Z-score standardization.
- **03 · Covariance Matrix & Ellipse Geometry:** Inspect live $\Sigma$ entries alongside $1\sigma$ and $2\sigma$ covariance ellipses.
- **04 · Variance Maximization & Eigenvectors:** Drag a candidate probe axis $u(\theta)$ across $[0^\circ, 180^\circ]$ and watch the live $u(\theta)^T \Sigma u(\theta)$ curve peak exactly at $\lambda_1$ along $v_1$.
- **05 · Projection & Reconstruction Error:** Visualize orthogonal residual drops and verify the Variance–Error Conservation Law ($\lambda_1 + \lambda_2 = \text{Retained Var} + \text{MSE}$), plus isotropic failure cases.
- **06 · 3D $\rightarrow$ 2D Subspace & Scree Plot:** Orbit an interactive 3D point cloud, inspect the $(v_1, v_2)$ principal plane with orthogonal residuals, and analyze explained variance on a live Scree Plot.

### 2. Interactive PCA Sandbox
- **Click-to-Add, Drag-to-Move, and `Shift + Click` to Delete** points directly on the 2D plane.
- Switch between distribution presets (**Correlated**, **Unscaled Units**, **Two Clusters**, **Isotropic Circle**).
- Adjust **Sample Count ($N$)**, **Cloud Orientation ($\theta$)**, and **Orthogonal Noise ($\sigma$)** dynamically.
- Toggle individual layers: Z-score standardization, mean centering, $1\sigma/2\sigma$ covariance ellipses, eigenvectors, orthogonal residuals, 1D collapse, and the angle probe explorer.

### 3. Practice Lab
- 6 interactive conceptual and quantitative PCA challenges covering variance retention, scale sensitivity, spectral theorem orthogonality, reconstruction MSE duality, non-linear limits, and SVD connections with instant explanations.

---

## Project Architecture

```text
pca-simulation-lab/
├── index.html                  # App entry & fonts (Inter + JetBrains Mono)
├── vite.config.ts              # Vite + React + Tailwind v4 configuration
├── package.json
└── src/
    ├── App.tsx                 # Main layout, mode switcher, state & keyboard shortcuts
    ├── index.css               # Tailwind v4 & dark IDE theme styles
    ├── math/
    │   └── pca.ts              # 2D & 3D PCA engine (covariance, Jacobi eigensolver, PRNG presets)
    ├── data/
    │   └── lessons.ts          # 6-module curriculum definitions & Practice Lab questions
    └── components/
        ├── Canvas2D.tsx        # Animated 2D SVG simulation stage (drag/add, ellipses, residuals)
        ├── Canvas3D.tsx        # Interactive 3D orbitable SVG point cloud & 2D principal plane
        ├── MathInspector.tsx   # Live matrices, variance conservation meter, angle curve, scree plot
        ├── PlaybackBar.tsx     # Step-by-step Play/Pause/Prev/Next/Speed transport bar
        └── PracticeTab.tsx     # Interactive quiz & concept verification lab
```

---

## Local Setup & Development

### Prerequisites
- **Node.js** `>= 20.x` (tested on `v25.7.0`)
- **npm** `>= 10.x`

### Installation & Run
```bash
# 1. Clone the repository
git clone https://github.com/Wahid7399/pca-simulation-lab.git
cd pca-simulation-lab

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
```

### Production Build & Lint
```bash
npm run build
npm run lint
```

---

## Author
**Muhammad Wahid** (`MSDS26001`) · GitHub: [@Wahid7399](https://github.com/Wahid7399)
