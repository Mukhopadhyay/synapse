import { createLabelGrid, createLabelMeasurer, drawLabelPill, drawNodeLabel, labelBox, labelSide, pillBox, type LabelPlacement } from "@/features/map/labels";
import { cssColor, mixColor, resolvePalette, scaleAlpha, type Palette } from "@/features/map/palette";
import { subscribeTheme } from "@/features/theme/theme-store";
import { ARROW_SIZE, DEPENDENCY_KEYS, LINE_DASHES, RELATIONS } from "@/lib/content/relations";
import type { HeroGraphData } from "@/lib/graph/hero-graph";
import { DURATION, easeEnter, easeStandard, prefersReducedMotion } from "@/lib/motion";

const NOTE = { duration: 760, delay: 240, perLevel: 95, perSibling: 26 };
const EDGE = { duration: 380, lead: 160, rest: 0.35, litWidth: 1.5 };
const LABEL = { size: 12, weight: 500, settle: 300 };
const LIST = { top: 33, left: 20, reserve: 76, row: 22, dot: 3, fade: 400 };
const PADDING = { left: 28, right: 96, top: 44, bottom: 64 };
const FLOAT = { amplitude: 2.6, easeIn: 3000, frame: 32 };
const HIT = { min: 12, pad: 4, touch: 24 };
const RING = { lit: 2.75, litWidth: 1.5, focus: 5, focusWidth: 2 };
const GHOST_DASH = [2.5, 2.5];
const DEPENDENCIES = new Set<string>(DEPENDENCY_KEYS);

export type HeroFocusReason = "rest" | "hover" | "key" | "click";
export type HeroFocus = { note: number | null; reason: HeroFocusReason };

type Options = {
  frame: HTMLElement;
  canvas: HTMLCanvasElement;
  data: HeroGraphData;
  onFocus: (focus: HeroFocus) => void;
  onOpen: (note: number) => void;
  /** After the canvas first paints, so the server-rendered list can step aside. */
  onDrawn: () => void;
  /** Once the entrance has landed (at once under reduced motion). */
  onSettled: () => void;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;
const smoothstep = (from: number, to: number, value: number) => {
  const x = clamp01((value - from) / (to - from));
  return x * x * (3 - 2 * x);
};

function hashUnit(text: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0) / 4294967296;
}

/**
 * The landing hero's map: one Canvas 2D layer and one frame loop for the entrance (an a–z list lifting
 * into the build's layout), the float at rest and the hover fades. React owns the chrome around it and
 * hears about focus through `onFocus`; nothing here re-renders React per frame.
 */
