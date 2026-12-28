import { cn } from "@zilfu/design/utils";
import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChosenImage, Choice, DropImage, Tick, Tip } from "~/components/tools/kit";
import { ToolPage, toolMeta } from "~/components/tools/tool-page";
import { buttonClass } from "~/components/ui/button";
import { imageSizes } from "~/data/image-sizes";
import type { PageHandle } from "~/layouts/app-layout";
import {
  downloadCanvas,
  pauseBetweenDownloads,
  readImageFile,
  type ImageFile,
} from "~/lib/image-file";

export const handle: PageHandle = { hour: "noon" };

const description =
  "Resize any image for Instagram (1080×1080, 1080×1350, stories), X, Facebook, LinkedIn, Pinterest, TikTok, and YouTube, crop with a draggable focal point or fit with a blurred background, export JPEG/PNG/WebP. Free, no signup, your image never leaves your browser.";

export function meta() {
  return toolMeta({
    slug: "image-resizer",
    title: "Free Social Media Image Resizer: Instagram, X, LinkedIn & More | Zilfu",
    description,
  });
}

const platforms = imageSizes
  .map((platform) => {
    return {
      id: platform.id,
      name: platform.name,
      presets: platform.formats
        .filter((format) => {
          return format.preset && format.width;
        })
        .map((format, index) => {
          return {
            key: `${platform.id}-${index}`,
            platform: platform.id,
            format: format.format,
            label: `${platform.name} ${format.format}`,
            width: format.width!,
            height: format.height!,
          };
        }),
    };
  })
  .filter((platform) => {
    return platform.presets.length > 0;
  });

const presets = platforms.flatMap((platform) => {
  return platform.presets;
});

type Preset = (typeof presets)[number];

const previewDimension = 640;

const modes = [
  { value: "crop", label: "Crop to fill" },
  { value: "fit", label: "Keep all of it" },
] as const;

const fills = [
  { value: "blur", label: "Blurred picture" },
  { value: "solid", label: "One color" },
] as const;

