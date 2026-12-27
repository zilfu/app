import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Alert, AlertDescription, AlertTitle } from "@zilfu/design/alert";
import { AlertTriangleIcon, GripHorizontalIcon, XIcon } from "lucide-react";
import { DocumentPreview } from "@/components/document-preview";
import { VideoPreview } from "@/components/video-preview";
import { useMediaImage } from "@/shared/hooks/use-media-image";
import { cn } from "@/shared/lib/utils";
import type { Media } from "@/shared/types";

/** The media of the post, in the order it is published. Drag a file to move it. */
export function ComposerMedia({
  media,
  issues,
  warnings,
  onRemove,
  onReorder,
}: {
  media: Media[];
  /** The reason each file can't be published, by URL. */
  issues?: Record<string, string>;
  /** The reason some networks won't take a file, by URL. */
  warnings?: Record<string, string>;
  /** Left out when the post can't be edited. */
  onRemove?: (url: string) => void;
  onReorder?: (from: number, to: number) => void;
}) {
  const sortable = Boolean(onReorder) && media.length > 1;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const from = media.findIndex((m) => {
      return m.url === active.id;
    });

    const to = media.findIndex((m) => {
      return m.url === over.id;
    });

    if (from === -1 || to === -1) {
      return;
    }

    onReorder?.(from, to);
  };

  const thumbnails = media.map((m) => {
    return (
      <Thumbnail
        key={m.url}
        media={m}
        issue={issues?.[m.url]}
        warning={warnings?.[m.url]}
        sortable={sortable}
        onRemove={onRemove}
      />
    );
  });

  if (!sortable) {
    return <div className="flex flex-wrap gap-2">{thumbnails}</div>;
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext
        items={media.map((m) => {
          return m.url;
        })}
        strategy={rectSortingStrategy}
      >
        <div className="flex flex-wrap gap-2">{thumbnails}</div>
      </SortableContext>
    </DndContext>
  );
}

/** The reason the post can't be published with its media. */
export function MediaIssueAlert({ issue }: { issue: string }) {
  return (
    <Alert variant="destructive">
      <AlertTriangleIcon />
      <AlertTitle>This media can't be published</AlertTitle>
      <AlertDescription>{issue}</AlertDescription>
    </Alert>
  );
}

/** The reason some networks won't get the post. It can still be submitted. */
export function MediaWarningAlert({ warning }: { warning: string }) {
  return (
    <Alert>
      <AlertTriangleIcon />
      <AlertTitle>This media won't publish everywhere</AlertTitle>
      <AlertDescription>{warning}</AlertDescription>
    </Alert>
  );
}

function Thumbnail({
  media,
  issue,
  warning,
  sortable,
  onRemove,
}: {
  media: Media;
  issue?: string;
  warning?: string;
  sortable: boolean;
  onRemove?: (url: string) => void;
}) {
  const img = useMediaImage();

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: media.url,
    disabled: !sortable,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group relative size-20 shrink-0 select-none",
        sortable && "cursor-grab touch-none active:cursor-grabbing",
        isDragging && "z-10 opacity-80",
      )}
      {...(sortable ? attributes : {})}
      {...(sortable ? listeners : {})}
      // Keep the focus in the text.
      //
      // dnd-kit would otherwise get the keyboard, and the next space would lift the file.
      onMouseDown={(e) => {
        if (!(e.target as HTMLElement).closest("button")) {
          e.preventDefault();
        }
      }}
      title={issue ?? warning}
      aria-label={sortable ? `Drag to reorder ${media.name ?? "media"}` : undefined}
    >
      {/* Clips the media only, because the handle crosses the edge. */}
      <div
        className={cn(
          "size-full overflow-hidden rounded-md border bg-muted",
          issue && "border-destructive ring-1 ring-destructive",
          !issue && warning && "border-amber-500 ring-1 ring-amber-500",
        )}
      >
        {media.type === "video" ? (
          <VideoPreview src={media.url} className={cn(issue && "opacity-25")} />
        ) : media.type === "document" ? (
          <DocumentPreview name={media.name} className={cn(issue && "opacity-25")} />
        ) : (
          <img
            src={img(media.url, { width: 200 })}
            alt={media.alt ?? ""}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={(e) => {
              if (e.currentTarget.src !== media.url) {
                e.currentTarget.src = media.url;
              }
            }}
            className={cn("h-full w-full object-cover", issue && "opacity-25")}
          />
        )}
      </div>
      {sortable && (
        // A hint only, because the whole tile can be dragged.
        <span
          aria-hidden
          className="pointer-events-none absolute top-0 left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center rounded-sm bg-foreground px-1 text-background opacity-0 transition-opacity group-hover:opacity-100"
        >
          <GripHorizontalIcon className="size-3" />
        </span>
      )}
      {issue && (
        // Ignores the pointer, so the tile below can be dragged.
        <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-destructive">
          <AlertTriangleIcon className="size-8" strokeWidth={2.5} />
          <span className="sr-only">{issue}</span>
        </span>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={() => {
            return onRemove(media.url);
          }}
          // Keep the tile from being dragged by its button.
          onPointerDown={(e) => {
            return e.stopPropagation();
          }}
          onKeyDown={(e) => {
            return e.stopPropagation();
          }}
          className="absolute top-0.5 right-0.5 rounded-full bg-black/60 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        >
          <XIcon className="size-3" />
          <span className="sr-only">Remove {media.name ?? "media"}</span>
        </button>
      )}
    </div>
  );
}