export function createHeroGraph({ frame, canvas, data, onFocus, onOpen, onDrawn, onSettled }: Options) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const ctx = context;
  const { notes, edges, start } = data;
  const count = notes.length;
  const reduced = prefersReducedMotion();
  const measurer = createLabelMeasurer(ctx);

  const listRow: number[] = [];
  let listed = 0;
  for (const note of notes) listRow.push(note.listed ? listed++ : -1);

  const siblings = new Map<number, number>();
  const startsAt = notes.map((note) => {
    const sibling = siblings.get(note.depth) ?? 0;
    siblings.set(note.depth, sibling + 1);
    return NOTE.delay + NOTE.perLevel * note.depth + NOTE.perSibling * sibling;
  });
  const landsAt = startsAt.map((at) => at + NOTE.duration);
  const edgeStartsAt = edges.map((edge) => Math.max(landsAt[edge.source], landsAt[edge.target]) - EDGE.lead);
  const settleAt = Math.max(...landsAt, ...edgeStartsAt.map((at) => at + EDGE.duration));

  const drift = notes.map((note) => ({
    phase: hashUnit(note.id) * Math.PI * 2,
    periodX: 17000 + hashUnit(`${note.id}a`) * 11000,
    periodY: 19000 + hashUnit(`${note.id}b`) * 13000,
  }));

  const bounds = notes.reduce(
    (box, note) => ({ minX: Math.min(box.minX, note.x), maxX: Math.max(box.maxX, note.x), minY: Math.min(box.minY, note.y), maxY: Math.max(box.maxY, note.y) }),
    { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
  );

  let width = 0;
  let height = 0;
  let mapX = new Float64Array(count);
  let mapY = new Float64Array(count);
  const x = new Float64Array(count);
  const y = new Float64Array(count);
  const radius = new Float64Array(count);
  const alpha = new Float64Array(count);
  const labelAlpha = new Float64Array(count);

  let palette: Palette = resolvePalette([data.domain]);
  let pillPalette: Palette = { ...palette, border: palette.borderStrong };
  let faded = 0.15;
  const readPalette = () => {
    palette = resolvePalette([data.domain]);
    pillPalette = { ...palette, border: palette.borderStrong };
    faded = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--opacity-faded")) || 0.15;
  };
  readPalette();

  let hover: number | null = null;
  let keyed: number | null = null;
  const active = () => keyed ?? hover ?? (reduced ? start : null);
  let announced: HeroFocus = { note: active(), reason: "rest" };
  if (announced.note !== null) onFocus(announced);

  const nodeLit = new Float64Array(count);
  const nodeDim = new Float64Array(count);
  const edgeLit = new Float64Array(edges.length);
  const edgeDim = new Float64Array(edges.length);
  const nodeLitTarget = new Float64Array(count);
  const nodeDimTarget = new Float64Array(count);
  const edgeLitTarget = new Float64Array(edges.length);
  const edgeDimTarget = new Float64Array(edges.length);

  function setTargets() {
    const note = active();
    const chain = new Set(note === null ? [] : [note, ...notes[note].prerequisites]);
    for (let i = 0; i < count; i++) {
      nodeLitTarget[i] = chain.has(i) ? 1 : 0;
      nodeDimTarget[i] = note !== null && !chain.has(i) ? 1 : 0;
    }
    edges.forEach((edge, i) => {
      const lit = chain.has(edge.source) && chain.has(edge.target) && DEPENDENCIES.has(edge.kind);
      edgeLitTarget[i] = lit ? 1 : 0;
      edgeDimTarget[i] = note !== null && !lit ? 1 : 0;
    });
  }
  setTargets();
  nodeLit.set(nodeLitTarget);
  nodeDim.set(nodeDimTarget);
  edgeLit.set(edgeLitTarget);
  edgeDim.set(edgeDimTarget);

  /** Moves every emphasis value toward its target over `instant`; true while any is still moving. */
  function stepEmphasis(elapsed: number) {
    const step = elapsed / DURATION.instant;
    let moving = false;
    const approach = (values: Float64Array, targets: Float64Array) => {
      for (let i = 0; i < values.length; i++) {
        const gap = targets[i] - values[i];
        if (gap === 0) continue;
        values[i] = Math.abs(gap) <= step ? targets[i] : values[i] + Math.sign(gap) * step;
        if (values[i] !== targets[i]) moving = true;
      }
    };
    approach(nodeLit, nodeLitTarget);
    approach(nodeDim, nodeDimTarget);
    approach(edgeLit, edgeLitTarget);
    approach(edgeDim, edgeDimTarget);
    return moving;
  }

  function notify(reason: HeroFocusReason) {
    const note = active();
    const next: HeroFocus = { note, reason: keyed === null && hover === null ? "rest" : reason };
    setTargets();
    if (next.note !== announced.note || next.reason !== announced.reason) {
      announced = next;
      onFocus(next);
    }
    kick();
  }

  function fit() {
    const spanX = bounds.maxX - bounds.minX || 1;
    const spanY = bounds.maxY - bounds.minY || 1;
    const room = { width: Math.max(40, width - PADDING.left - PADDING.right), height: Math.max(40, height - PADDING.top - PADDING.bottom) };
    const scale = Math.min(room.width / spanX, room.height / spanY);
    const offsetX = PADDING.left + (room.width - spanX * scale) / 2;
    const offsetY = PADDING.top + (room.height - spanY * scale) / 2;
    mapX = Float64Array.from(notes, (note) => offsetX + (note.x - bounds.minX) * scale);
    mapY = Float64Array.from(notes, (note) => offsetY + (note.y - bounds.minY) * scale);
  }

  let clockStart: number | null = reduced ? 0 : null;
  const elapsedAt = (now: number) => (reduced ? settleAt : clockStart === null ? 0 : now - clockStart);

  function place(t: number) {
    const rowHeight = Math.min(LIST.row, (height - LIST.reserve) / Math.max(1, listed));
    const labelsRest = smoothstep(settleAt - LABEL.settle, settleAt, t);
    const floatTime = Math.max(0, t - settleAt);
    const amplitude = reduced ? 0 : FLOAT.amplitude * smoothstep(0, FLOAT.easeIn, floatTime);
    for (let i = 0; i < count; i++) {
      const { phase, periodX, periodY } = drift[i];
      const restX = mapX[i] + amplitude * Math.sin((2 * Math.PI * floatTime) / periodX + phase);
      const restY = mapY[i] + amplitude * Math.cos((2 * Math.PI * floatTime) / periodY + 1.3 * phase);
      const progress = clamp01((t - startsAt[i]) / NOTE.duration);
      if (listRow[i] >= 0) {
        const lift = easeEnter(progress);
        x[i] = lerp(LIST.left, restX, lift);
        y[i] = lerp(LIST.top + rowHeight * (listRow[i] + 0.5), restY, lift);
        radius[i] = lerp(LIST.dot, notes[i].radius, lift);
        alpha[i] = 1;
        labelAlpha[i] = lift < 1 ? 1 - 0.6 * smoothstep(0.2, 1, lift) : 0.4 + 0.6 * labelsRest;
      } else {
        const fade = clamp01((t - startsAt[i]) / LIST.fade);
        x[i] = restX;
        y[i] = restY;
        radius[i] = notes[i].radius;
        alpha[i] = fade;
        labelAlpha[i] = fade * (0.4 + 0.6 * labelsRest);
      }
    }
  }

  function drawEdges(t: number) {
    ctx.lineCap = "butt";
    edges.forEach((edge, i) => {
      const progress = easeStandard(clamp01((t - edgeStartsAt[i]) / EDGE.duration));
      if (progress <= 0) return;
      const { source, target } = edge;
      const dx = x[source] - x[target];
      const dy = y[source] - y[target];
      const length = Math.hypot(dx, dy);
      if (length <= radius[source] + radius[target]) return;
      const ux = dx / length;
      const uy = dy / length;
      const definition = RELATIONS[edge.kind];
      const lineWidth = lerp(definition.width, EDGE.litWidth, edgeLit[i]);
      const opacity = Math.min(alpha[source], alpha[target]) * lerp(1, EDGE.rest, edgeDim[i]);
      const color = cssColor(scaleAlpha(mixColor(palette.edgeRest, palette.signal, edgeLit[i]), opacity));
      const headLength = definition.arrow === "none" ? 0 : Math.max(1, lineWidth) * ARROW_SIZE.length;
      const tipX = x[target] + ux * radius[target];
      const tipY = y[target] + uy * radius[target];
      const fromX = tipX + ux * headLength;
      const fromY = tipY + uy * headLength;
      const toX = x[source] - ux * radius[source];
      const toY = y[source] - uy * radius[source];

      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(lerp(fromX, toX, progress), lerp(fromY, toY, progress));
      ctx.setLineDash(LINE_DASHES[definition.line]);
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.setLineDash([]);

      if (definition.arrow === "none" || progress < 1) return;
      const scale = Math.max(1, lineWidth);
      const half = (scale * ARROW_SIZE.width) / 2;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(fromX - uy * half, fromY + ux * half);
      ctx.lineTo(fromX + uy * half, fromY - ux * half);
      ctx.closePath();
      if (definition.arrow === "filled") {
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.fillStyle = cssColor(scaleAlpha(palette.background, opacity));
        ctx.fill();
        ctx.lineWidth = scale;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    });
  }

  function ring(i: number, gap: number, lineWidth: number, opacity: number) {
    ctx.beginPath();
    ctx.arc(x[i], y[i], radius[i] + gap, 0, Math.PI * 2);
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = cssColor(scaleAlpha(palette.signal, opacity));
    ctx.stroke();
  }

  function drawNodes() {
    for (let i = 0; i < count; i++) {
      const opacity = alpha[i] * lerp(1, faded, nodeDim[i]);
      if (opacity <= 0.005) continue;
      ctx.beginPath();
      ctx.arc(x[i], y[i], Math.max(0.5, radius[i]), 0, Math.PI * 2);
      if (notes[i].ghost) {
        ctx.setLineDash(GHOST_DASH);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = cssColor(scaleAlpha(palette.faint, opacity));
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = cssColor(scaleAlpha(palette.nodeColors.get(notes[i].colorKey) ?? palette.mutedForeground, opacity));
        ctx.fill();
      }
      if (nodeLit[i] > 0.01) ring(i, RING.lit, RING.litWidth, opacity * nodeLit[i]);
      if (i === keyed) ring(i, RING.focus, RING.focusWidth, alpha[i]);
    }
  }

  function drawLabels() {
    const lead = active();
    const priority = (i: number) => (i === lead ? 8 : 0) + (nodeLitTarget[i] ? 4 : 0) + (notes[i].inSlipbox ? 2 : 0) + notes[i].radius / 20;
    const order = [...notes.keys()].filter((i) => labelAlpha[i] > 0.01).sort((a, b) => priority(b) - priority(a));
    const grid = createLabelGrid();
    for (const i of order) {
      const labelWidth = measurer.width(notes[i].title, LABEL.size, palette.fontFamily, LABEL.weight);
      const placement: LabelPlacement = {
        x: x[i],
        y: y[i],
        radius: radius[i],
        label: notes[i].title,
        size: LABEL.size,
        width: labelWidth,
        fontFamily: palette.fontFamily,
        weight: LABEL.weight,
        side: labelSide(x[i], radius[i], labelWidth, width, 4),
      };
      const pill = i === lead;
      const box = pill ? pillBox(placement) : labelBox(placement);
      if (!pill && !grid.fits(box)) continue;
      grid.add(box);
      const opacity = labelAlpha[i] * lerp(1, faded, nodeDim[i]);
      if (pill) drawLabelPill(ctx, placement, pillPalette, Math.max(opacity, nodeLit[i]));
      else drawNodeLabel(ctx, placement, mixColor(palette.mutedForeground, palette.foreground, nodeLit[i]), palette.background, opacity);
    }
  }

  let drawn = false;
  let settledOnce = false;
  function draw(t: number, now: number) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    place(t);
    drawEdges(t);
    drawNodes();
    drawLabels();
    if (!drawn) {
      drawn = true;
      onDrawn();
    }
    if (!settledOnce && clockStart !== null && t >= settleAt) {
      settledOnce = true;
      onSettled();
      if (!reduced && process.env.NODE_ENV === "development") {
        console.info(`[hero graph] settled ${Math.round(now - clockStart)}ms after the entrance began (${Math.round(now)}ms after navigation start)`);
      }
    }
  }

  let raf = 0;
  let dirty = true;
  let lastFrame = 0;
  let lastDraw = 0;
  let visible = false;
  const running = () => visible && !document.hidden && width > 0;

  function tick(now: number) {
    raf = 0;
    const elapsed = lastFrame ? now - lastFrame : DURATION.instant;
    lastFrame = now;
    const t = elapsedAt(now);
    const entering = !reduced && clockStart !== null && t < settleAt;
    const floating = !reduced && clockStart !== null && t >= settleAt;
    const fading = stepEmphasis(elapsed);
    if (dirty || entering || fading || (floating && now - lastDraw >= FLOAT.frame)) {
      draw(t, now);
      lastDraw = now;
      dirty = false;
    }
    if ((entering || fading || floating) && running()) raf = requestAnimationFrame(tick);
    else lastFrame = 0;
  }

  function kick() {
    dirty = true;
    if (!raf && running()) raf = requestAnimationFrame(tick);
  }

  const resize = new ResizeObserver(([entry]) => {
    width = entry.contentRect.width;
    height = entry.contentRect.height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    fit();
    kick();
  });
  resize.observe(frame);

  const intersection = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (clockStart === null && entry.intersectionRatio >= 0.33) clockStart = performance.now();
      if (visible) kick();
    },
    { threshold: [0, 1 / 3] },
  );
  intersection.observe(frame);

  const onVisibility = () => {
    if (!document.hidden) kick();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const stopTheme = subscribeTheme(() => {
    readPalette();
    kick();
  });

  let alive = true;
  document.fonts?.ready.then(() => {
    if (!alive) return;
    measurer.clear();
    kick();
  });

  const settled = () => elapsedAt(performance.now()) >= settleAt;
  /** Keys don't wait for the entrance: they finish it. */
  const finishEntrance = () => {
    if (!settled()) clockStart = performance.now() - settleAt;
  };

  function hit(clientX: number, clientY: number, touch: boolean) {
    const rect = frame.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    let best: number | null = null;
    let bestDistance = Infinity;
    for (let i = 0; i < count; i++) {
      if (alpha[i] < 0.5) continue;
      const reach = touch ? Math.max(HIT.touch, radius[i]) : Math.max(HIT.min, radius[i] + HIT.pad);
      const distance = Math.hypot(px - x[i], py - y[i]);
      if (distance <= reach && distance < bestDistance) {
        best = i;
        bestDistance = distance;
      }
    }
    return best;
  }

  return {
    pointerMove(clientX: number, clientY: number, pointerType: string) {
      if (pointerType === "touch" || !settled()) return;
      const next = hit(clientX, clientY, false);
      if (next === hover) return;
      hover = next;
      notify("hover");
    },
    pointerLeave() {
      if (hover === null) return;
      hover = null;
      notify("hover");
    },
    click(clientX: number, clientY: number, pointerType: string) {
      const note = hit(clientX, clientY, pointerType === "touch");
      if (note === null) return;
      keyed = null;
      hover = note;
      notify("click");
      onOpen(note);
    },
    key(key: string) {
      const current = keyed ?? (reduced ? start : null);
      let next: number | null;
      if (key === "ArrowDown" || key === "ArrowRight") next = current === null ? 0 : (current + 1) % count;
      else if (key === "ArrowUp" || key === "ArrowLeft") next = current === null ? count - 1 : (current - 1 + count) % count;
      else if (key === "Home") next = 0;
      else if (key === "End") next = count - 1;
      else if (key === "Enter" && keyed !== null) {
        notify("click");
        onOpen(keyed);
        return true;
      } else if (key === "Escape" && keyed !== null) {
        keyed = null;
        notify("key");
        return true;
      } else return false;
      finishEntrance();
      keyed = next;
      notify("key");
      return true;
    },
    blur() {
      if (keyed === null) return;
      keyed = null;
      notify("key");
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      stopTheme();
    },
  };
}

export type HeroGraphController = NonNullable<ReturnType<typeof createHeroGraph>>;