const fileTypes = [
  { value: "jpeg", label: "JPEG" },
  { value: "png", label: "PNG" },
  { value: "webp", label: "WebP" },
] as const;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function Resizer() {
  const sourceCanvas = useRef<HTMLCanvasElement>(null);
  const outputCanvas = useRef<HTMLCanvasElement>(null);
  const dragging = useRef(false);
  const [source, setSource] = useState<ImageFile | null>(null);
  const [selected, setSelected] = useState(["instagram-0", "instagram-1", "instagram-2"]);
  const [activeKey, setActiveKey] = useState("instagram-0");
  const [focal, setFocal] = useState({ x: 0.5, y: 0.5 });
  const [mode, setMode] = useState<"crop" | "fit">("crop");
  const [fill, setFill] = useState<"blur" | "solid">("blur");
  const [color, setColor] = useState("#ffffff");
  const [format, setFormat] = useState<"jpeg" | "png" | "webp">("jpeg");
  const [quality, setQuality] = useState(90);

  const chosen = presets.filter((preset) => {
    return selected.includes(preset.key);
  });

  const active =
    chosen.find((preset) => {
      return preset.key === activeKey;
    }) ?? chosen[0];

  const load = async (file: File) => {
    setSource(await readImageFile(file));
    setFocal({ x: 0.5, y: 0.5 });
  };

  const draw = (canvas: HTMLCanvasElement, preset: Preset) => {
    if (!source) {
      return;
    }

    const { bitmap, width, height } = source;

    canvas.width = preset.width;
    canvas.height = preset.height;
    const context = canvas.getContext("2d")!;

    context.imageSmoothingQuality = "high";

    if (mode === "crop") {
      const scale = Math.max(preset.width / width, preset.height / height);
      const cropWidth = preset.width / scale;
      const cropHeight = preset.height / scale;
      const x = clamp(focal.x * width - cropWidth / 2, 0, width - cropWidth);
      const y = clamp(focal.y * height - cropHeight / 2, 0, height - cropHeight);

      context.drawImage(bitmap, x, y, cropWidth, cropHeight, 0, 0, preset.width, preset.height);

      return;
    }

    if (format === "jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, preset.width, preset.height);
    }

    if (fill === "solid") {
      context.fillStyle = color;
      context.fillRect(0, 0, preset.width, preset.height);
    } else {
      const cover = Math.max(preset.width / width, preset.height / height) * 1.08;

      context.filter = `blur(${Math.round(Math.max(preset.width, preset.height) / 36)}px)`;
      context.drawImage(
        bitmap,
        (preset.width - width * cover) / 2,
        (preset.height - height * cover) / 2,
        width * cover,
        height * cover,
      );
      context.filter = "none";
    }

    const fit = Math.min(preset.width / width, preset.height / height);

    context.drawImage(
      bitmap,
      (preset.width - width * fit) / 2,
      (preset.height - height * fit) / 2,
      width * fit,
      height * fit,
    );
  };

  const download = (preset: Preset) => {
    const canvas = document.createElement("canvas");

    draw(canvas, preset);
    downloadCanvas(
      canvas,
      `${source!.baseName}-${preset.platform}-${preset.width}x${preset.height}.${format === "jpeg" ? "jpg" : format}`,
      `image/${format}`,
      format === "png" ? undefined : quality / 100,
    );
  };

  useEffect(() => {
    const canvas = sourceCanvas.current;

    if (!source || !canvas) {
      return;
    }

    const scale = Math.min(1, previewDimension / Math.max(source.width, source.height));

    canvas.width = Math.round(source.width * scale);
    canvas.height = Math.round(source.height * scale);
    canvas.getContext("2d")!.drawImage(source.bitmap, 0, 0, canvas.width, canvas.height);
  }, [source]);

  useEffect(() => {
    const canvas = outputCanvas.current;

    if (!canvas) {
      return;
    }

    if (active) {
      draw(canvas, active);
    } else {
      canvas.width = 0;
      canvas.height = 0;
    }
  });

  const moveFocal = (event: React.PointerEvent) => {
    const rect = sourceCanvas.current!.getBoundingClientRect();

    setFocal({
      x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((event.clientY - rect.top) / rect.height, 0, 1),
    });
  };

  if (!source) {
    return <DropImage label="Choose a picture to resize" onFile={load} />;
  }

  return (
    <div className="grid grid-cols-1 items-start gap-3 rounded-3xl bg-mist p-3 sm:rounded-4xl lg:grid-cols-[1fr_1.1fr]">
      <div className="rounded-2xl bg-white p-5 shadow-float sm:rounded-3xl sm:p-8">
        <ChosenImage name={source.fileName} size={source.original} onFile={load} />
        <div className="grid gap-7">
          <Choice label="How it fits" options={modes} value={mode} onChange={setMode} />
          {mode === "fit" && (
            <div className="flex flex-wrap items-end gap-3">
              <Choice label="Behind it" options={fills} value={fill} onChange={setFill} />
              <input
                type="color"
                aria-label="Background color"
                className="size-11 cursor-pointer rounded-full bg-mist p-1.5"
                value={color}
                onChange={(event) => {
                  setColor(event.target.value);
                  setFill("solid");
                }}
              />
            </div>
          )}
          <Choice label="Save as" options={fileTypes} value={format} onChange={setFormat} />
          {format !== "png" && (
            <label className="block font-medium tight">
              <span className="flex justify-between">
                Quality <span className="tabular-nums">{quality}</span>
              </span>
              <input
                type="range"
                className="dial"
                min="50"
                max="100"
                value={quality}
                style={{ "--fill": `${(quality - 50) * 2}%` } as React.CSSProperties}
                onChange={(event) => {
                  setQuality(Number(event.target.value));
                }}
              />
            </label>
          )}
          <fieldset>
            <legend className="mb-4 text-2xl heading">Sizes you need</legend>
            <div className="grid gap-5">
              {platforms.map((platform) => {
                return (
                  <div key={platform.id} role="group" aria-labelledby={`sizes-${platform.id}`}>
                    <p id={`sizes-${platform.id}`} className="mb-2 text-slate">
                      {platform.name}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {platform.presets.map((preset) => {
                        return (
                          <Tick
                            key={preset.key}
                            checked={selected.includes(preset.key)}
                            onChange={(checked) => {
                              if (checked) {
                                setSelected([...selected, preset.key]);
                                setActiveKey(preset.key);
                              } else {
                                setSelected(
                                  selected.filter((key) => {
                                    return key !== preset.key;
                                  }),
                                );
                              }
                            }}
                          >
                            {preset.format}, {preset.width}×{preset.height}
                          </Tick>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </fieldset>
        </div>
      </div>

      <div className="grid gap-8 p-3 sm:p-6 lg:sticky lg:top-24">
        <div>
          <p className="mb-3 text-2xl heading">Your picture</p>
          <div className="flex justify-center">
            <div
              className="relative overflow-hidden rounded-2xl leading-none"
              onPointerDown={(event) => {
                if (mode !== "crop") {
                  return;
                }

                dragging.current = true;
                event.currentTarget.setPointerCapture(event.pointerId);
                moveFocal(event);
              }}
              onPointerMove={(event) => {
                if (dragging.current) {
                  moveFocal(event);
                }
              }}
              onPointerUp={() => {
                dragging.current = false;
              }}
              onPointerCancel={() => {
                dragging.current = false;
              }}
            >
              <canvas ref={sourceCanvas} className="max-h-80 max-w-full" />
              {mode === "crop" && (
                <span
                  aria-hidden
                  className="absolute size-8 -translate-1/2 cursor-grab touch-none rounded-full border-4 border-white bg-azure shadow-float"
                  style={{ left: `${focal.x * 100}%`, top: `${focal.y * 100}%` }}
                />
              )}
            </div>
          </div>
          <Tip className="mt-3">
            {mode === "crop"
              ? "Drag the dot onto what matters. Every size keeps it in the picture."
              : "The whole picture stays, and the background fills the rest."}
          </Tip>
        </div>
        {active ? (
          <div>
            <p className="mb-3 text-2xl heading">
              {active.label}
              <span className="text-haze tabular-nums">
                {" "}
                {active.width}×{active.height}
              </span>
            </p>
            {chosen.length > 1 && (
              <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Preview">
                {chosen.map((preset) => {
                  const shown = preset.key === active.key;

                  return (
                    <button
                      key={preset.key}
                      type="button"
                      aria-pressed={shown}
                      className={cn(
                        "h-10 cursor-pointer rounded-full px-4 text-[0.9375rem] font-medium tabular-nums",
                        shown ? "bg-ink text-white" : "bg-white hover:bg-frost",
                      )}
                      onClick={() => {
                        setActiveKey(preset.key);
                      }}
                    >
                      {preset.width}×{preset.height}
                    </button>
                  );
                })}
              </div>
            )}
            <canvas
              ref={outputCanvas}
              className="mx-auto max-h-96 max-w-full rounded-2xl shadow-float"
            />
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                className={buttonClass("ink")}
                onClick={async () => {
                  for (const preset of chosen) {
                    download(preset);
                    await pauseBetweenDownloads();
                  }
                }}
              >
                <Download aria-hidden />
                {chosen.length > 1 ? `Download all ${chosen.length}` : "Download it"}
              </button>
              {chosen.length > 1 && (
                <button
                  type="button"
                  className={buttonClass("sky")}
                  onClick={() => {
                    download(active);
                  }}
                >
                  Only this one
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="text-lg text-slate">Tick at least one size to see it here.</p>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <ToolPage
      title="One picture in."
      rest="Every size out."
      lead="Social media image resizer for Instagram, X, Facebook, LinkedIn, Pinterest, TikTok and YouTube. Drag the dot onto what matters, tick the sizes and download the lot."
      pitch={{
        title: "Then post it everywhere from one place.",
        body: "Drop the picture in Zilfu once and tick the accounts. If it's too big for a network, we make it smaller on the way out.",
        to: "/features/scheduling",
        label: "See scheduling",
      }}
      related={["instagram-grid-maker", "social-media-image-sizes", "character-counter"]}
    >
      <Resizer />
    </ToolPage>
  );
}
