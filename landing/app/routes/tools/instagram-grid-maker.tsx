import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChosenImage, Choice, DropImage, Tick, Tip } from "~/components/tools/kit";
import { ToolPage, toolMeta } from "~/components/tools/tool-page";
import { buttonClass } from "~/components/ui/button";
import type { PageHandle } from "~/layouts/app-layout";
import {
  downloadCanvas,
  pauseBetweenDownloads,
  readImageFile,
  type ImageFile,
} from "~/lib/image-file";

export const handle: PageHandle = { tone: "navy" };

const description =
  "Split one photo into perfectly sized Instagram grid tiles (3×3, 3×2, 3×1) or seamless carousel slides, live profile preview, 3:4 grid-safe overlay, tiles numbered in posting order. Free, no signup, your photo never leaves your browser.";

export function meta() {
  return toolMeta({
    slug: "instagram-grid-maker",
    title: "Free Instagram Grid Maker: Split Photos Into 3×3, 3×2 & Carousel Tiles | Zilfu",
    description,
  });
}

const layouts = [
  { value: "grid-3x3", label: "3×3 grid", columns: 3, rows: 3, type: "grid" },
  { value: "grid-3x2", label: "3×2 grid", columns: 3, rows: 2, type: "grid" },
  { value: "grid-3x1", label: "3×1 grid", columns: 3, rows: 1, type: "grid" },
  { value: "carousel-3", label: "Carousel of 3", columns: 3, rows: 1, type: "carousel" },
  { value: "carousel-2", label: "Carousel of 2", columns: 2, rows: 1, type: "carousel" },
] as const;

const tiles = [
  { value: "square", label: "Square, 1080×1080", width: 1080, height: 1080 },
  { value: "portrait", label: "Portrait, 1080×1350", width: 1080, height: 1350 },
] as const;

type LayoutKey = (typeof layouts)[number]["value"];

type TileKey = (typeof tiles)[number]["value"];

// Instagram's profile grid shows posts at 3:4.
const gridPreviewRatio = 3 / 4;

function ordinal(n: number) {
  const tens = n % 100;

  if (n % 10 === 1 && tens !== 11) {
    return `${n}st`;
  }

  if (n % 10 === 2 && tens !== 12) {
    return `${n}nd`;
  }

  if (n % 10 === 3 && tens !== 13) {
    return `${n}rd`;
  }

  return `${n}th`;
}

