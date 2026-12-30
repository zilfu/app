export type ImageFile = {
  bitmap: CanvasImageSource;
  width: number;
  height: number;
  /** The size of the file itself, which can be larger than the bitmap. */
  original: string;
  fileName: string;
  baseName: string;
};

// Larger canvases run out of memory on phones.
const maxDimension = 4096;

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return await new Promise((resolve, reject) => {
      const img = new Image();

      img.addEventListener("load", () => {
        resolve(img);
      });
      img.addEventListener("error", reject);
      img.src = URL.createObjectURL(file);
    });
  }
}

export async function readImageFile(file: File): Promise<ImageFile> {
  const decoded = await decode(file);
  const width = "naturalWidth" in decoded ? decoded.naturalWidth : decoded.width;
  const height = "naturalHeight" in decoded ? decoded.naturalHeight : decoded.height;
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const workWidth = Math.round(width * scale);
  const workHeight = Math.round(height * scale);
  let bitmap: CanvasImageSource = decoded;

  if (scale < 1) {
    const capped = document.createElement("canvas");

    capped.width = workWidth;
    capped.height = workHeight;
    capped.getContext("2d")!.drawImage(decoded, 0, 0, workWidth, workHeight);
    bitmap = capped;
  }

  return {
    bitmap,
    width: workWidth,
    height: workHeight,
    original:
      `${width} × ${height} px` + (scale < 1 ? ` (working at ${workWidth} × ${workHeight})` : ""),
    fileName: file.name || "image",
    baseName:
      (file.name || "image")
        .replace(/\.[^.]+$/, "")
        .replace(/[^\w-]+/g, "-")
        .toLowerCase() || "image",
  };
}

export function downloadCanvas(
  canvas: HTMLCanvasElement,
  name: string,
  type: string,
  quality?: number,
) {
  canvas.toBlob(
    (blob) => {
      if (!blob) {
        return;
      }

      const link = document.createElement("a");

      link.href = URL.createObjectURL(blob);
      link.download = name;
      link.click();
      setTimeout(() => {
        URL.revokeObjectURL(link.href);
      }, 10_000);
    },
    type,
    quality,
  );
}

/** Browsers block downloads that follow each other too quickly. */
export function pauseBetweenDownloads() {
  return new Promise((resolve) => {
    setTimeout(resolve, 450);
  });
}
