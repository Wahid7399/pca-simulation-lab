import type { DatasetPreset } from '../math/pca';

export interface SimVisualConfig {
  showMean: boolean;
  centerData: boolean;
  standardize: boolean;
  showEllipse: boolean;
  showEigenvectors: boolean;
  showAngleProbe: boolean;
  showProjections: boolean;
  collapseTo1D: boolean;
  show3DView?: boolean;
  highlightPreset?: DatasetPreset;
}

export interface SimulationStep {
  id: string;
  title: string;
  tag: string;
  summary: string;
  formula?: string;
  takeaway: string;
  visual: SimVisualConfig;
}

export interface CurriculumModule {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  duration: string;
  preset: DatasetPreset;
  steps: SimulationStep[];
}

export const CURRICULUM_MODULES: CurriculumModule[] = [
  {
    id: 'intuition',
    number: '01',
    title: 'Feature Redundancy & Intuition',
    subtitle: 'Why correlated features collapse cleanly onto fewer axes',
    duration: '3 min',
    preset: 'correlated',
    steps: [
      {
        id: 'int-1',
        title: 'Raw 2D Feature Space',
        tag: 'Observe',
        summary:
          'Consider a dataset measured along two original coordinates (x₁, x₂). Notice how the points form an elongated diagonal band rather than filling the whole plane.',
        formula: 'X ∈ ℝⁿˣ²   where   x₁ ≈ α·x₂ + ε',
        takeaway: 'When features co-vary strongly, knowing x₁ already predicts most of x₂—meaning 2 coordinates carry nearly 1D of real signal.',
        visual: {
          showMean: false,
          centerData: false,
          standardize: false,
          showEllipse: false,
          showEigenvectors: false,
          showAngleProbe: false,
          showProjections: false,
          collapseTo1D: false,
        },
      },
      {
        id: 'int-2',
        title: 'Locating the Data Centroid',
        tag: 'Anchor',
        summary:
          'Before rotating coordinates, PCA locates the sample mean vector μ = (μ₁, μ₂), shown by the amber crosshair. Notice the cloud is shifted away from the origin (0, 0).',
        formula: 'μ = (1/n) ∑ᵢ xᵢ',
        takeaway: 'Every principal axis must pass through the centroid μ so the new basis captures spread around the data center, not offset from origin.',
        visual: {
          showMean: true,
          centerData: false,
          standardize: false,
          showEllipse: false,
          showEigenvectors: false,
          showAngleProbe: false,
          showProjections: false,
          collapseTo1D: false,
        },
      },
      {
        id: 'int-3',
        title: 'Discovering Orthogonal Principal Axes',
        tag: 'Basis',
        summary:
          'PCA finds two perpendicular unit vectors: PC1 (cyan) pointing along the direction of maximum spread, and PC2 (emerald) capturing the remaining orthogonal variation.',
        formula: 'PC1 ⊥ PC2   with   ‖v₁‖ = ‖v₂‖ = 1',
        takeaway: 'PCA does not discard features blindly—it rotates the coordinate frame into uncorrelated directions sorted by information content.',
        visual: {
          showMean: true,
          centerData: false,
          standardize: false,
          showEllipse: true,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: false,
          collapseTo1D: false,
        },
      },
      {
        id: 'int-4',
        title: 'Compressing 2D → 1D via PC1',
        tag: 'Compress',
        summary:
          'Dropping PC2 projects every point orthogonally onto PC1 (rose dashed residuals). Almost all signal variance stays intact along a single 1D coordinate z₁!',
        formula: 'z₁ = (x − μ)ᵀ v₁   (50% fewer dimensions)',
        takeaway: 'Dimensionality reduction trades tiny orthogonal residuals for huge storage, denoising, and visualization gains.',
        visual: {
          showMean: true,
          centerData: false,
          standardize: false,
          showEllipse: false,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: true,
          collapseTo1D: true,
        },
      },
    ],
  },
  {
    id: 'centering',
    number: '02',
    title: 'Centering & Z-Score Scaling',
    subtitle: 'Why mean-subtraction and unit-variance scaling prevent scale bias',
    duration: '3 min',
    preset: 'unscaled',
    steps: [
      {
        id: 'cen-1',
        title: 'Unscaled Features (Units Mismatch)',
        tag: 'Trap',
        summary:
          'Suppose x₁ is House Area (wide spread) and x₂ is Bedrooms (tiny numeric range). Without scaling, variance along x₁ dominates numerically even if both are equally informative.',
        formula: 'Var(x₁) ≫ Var(x₂)   purely due to units',
        takeaway: 'Covariance-based PCA is NOT scale-invariant. Features measured in millimeters vs. kilometers will hijack PC1.',
        visual: {
          showMean: true,
          centerData: false,
          standardize: false,
          showEllipse: true,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: false,
          collapseTo1D: false,
        },
      },
      {
        id: 'cen-2',
        title: 'Step 1: Mean Centering',
        tag: 'Translate',
        summary:
          'Subtracting μ shifts the entire cloud so its centroid sits exactly at (0, 0). Relative distances and angles between all points stay completely unchanged.',
        formula: 'X_centered = X − 1·μᵀ',
        takeaway: 'Centering simplifies the covariance formula to Σ = (1/(n−1)) X_centeredᵀ X_centered.',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: true,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: false,
          collapseTo1D: false,
        },
      },
      {
        id: 'cen-3',
        title: 'Step 2: Z-Score Standardization',
        tag: 'Normalize',
        summary:
          'Dividing each centered feature by its standard deviation σⱼ equalizes both axes to unit variance (σ₁ = σ₂ = 1). Watch PC1 immediately tilt toward the true 45° diagonal correlation!',
        formula: 'X_std[:, j] = (X[:, j] − μⱼ) / σⱼ',
        takeaway: 'Standardizing turns the covariance matrix into the Pearson correlation matrix—essential whenever feature units differ.',
        visual: {
          showMean: true,
          centerData: true,
          standardize: true,
          showEllipse: true,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: false,
          collapseTo1D: false,
        },
      },
    ],
  },
  {
    id: 'covariance',
    number: '03',
    title: 'Covariance Matrix & Ellipse Geometry',
    subtitle: 'How Σ encodes variance along axes and correlation across features',
    duration: '4 min',
    preset: 'correlated',
    steps: [
      {
        id: 'cov-1',
        title: 'Centered Cloud Around Origin',
        tag: 'Setup',
        summary:
          'With mean-centered coordinates (x₁, x₂), diagonal elements Σ₁₁ and Σ₂₂ measure vertical and horizontal spread separately.',
        formula: 'Σ₁₁ = Var(x₁),   Σ₂₂ = Var(x₂)',
        takeaway: 'Individual feature variances tell us axis-aligned spread, but cannot see diagonal tilt.',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: false,
          showEigenvectors: false,
          showAngleProbe: false,
          showProjections: false,
          collapseTo1D: false,
        },
      },
      {
        id: 'cov-2',
        title: 'Off-Diagonal Covariance Σ₁₂',
        tag: 'Coupling',
        summary:
          'The off-diagonal entry Σ₁₂ = (1/(n−1)) ∑ x₁x₂ measures joint co-movement. When positive, points cluster in Quadrants I & III, tilting the 1σ and 2σ covariance ellipses.',
        formula: 'Σ = [[Σ₁₁, Σ₁₂], [Σ₁₂, Σ₂₂]]   (symmetric PSD)',
        takeaway: 'Because Σ is symmetric and positive semi-definite, all its eigenvalues are real & non-negative, and its eigenvectors are strictly orthogonal!',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: true,
          showEigenvectors: false,
          showProjections: false,
          showAngleProbe: false,
          collapseTo1D: false,
        },
      },
      {
        id: 'cov-3',
        title: 'Diagonalizing Σ into Principal Axes',
        tag: 'Factorize',
        summary:
          'Spectral decomposition Σ = V Λ Vᵀ rotates the tilted covariance ellipse into the clean eigenvector basis where off-diagonal covariance becomes exactly zero!',
        formula: 'Cov(Z) = Vᵀ Σ V = diag(λ₁, λ₂)',
        takeaway: 'In the PC basis (z₁, z₂), features are 100% linearly uncorrelated—the covariance ellipse aligns directly with the new axes.',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: true,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: false,
          collapseTo1D: false,
        },
      },
    ],
  },
  {
    id: 'eigenvectors',
    number: '04',
    title: 'Variance Maximization & Eigenvectors',
    subtitle: 'Interactive angle sweep proving PC1 maximizes projected variance',
    duration: '4 min',
    preset: 'correlated',
    steps: [
      {
        id: 'eig-1',
        title: 'Projecting onto a Candidate Unit Axis u(θ)',
        tag: 'Explore',
        summary:
          'Imagine rotating a candidate line u(θ) = (cos θ, sin θ) through the centered data. Drag the θ angle slider in the inspector to watch projected points move along the purple probe axis!',
        formula: 'Var(X u(θ)) = u(θ)ᵀ Σ u(θ)',
        takeaway: 'Every candidate angle θ gives a different 1D projection spread—some preserve signal, others squash points together.',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: true,
          showEigenvectors: false,
          showAngleProbe: true,
          showProjections: false,
          collapseTo1D: false,
        },
      },
      {
        id: 'eig-2',
        title: 'Rayleigh Quotient Peak = λ₁ along v₁',
        tag: 'Optimize',
        summary:
          'Using Lagrange multipliers to maximize uᵀΣu subject to uᵀu = 1 yields the eigenvalue equation Σv = λv. Watch the Variance vs. θ curve peak precisely at v₁ (PC1) and bottom out at v₂ (PC2)!',
        formula: 'max_{‖u‖=1} uᵀ Σ u  ⇒  Σ v₁ = λ₁ v₁',
        takeaway: 'Maximum projected variance and the top eigenvector of Σ are mathematically the exact same direction!',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: true,
          showEigenvectors: true,
          showAngleProbe: true,
          showProjections: false,
          collapseTo1D: false,
        },
      },
      {
        id: 'eig-3',
        title: 'Two-Cluster Separation View',
        tag: 'Insight',
        summary:
          'On multi-cluster data, maximizing global variance automatically aligns PC1 with the axis separating the two cluster centroids—making PCA a powerful unsupervised feature extractor.',
        formula: 'λ₁ = Var(z₁)   |   λ₂ = Var(z₂)',
        takeaway: 'High variance often—but not always—aligns with class separation (one key difference vs. supervised LDA).',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: true,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: true,
          collapseTo1D: false,
          highlightPreset: 'clusters',
        },
      },
    ],
  },
  {
    id: 'projection',
    number: '05',
    title: 'Projection & Reconstruction Error',
    subtitle: 'Minimum squared error duality: Max Variance = Min Residual Loss',
    duration: '4 min',
    preset: 'correlated',
    steps: [
      {
        id: 'prj-1',
        title: 'Orthogonal Drops onto PC1',
        tag: 'Project',
        summary:
          'To compress from 2D to 1D, each centered point xᵢ is projected orthogonally onto v₁, giving scalar score z₁ᵢ = xᵢᵀv₁ and 2D reconstruction x̂ᵢ = z₁ᵢ v₁.',
        formula: 'Z = X_c Wₖ   and   X̂ = Z Wₖᵀ',
        takeaway: 'Rose dashed segments show the orthogonal error vectors eᵢ = xᵢ − x̂ᵢ discarded by compression.',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: false,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: true,
          collapseTo1D: false,
        },
      },
      {
        id: 'prj-2',
        title: 'Variance–Error Conservation (Pythagoras)',
        tag: 'Duality',
        summary:
          'By the Pythagorean theorem across all orthogonal projections: Total Variance = Retained Variance (λ₁) + Mean Squared Reconstruction Error (λ₂).',
        formula: 'λ₁ + λ₂ = (1/(n−1)) ∑ ‖x̂ᵢ‖² + (1/(n−1)) ∑ ‖xᵢ − x̂ᵢ‖²',
        takeaway: 'Maximizing retained variance λ₁ simultaneously minimizes the L2 reconstruction error λ₂!',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: true,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: true,
          collapseTo1D: true,
        },
      },
      {
        id: 'prj-3',
        title: 'Failure Case: Circular / Isotropic Data',
        tag: 'Limit',
        summary:
          'When data forms an isotropic circle (λ₁ ≈ λ₂), compressing to 1D discards ~50% of total variance! PCA works best when eigenvalues decay sharply.',
        formula: 'λ₁ ≈ λ₂  ⇒  No dominant low-rank subspace',
        takeaway: 'Always inspect the explained variance ratio before compressing—blindly setting k=1 on isotropic clouds destroys half the information.',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: true,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: true,
          collapseTo1D: false,
          highlightPreset: 'circular',
        },
      },
    ],
  },
  {
    id: 'subspace3d',
    number: '06',
    title: '3D → 2D Subspace & Scree Plot',
    subtitle: 'Interactive 3D orbit simulation & selecting k via cumulative variance',
    duration: '4 min',
    preset: 'correlated',
    steps: [
      {
        id: '3d-1',
        title: '3D Point Cloud & Principal Triad (v₁, v₂, v₃)',
        tag: '3D Space',
        summary:
          'Drag the 3D canvas to orbit around a 3D point cloud! Most points lie near a tilted 2D pancake plane spanned by PC1 (cyan) and PC2 (emerald), while PC3 (rose) captures thin thickness noise.',
        formula: 'Σ ∈ ℝ³ˣ³  ⇒  λ₁ ≥ λ₂ ≥ λ₃ ≥ 0',
        takeaway: 'Even in higher dimensions, the eigenvectors of Σ form a mutually perpendicular 3D coordinate frame.',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: false,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: false,
          collapseTo1D: false,
          show3DView: true,
        },
      },
      {
        id: '3d-2',
        title: 'Projecting onto the 2D Principal Plane',
        tag: 'Subspace',
        summary:
          'Projecting onto span(v₁, v₂) drops only the tiny PC3 residuals onto the translucent plane. Check the Scree Plot to verify that PC1 + PC2 retain over 90% of total variance!',
        formula: 'Cumulative Variance(k=2) = (λ₁ + λ₂) / (λ₁ + λ₂ + λ₃)',
        takeaway: 'In practice, data scientists choose k using the Scree Plot elbow or a cumulative explained variance threshold (e.g., ≥ 95%).',
        visual: {
          showMean: true,
          centerData: true,
          standardize: false,
          showEllipse: false,
          showEigenvectors: true,
          showAngleProbe: false,
          showProjections: true,
          collapseTo1D: false,
          show3DView: true,
        },
      },
    ],
  },
];

