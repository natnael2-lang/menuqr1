/**
 * Crop to a centered square, shrink and re-encode as JPEG so photos stay small
 * enough to live inside Firestore documents (no paid Storage plan needed).
 */
async function squareJpeg(file: File, size: number, quality: number, maxChars: number): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const out = Math.min(size, side);

  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, out, out);
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, out, out);
  bitmap.close();

  let q = quality;
  let data = canvas.toDataURL("image/jpeg", q);
  while (data.length > maxChars && q > 0.4) {
    q -= 0.08;
    data = canvas.toDataURL("image/jpeg", q);
  }
  return data;
}

/** Menu-size photo (about 30–60 KB). */
export function compressImage(file: File): Promise<string> {
  return squareJpeg(file, 560, 0.74, 120_000);
}

/** Tiny preview (about 3 KB) for search results. */
export function thumbImage(file: File): Promise<string> {
  return squareJpeg(file, 96, 0.6, 6_000);
}

/** Full photo plus a tiny thumbnail for fast library browsing. */
export async function makeLibraryImages(file: File): Promise<{ image: string; thumb: string }> {
  const [image, thumb] = await Promise.all([
    squareJpeg(file, 560, 0.74, 120_000),
    squareJpeg(file, 180, 0.7, 14_000),
  ]);
  return { image, thumb };
}
