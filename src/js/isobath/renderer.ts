import { ContourPolyline, PatternConfig, Point2D, WaterRipple } from './types/pattern';
import { extractWaterContours } from './contours';
import { ASPECT_RATIOS, evaluateHydrographicField } from './hydrography';

const FRAME_INSET_RATIO = 0.045;

export type IsobathThemeMode = 'light' | 'dark';

export interface IsobathThemeOptions {
  mode?: IsobathThemeMode;
  background?: string;
  minorStroke?: string;
  indexStroke?: string;
  frameStroke?: string;
  captionColor?: string;
}

export interface ResolvedIsobathTheme {
  background: string;
  minorStroke: string;
  indexStroke: string;
  frameStroke: string;
  captionColor: string;
}

export const ISOBATH_THEMES: Record<IsobathThemeMode, ResolvedIsobathTheme> = {
  light: {
    background: '#f0f0ed',
    minorStroke: '#888888',
    indexStroke: '#000000',
    frameStroke: '#000000',
    captionColor: '#000000',
  },
  dark: {
    background: '#000000',
    minorStroke: '#2a2a2a',
    indexStroke: '#4a4a4a',
    frameStroke: '#4a4a4a',
    captionColor: '#888888',
  },
};

export function resolveIsobathTheme(
  theme?: IsobathThemeMode | IsobathThemeOptions
): ResolvedIsobathTheme {
  if (!theme) {
    return ISOBATH_THEMES.light;
  }
  if (typeof theme === 'string') {
    return ISOBATH_THEMES[theme];
  }
  const base = ISOBATH_THEMES[theme.mode ?? 'light'];
  return {
    background: theme.background ?? base.background,
    minorStroke: theme.minorStroke ?? base.minorStroke,
    indexStroke: theme.indexStroke ?? base.indexStroke,
    frameStroke: theme.frameStroke ?? base.frameStroke,
    captionColor: theme.captionColor ?? base.captionColor,
  };
}

function tracePolylineCanvas(ctx: CanvasRenderingContext2D, pts: Point2D[], closed: boolean): void {
  const n = pts.length;
  if (n < 2) return;
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < n; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  if (closed) {
    ctx.closePath();
  }
}

/**
 * Renders monochrome Plan-Sheet topographic water contours to a Canvas2D context.
 */
export function renderContoursToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  contours: ContourPolyline[],
  config: PatternConfig,
  theme?: IsobathThemeMode | IsobathThemeOptions
): void {
  const palette = resolveIsobathTheme(theme);

  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, width, height);

  const margin = config.showFrame ? Math.round(Math.min(width, height) * FRAME_INSET_RATIO) : 0;
  const bottomExtra = config.showFrame ? Math.round(Math.max(20, margin * 0.65)) : 0;

  ctx.save();
  if (config.showFrame) {
    ctx.beginPath();
    ctx.rect(margin, margin, width - margin * 2, height - margin * 2 - bottomExtra);
    ctx.clip();
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.strokeStyle = palette.minorStroke;
  ctx.lineWidth = config.strokeWidth;
  for (let i = 0; i < contours.length; i++) {
    const c = contours[i];
    if (!c.isIndex) {
      tracePolylineCanvas(ctx, c.points, c.closed);
    }
  }
  ctx.stroke();

  if (config.indexEvery > 0) {
    ctx.beginPath();
    ctx.strokeStyle = palette.indexStroke;
    ctx.lineWidth = config.strokeWidth * config.indexWeight;
    for (let i = 0; i < contours.length; i++) {
      const c = contours[i];
      if (c.isIndex) {
        tracePolylineCanvas(ctx, c.points, c.closed);
      }
    }
    ctx.stroke();
  }

  ctx.restore();

  if (config.showFrame) {
    const boxW = width - margin * 2;
    const boxH = height - margin * 2 - bottomExtra;

    ctx.save();
    ctx.strokeStyle = palette.frameStroke;
    ctx.lineWidth = Math.max(1, config.strokeWidth * 1.15);
    ctx.strokeRect(margin + 0.5, margin + 0.5, boxW - 1, boxH - 1);

    const tick = 5;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    const midX = margin + boxW * 0.5;
    const midY = margin + boxH * 0.5;
    ctx.moveTo(midX, margin);
    ctx.lineTo(midX, margin - tick);
    ctx.moveTo(midX, margin + boxH);
    ctx.lineTo(midX, margin + boxH + tick);
    ctx.moveTo(margin, midY);
    ctx.lineTo(margin - tick, midY);
    ctx.moveTo(margin + boxW, midY);
    ctx.lineTo(margin + boxW + tick, midY);
    ctx.stroke();

    const fontSize = Math.max(9, Math.min(11, Math.round(width * 0.011)));
    ctx.fillStyle = palette.captionColor;
    ctx.font = `400 ${fontSize}px "Fira Code", monospace`;
    ctx.textBaseline = 'top';
    const captionY = margin + boxH + Math.round(bottomExtra * 0.34);
    ctx.textAlign = 'left';
    ctx.fillText(`ISOBATH  ·  SEED ${config.seed}`, margin, captionY);
    ctx.textAlign = 'right';
    ctx.fillText(
      `${config.contourCount} KONTUREN  ·  ${Math.round(config.flowAngle)}°`,
      margin + boxW,
      captionY
    );
    ctx.restore();
  }
}

function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

function polylineToSvgPath(pts: Point2D[], closed: boolean): string {
  if (pts.length < 2) return '';
  let d = `M${fmt(pts[0].x)} ${fmt(pts[0].y)}`;
  for (let i = 1; i < pts.length; i++) {
    d += `L${fmt(pts[i].x)} ${fmt(pts[i].y)}`;
  }
  if (closed) d += 'Z';
  return d;
}

