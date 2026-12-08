export type TemplateId = "chalkboard" | "gold" | "parchment" | "fresh" | "clean";

export const TEMPLATES: { id: TemplateId; name: string; swatch: string }[] = [
  { id: "chalkboard", name: "Chalkboard", swatch: "#2a2e33" },
  { id: "gold", name: "Black & Gold", swatch: "#0b0b0c" },
  { id: "parchment", name: "Parchment", swatch: "#dcc08c" },
  { id: "fresh", name: "Fresh Green", swatch: "#1f6b46" },
  { id: "clean", name: "Clean", swatch: "#12261e" },
];

export interface CardInput {
  qr: HTMLCanvasElement;
  name: string; // restaurant name
  label: string; // table label, may be empty
}

const W = 900;
const H = 1200;
type Ctx = CanvasRenderingContext2D;

const display = (px: number) => `${px}px "Young Serif", "Noto Serif Ethiopic Variable", serif`;
const body = (px: number) => `600 ${px}px "Figtree Variable", "Noto Sans Ethiopic Variable", sans-serif`;

const EN = "Scan to see our menu";
const AM = "ምናሌያችንን ለማየት ስካን ያድርጉ";

function wrap(ctx: Ctx, text: string, maxW: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(next).width > maxW && cur) {
      out.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

/** Centres the restaurant name on up to two lines, shrinking the font until it fits. */
function drawName(ctx: Ctx, text: string, cy: number, maxW: number, start: number) {
  let size = start;
  let lines: string[];
  for (;;) {
    ctx.font = display(size);
    lines = wrap(ctx, text, maxW);
    if (lines.length <= 2 || size <= 32) break;
    size -= 4;
  }
  lines = lines.slice(0, 2);
  const lh = size * 1.18;
  const top = cy - (lh * (lines.length - 1)) / 2;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, top + i * lh));
}

function panel(
  ctx: Ctx,
  qr: HTMLCanvasElement,
  y: number,
  size: number,
  opts: { border?: string; shadow?: boolean } = {},
) {
  const pad = 30;
  const full = size + pad * 2;
  const x = (W - full) / 2;
  ctx.save();
  if (opts.shadow) {
    ctx.shadowColor = "rgba(0,0,0,0.25)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 12;
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(x, y, full, full, 28);
  ctx.fill();
  ctx.restore();
  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(x, y, full, full, 28);
    ctx.stroke();
  }
  ctx.drawImage(qr, x + pad, y + pad, size, size);
  return y + full;
}

function footer(ctx: Ctx, label: string, y: number, labelColor: string, textColor: string) {
  if (label) {
    ctx.fillStyle = labelColor;
    ctx.font = body(46);
    ctx.fillText(label, W / 2, y);
  }
  ctx.fillStyle = textColor;
  ctx.font = body(32);
  ctx.fillText(EN, W / 2, y + 64);
  ctx.fillText(AM, W / 2, y + 112);
}

const DRAW: Record<TemplateId, (ctx: Ctx, i: CardInput) => void> = {
  chalkboard(ctx, { qr, name, label }) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2d3136");
    g.addColorStop(1, "#181b1e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    for (let i = 0; i < 1200; i++) ctx.fillRect(rnd() * W, rnd() * H, 2, 2);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(40, 40, W - 80, H - 80, 28);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    drawName(ctx, name, 190, 700, 78);
    ctx.fillStyle = "#f2c14e";
    ctx.font = body(34);
    ctx.fillText("MENU  ·  ምናሌ", W / 2, 330);
    panel(ctx, qr, 380, 520);
    footer(ctx, label, 1010, "#ffffff", "rgba(255,255,255,0.78)");
  },

  gold(ctx, { qr, name, label }) {
    ctx.fillStyle = "#0b0b0c";
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, 0, 50, W / 2, 0, 700);
    glow.addColorStop(0, "rgba(212,165,55,0.25)");
    glow.addColorStop(1, "rgba(212,165,55,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const gold = ctx.createLinearGradient(0, 0, W, 0);
    gold.addColorStop(0, "#b8862b");
    gold.addColorStop(0.5, "#f4d77a");
    gold.addColorStop(1, "#b8862b");
    ctx.fillStyle = gold;
    drawName(ctx, name, 190, 700, 78);

    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(180, 320);
    ctx.lineTo(W / 2 - 24, 320);
    ctx.moveTo(W / 2 + 24, 320);
    ctx.lineTo(W - 180, 320);
    ctx.stroke();
    ctx.save();
    ctx.translate(W / 2, 320);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();

    panel(ctx, qr, 380, 520, { border: "#d4a537" });
    footer(ctx, label, 1010, "#f4d77a", "rgba(244,215,122,0.85)");
  },

  parchment(ctx, { qr, name, label }) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#ead8b0");
    g.addColorStop(1, "#d6b982");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const v = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 800);
    v.addColorStop(0, "rgba(90,42,26,0)");
    v.addColorStop(1, "rgba(90,42,26,0.28)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#5b2a1a";
    drawName(ctx, name, 190, 700, 78);
    ctx.font = body(34);
    ctx.fillText("MENU  ·  ምናሌ", W / 2, 330);
    panel(ctx, qr, 380, 520, { border: "#5b2a1a" });
    footer(ctx, label, 1010, "#5b2a1a", "rgba(91,42,26,0.8)");
  },

  fresh(ctx, { qr, name, label }) {
    ctx.fillStyle = "#f6f8f3";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#1f6b46";
    ctx.fillRect(0, 0, W, 430);

    ctx.fillStyle = "#ffffff";
    drawName(ctx, name, 170, 740, 74);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.font = body(30);
    ctx.fillText("V I E W   O U R   M E N U", W / 2, 335);
    panel(ctx, qr, 400, 500, { shadow: true });
    footer(ctx, label, 1040, "#1f6b46", "#566a5f");
  },

  clean(ctx, { qr, name, label }) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#12261e";
    ctx.fillRect(0, 0, W, 250);
    ctx.fillStyle = "#f3f6f1";
    drawName(ctx, name, 125, W - 120, 68);
    ctx.drawImage(qr, (W - 640) / 2, 300, 640, 640);
    footer(ctx, label, 1010, "#12261e", "#566a5f");
  },
};

export async function loadFonts() {
  try {
    await document.fonts.ready;
    await document.fonts.load('48px "Young Serif"');
    await document.fonts.load('32px "Noto Serif Ethiopic Variable"', "ምናሌ");
    await document.fonts.load('600 32px "Figtree Variable"');
  } catch {
    /* fall back to system fonts */
  }
}

export function drawCard(canvas: HTMLCanvasElement, id: TemplateId, input: CardInput) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  DRAW[id](ctx, input);
}

export async function downloadCard(id: TemplateId, input: CardInput) {
  await loadFonts();
  const canvas = document.createElement("canvas");
  drawCard(canvas, id, input);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const slug = `${input.name}-${input.label}`.toLowerCase().replace(/[^a-z0-9ሀ-፿]+/g, "-").replace(/^-|-$/g, "");
    a.download = `menu-qr-${slug || "menu"}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}