export interface PracticeQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'q1',
    topic: 'Eigenvalues & Variance',
    question:
      'Suppose a 3-feature dataset yields covariance eigenvalues λ₁ = 4.5, λ₂ = 1.2, and λ₃ = 0.3. What percentage of total variance is retained if we reduce from 3D to 2D?',
    options: ['75.0%', '90.0%', '95.0%', '85.5%'],
    correctIndex: 2,
    explanation:
      'Total variance = 4.5 + 1.2 + 0.3 = 6.0. Retaining the top 2 components preserves (4.5 + 1.2) / 6.0 = 5.7 / 6.0 = 95.0% of total variance.',
  },
  {
    id: 'q2',
    topic: 'Standardization',
    question:
      'Feature A is Annual Income (USD, range 20,000–200,000) and Feature B is Age (years, range 18–80). What happens if you run covariance PCA without Z-score standardization?',
    options: [
      'PC1 will almost exclusively align with Annual Income due to scale dominance.',
      'PC1 and PC2 will be non-orthogonal.',
      'The reconstruction error will become negative.',
      'PCA automatically normalizes units internally.',
    ],
    correctIndex: 0,
    explanation:
      'Because Income has variance orders of magnitude larger than Age, raw covariance PCA maximizes squared units and aligns PC1 nearly 100% with Income unless standardized first.',
  },
  {
    id: 'q3',
    topic: 'Orthogonality',
    question:
      'Why are principal components v₁, v₂, ..., vₚ guaranteed to be mutually orthogonal (vᵢᵀ vⱼ = 0 for i ≠ j)?',
    options: [
      'Because the data points are normally distributed.',
      'Because the sample covariance matrix Σ is real and symmetric.',
      'Because mean centering forces perpendicularity.',
      'Because eigenvalues are always strictly positive integers.',
    ],
    correctIndex: 1,
    explanation:
      'By the Spectral Theorem, any real symmetric matrix (including Σ = (1/(n−1)) X_cᵀ X_c) has real eigenvalues and admits an orthonormal basis of eigenvectors.',
  },
  {
    id: 'q4',
    topic: 'Duality & Reconstruction',
    question:
      'In 2D PCA with total variance λ₁ + λ₂ = 5.0, if PC1 explains 84% of the variance, what is the Mean Squared Reconstruction Error when projecting centered points onto PC1?',
    options: ['4.20', '0.16', '0.80', '2.50'],
    correctIndex: 2,
    explanation:
      'By variance–error conservation, Total Variance = λ₁ + λ₂. Retained variance λ₁ = 0.84 × 5.0 = 4.20, so the discarded orthogonal variance (MSE) is λ₂ = 5.0 − 4.20 = 0.80.',
  },
  {
    id: 'q5',
    topic: 'Linearity & Limitations',
    question:
      'When does standard linear PCA struggle most to compress a dataset down to 1 dimension?',
    options: [
      'When features are strongly negatively correlated (r = −0.96).',
      'When points form an isotropic circle or spiral manifold (λ₁ ≈ λ₂).',
      'When data is shifted far from the origin before centering.',
      'When sample size n exceeds the number of features d.',
    ],
    correctIndex: 1,
    explanation:
      'Standard PCA only finds linear orthogonal projections. Isotropic circular clouds have equal spread in every direction (λ₁ ≈ λ₂), and curved spirals cannot be unwrapped linearly (requiring Kernel PCA or t-SNE/UMAP).',
  },
  {
    id: 'q6',
    topic: 'SVD Connection',
    question:
      'How does Singular Value Decomposition X_c = U S Vᵀ relate singular values sₖ to covariance eigenvalues λₖ?',
    options: [
      'λₖ = sₖ',
      'λₖ = sₖ² / (n − 1)',
      'λₖ = √sₖ / n',
      'λₖ = (n − 1) / sₖ',
    ],
    correctIndex: 1,
    explanation:
      'Since Σ = (1/(n−1)) X_cᵀ X_c = V (S² / (n−1)) Vᵀ, the right singular vectors V are the principal axes and λₖ = sₖ² / (n−1).',
  },
];