/**
 * Generates a high-precision, plotter-ready monochrome SVG string using the
 * exact hydrography & hand-drawn ink contour pipeline.
 */
export function buildPlotterSvg(
  config: PatternConfig,
  time: number,
  ripples: WaterRipple[],
  viewportAspect?: number,
  theme?: IsobathThemeMode | IsobathThemeOptions
): { svg: string; pathCount: number; width: number; height: number } {
  const palette = resolveIsobathTheme(theme);
  const spec = ASPECT_RATIOS[config.aspectRatio];
  let width = spec.exportWidth;
  let height = spec.exportHeight;
  if (config.aspectRatio === 'free' && viewportAspect && viewportAspect > 0.2 && viewportAspect < 5) {
    height = 1000;
    width = Math.round(height * viewportAspect);
  }

  const aspect = width / height;
  const maxDim = 185;
  const cols = aspect >= 1 ? maxDim : Math.max(90, Math.round(maxDim * aspect));
  const rows = aspect >= 1 ? Math.max(90, Math.round(maxDim / aspect)) : maxDim;

  const field = evaluateHydrographicField(config, cols, rows, aspect, time, ripples);
  const contours = extractWaterContours(field, width, height, config);

  const margin = config.showFrame ? Math.round(Math.min(width, height) * FRAME_INSET_RATIO) : 0;
  const bottomExtra = config.showFrame ? Math.round(Math.max(24, margin * 0.65)) : 0;
  const boxW = width - margin * 2;
  const boxH = height - margin * 2 - bottomExtra;

  const minorPaths: string[] = [];
  const indexPaths: string[] = [];

  for (let i = 0; i < contours.length; i++) {
    const c = contours[i];
    const d = polylineToSvgPath(c.points, c.closed);
    if (!d) continue;
    if (c.isIndex) {
      indexPaths.push(`    <path d="${d}" />`);
    } else {
      minorPaths.push(`    <path d="${d}" />`);
    }
  }

  const widthAttr = spec.physicalMm ? `${spec.physicalMm.width}mm` : `${width}px`;
  const heightAttr = spec.physicalMm ? `${spec.physicalMm.height}mm` : `${height}px`;
  const clipAttr = config.showFrame ? ` clip-path="url(#plate-clip)"` : '';

  const clipDef = config.showFrame
    ? `  <defs>\n    <clipPath id="plate-clip">\n      <rect x="${margin}" y="${margin}" width="${boxW}" height="${boxH}" />\n    </clipPath>\n  </defs>\n`
    : '';

  const safeSeed = config.seed.replace(/[<>&"]/g, '');
  const frameGroup = config.showFrame
    ? `  <g id="cartographic-frame" fill="none" stroke="${palette.frameStroke}" stroke-width="${fmt(Math.max(1, config.strokeWidth * 1.15))}">\n` +
      `    <rect x="${margin}" y="${margin}" width="${boxW}" height="${boxH}" />\n` +
      `    <line x1="${fmt(margin + boxW * 0.5)}" y1="${margin}" x2="${fmt(margin + boxW * 0.5)}" y2="${margin - 6}" stroke-width="0.85" />\n` +
      `    <line x1="${fmt(margin + boxW * 0.5)}" y1="${margin + boxH}" x2="${fmt(margin + boxW * 0.5)}" y2="${margin + boxH + 6}" stroke-width="0.85" />\n` +
      `    <line x1="${margin}" y1="${fmt(margin + boxH * 0.5)}" x2="${margin - 6}" y2="${fmt(margin + boxH * 0.5)}" stroke-width="0.85" />\n` +
      `    <line x1="${margin + boxW}" y1="${fmt(margin + boxH * 0.5)}" x2="${margin + boxW + 6}" y2="${fmt(margin + boxH * 0.5)}" stroke-width="0.85" />\n` +
      `    <text x="${margin}" y="${margin + boxH + Math.round(bottomExtra * 0.65)}" fill="${palette.captionColor}" stroke="none" font-family="Fira Code, monospace" font-size="11">ISOBATH · SEED ${safeSeed}</text>\n` +
      `    <text x="${margin + boxW}" y="${margin + boxH + Math.round(bottomExtra * 0.65)}" fill="${palette.captionColor}" stroke="none" text-anchor="end" font-family="Fira Code, monospace" font-size="11">${config.contourCount} KONTUREN · ${Math.round(config.flowAngle)}°</text>\n` +
      `  </g>\n`
    : '';

  const indexGroup =
    indexPaths.length > 0
      ? `  <g id="index-contours"${clipAttr} fill="none" stroke="${palette.indexStroke}" stroke-width="${fmt(
          config.strokeWidth * config.indexWeight
        )}" stroke-linecap="round" stroke-linejoin="round">\n${indexPaths.join('\n')}\n  </g>\n`
      : '';

  const svg =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${widthAttr}" height="${heightAttr}" viewBox="0 0 ${width} ${height}">\n` +
    `  <title>Isobath — ${safeSeed}</title>\n` +
    clipDef +
    `  <g id="paper-background">\n` +
    `    <rect width="${width}" height="${height}" fill="${palette.background}" />\n` +
    `  </g>\n` +
    `  <g id="minor-contours"${clipAttr} fill="none" stroke="${palette.minorStroke}" stroke-width="${fmt(
      config.strokeWidth
    )}" stroke-linecap="round" stroke-linejoin="round">\n` +
    `${minorPaths.join('\n')}\n` +
    `  </g>\n` +
    indexGroup +
    frameGroup +
    `</svg>\n`;

  return {
    svg,
    pathCount: minorPaths.length + indexPaths.length,
    width,
    height,
  };
}
