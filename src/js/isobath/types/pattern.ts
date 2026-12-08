export type DynamicsMode = 'live' | 'static';

export type AspectRatioKey = 'free' | '1:1' | 'a4-portrait' | 'a4-landscape' | '16:9';

export interface PatternConfig {
  // Seed & Dynamik
  seed: string;
  mode: DynamicsMode;
  flowSpeed: number; // 0.1 - 2.0
  mouseInteraction: boolean;
  rippleStrength: number; // 0.1 - 1.5

  // Wasser-Topografie
  contourCount: number; // 8 - 44
  scale: number; // 0.8 - 4.5
  flowAngle: number; // 0 - 360 deg
  anisotropy: number; // 1.0 - 4.0
  turbulence: number; // 0.0 - 2.2
  swellMix: number; // 0.0 - 1.0

  // Tusche & Handzeichnung
  strokeWidth: number; // 0.35 - 2.2
  indexEvery: number; // 0 (off) or 3 - 7
  indexWeight: number; // 1.2 - 3.2 multiplier
  wobbleAmount: number; // 0.0 - 3.5 px
  wobbleFrequency: number; // 0.4 - 2.5
  smoothingPasses: number; // 0 - 3 Chaikin passes
  inkBreaks: number; // 0.0 - 0.35

  // Blattformat
  aspectRatio: AspectRatioKey;
  showFrame: boolean;
}

export interface WaterRipple {
  /** Normalized coordinates [0, 1] relative to sheet width/height */
  x: number;
  y: number;
  birthTime: number;
  amplitude: number;
  wavelength: number;
  speed: number;
  decay: number;
  kind: 'click' | 'wake';
}

export interface Point2D {
  x: number;
  y: number;
}

export interface ContourPolyline {
  points: Point2D[];
  closed: boolean;
  levelIndex: number;
  levelValue: number;
  isIndex: boolean;
}

export interface CuratedPreset {
  id: string;
  name: string;
  description: string;
  character: string;
  config: PatternConfig;
}

export interface AspectRatioSpec {
  key: AspectRatioKey;
  label: string;
  shortLabel: string;
  ratio: number | null;
  exportWidth: number;
  exportHeight: number;
  physicalMm?: { width: number; height: number };
}
