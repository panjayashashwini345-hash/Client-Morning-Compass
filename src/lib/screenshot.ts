import { SCREENSHOT_MAX_CHARS } from "./board";

/** A problem with the chosen picture, worded for the screen. */
export class ScreenshotError extends Error {}

const MAX_WIDTH = 1600;
const MAX_HEIGHT = 8000;

/**
 * Browser only. Shrinks a chosen picture to a size the AI can still read and returns it as a
 * JPEG data URL. Long chat screenshots keep their height so the text stays legible.
 */
export async function fileToScreenshot(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
    throw new ScreenshotError("Use a PNG, JPG or WebP picture.");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new ScreenshotError("This picture is larger than 15 MB. Please crop it and try again.");
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ScreenshotError("This picture could not be opened. Try another screenshot.");
  }
  const scale = Math.min(1, MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new ScreenshotError("This picture could not be prepared. Try another screenshot.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.6]) {
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= SCREENSHOT_MAX_CHARS) return url;
  }
  throw new ScreenshotError("This picture is too detailed to send. Please crop it and try again.");
}