function GridMaker() {
  const previews = useRef<(HTMLCanvasElement | null)[]>([]);
  const [source, setSource] = useState<ImageFile | null>(null);
  const [layoutId, setLayoutId] = useState<LayoutKey>("grid-3x3");
  const [tileId, setTileId] = useState<TileKey>("square");
  const [overlay, setOverlay] = useState(false);

  const layout = layouts.find((item) => {
    return item.value === layoutId;
  })!;

  const tile = tiles.find((item) => {
    return item.value === tileId;
  })!;

  const { columns, rows, type } = layout;
  const total = columns * rows;
  const isGrid = type === "grid";

  // The newest post is at the top left, so the last tile is posted first.
  const postNumber = (index: number) => {
    return isGrid ? total - index : index + 1;
  };

  const tileLabel = (index: number) => {
    return isGrid ? `post ${ordinal(postNumber(index))}` : `slide ${index + 1}`;
  };

  const order = Array.from({ length: total }, (_, index) => {
    return index;
  }).toSorted((a, b) => {
    return postNumber(a) - postNumber(b);
  });

  const shade = Math.max(0, ((1 - gridPreviewRatio / (tile.width / tile.height)) / 2) * 100);

  const load = async (file: File) => {
    setSource(await readImageFile(file));
  };

  // Crop the photo to the grid's shape, and draw one tile of it.
  const drawTile = (canvas: HTMLCanvasElement, index: number, width: number, height: number) => {
    if (!source) {
      return;
    }

    const targetRatio = (columns * tile.width) / (rows * tile.height);
    let crop = { x: 0, y: 0, width: source.width, height: source.height };

    if (source.width / source.height > targetRatio) {
      const cropWidth = source.height * targetRatio;

      crop = { x: (source.width - cropWidth) / 2, y: 0, width: cropWidth, height: source.height };
    } else {
      const cropHeight = source.width / targetRatio;

      crop = { x: 0, y: (source.height - cropHeight) / 2, width: source.width, height: cropHeight };
    }

    const tileWidth = crop.width / columns;
    const tileHeight = crop.height / rows;

    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;

    context.imageSmoothingQuality = "high";
    context.drawImage(
      source.bitmap,
      crop.x + (index % columns) * tileWidth,
      crop.y + Math.floor(index / columns) * tileHeight,
      tileWidth,
      tileHeight,
      0,
      0,
      width,
      height,
    );
  };

  const download = (index: number) => {
    const canvas = document.createElement("canvas");

    drawTile(canvas, index, tile.width, tile.height);
    downloadCanvas(
      canvas,
      `${source!.baseName}-${isGrid ? "grid-post" : "carousel-slide"}-${postNumber(index)}-of-${total}.jpg`,
      "image/jpeg",
      0.92,
    );
  };

  useEffect(() => {
    const cellWidth = Math.round(380 / columns);
    const cellHeight = Math.round((cellWidth * tile.height) / tile.width);

    previews.current.slice(0, total).forEach((canvas, index) => {
      if (canvas) {
        drawTile(canvas, index, cellWidth * 2, cellHeight * 2);
      }
    });
  });

  if (!source) {
    return <DropImage label="Choose a picture to split" onFile={load} />;
  }

  return (
    <div className="grid grid-cols-1 items-start gap-3 rounded-3xl bg-mist p-3 sm:rounded-4xl lg:grid-cols-[1fr_1.1fr]">
      <div className="rounded-2xl bg-white p-5 shadow-float sm:rounded-3xl sm:p-8">
        <ChosenImage name={source.fileName} size={source.original} onFile={load} />
        <div className="grid gap-7">
          <Choice label="Cut it into" options={layouts} value={layoutId} onChange={setLayoutId} />
          <Choice label="Each piece" options={tiles} value={tileId} onChange={setTileId} />
          {isGrid && (
            <div className="flex">
              <Tick checked={overlay} onChange={setOverlay}>
                Show what the profile crops to 3:4
              </Tick>
            </div>
          )}
          <div className="border-t border-line pt-7">
            <button
              type="button"
              className={buttonClass("ink")}
              onClick={async () => {
                for (const index of order) {
                  download(index);
                  await pauseBetweenDownloads();
                }
              }}
            >
              <Download aria-hidden />
              Download all {total}
            </button>
            <p className="mt-7 mb-2 font-medium tight">Or one at a time, in posting order</p>
            <div className="flex flex-wrap gap-1.5">
              {order.map((index) => {
                return (
                  <button
                    key={index}
                    type="button"
                    className={buttonClass("sky", "sm")}
                    onClick={() => {
                      download(index);
                    }}
                  >
                    {tileLabel(index)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <div className="p-3 sm:p-6 lg:sticky lg:top-24">
        <div
          className="mx-auto grid max-w-lg gap-1 overflow-hidden rounded-2xl"
          style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
        >
          {Array.from({ length: total }, (_, index) => {
            return (
              <div key={`${layoutId}-${index}`} className="relative overflow-hidden">
                <canvas
                  ref={(canvas) => {
                    previews.current[index] = canvas;
                  }}
                  className="block h-auto w-full"
                />
                <span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold tabular-nums">
                  {tileLabel(index)}
                </span>
                {overlay && isGrid && shade > 0 && (
                  <>
                    <span
                      className="absolute inset-y-0 left-0 bg-ink/50"
                      style={{ width: `${shade}%` }}
                    />
                    <span
                      className="absolute inset-y-0 right-0 bg-ink/50"
                      style={{ width: `${shade}%` }}
                    />
                  </>
                )}
              </div>
            );
          })}
        </div>
        <Tip>
          {isGrid
            ? "Instagram puts your newest post at the top left. Post the pieces by their numbers, bottom right first and top left last, and the picture builds itself."
            : "Add the slides to one post by their numbers. Instagram shows them edge to edge, so the picture runs on as people swipe."}
        </Tip>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <ToolPage
      title="Nine posts."
      rest="One big picture."
      lead="Instagram grid maker. Split a photo into a 3×3, 3×2 or 3×1 puzzle, or into slides that join up, with a preview of your profile and every piece numbered in posting order."
      pitch={{
        title: "Post all nine without setting nine alarms.",
        body: "Schedule the pieces in Zilfu in the right order, minutes apart, and the picture builds itself on your profile.",
        to: "/channels/instagram",
        label: "See Zilfu for Instagram",
      }}
      related={["image-resizer", "social-media-image-sizes", "instagram-font-generator"]}
    >
      <GridMaker />
    </ToolPage>
  );
}
