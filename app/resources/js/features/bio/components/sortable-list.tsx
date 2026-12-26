import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVerticalIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export { arrayMove };

type SortableId = string | number;

interface SortableListProps {
  ids: SortableId[];
  onReorder: (oldIndex: number, newIndex: number) => void;
  className?: string;
  children: React.ReactNode;
}

/** A list that can be sorted by dragging. The `ids` must be in the order of its rows. */
export function SortableList({ ids, onReorder, className, children }: SortableListProps) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // A long press, so that a swipe still scrolls.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = ids.indexOf(active.id as SortableId);
    const newIndex = ids.indexOf(over.id as SortableId);

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    onReorder(oldIndex, newIndex);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className={className}>{children}</div>
      </SortableContext>
    </DndContext>
  );
}

interface SortableItemProps {
  id: SortableId;
  className?: string;
  children: React.ReactNode;
}

/**
 * A row that is dragged by its whole surface, or with the keyboard by its handle. A press
 * that doesn't move still clicks what is under it.
 */
export function SortableItem({ id, className, children }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "relative flex touch-manipulation items-center bg-card select-none [-webkit-touch-callout:none]",
        isDragging && "z-10 rounded-lg shadow-lg ring-1 ring-foreground/10",
        className,
      )}
      onMouseDown={listeners?.onMouseDown as React.MouseEventHandler}
      onTouchStart={listeners?.onTouchStart as React.TouchEventHandler}
    >
      <button
        type="button"
        aria-label="Drag to reorder"
        className="z-10 flex h-8 w-5 shrink-0 cursor-grab items-center justify-center rounded-sm text-muted-foreground/50 outline-none hover:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
        {...attributes}
        onKeyDown={listeners?.onKeyDown as React.KeyboardEventHandler}
      >
        <GripVerticalIcon className="size-4" />
      </button>
      {children}
    </div>
  );
}
