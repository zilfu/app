import { Button } from "@zilfu/design/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@zilfu/design/dropdown-menu";
import { Switch } from "@zilfu/design/switch";
import { EllipsisIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { useConfirmation } from "@/shared/hooks/use-confirmation";
import { cn } from "@/shared/lib/utils";
import {
  BLOCK_TYPES,
  blockSubtitle,
  blockTitle,
  blockType,
  contentBlocks,
  type ContentBlockType,
} from "../domain/blocks";
import type { BioBlock } from "../types";
import { useDeleteBioBlock } from "../use-cases/use-delete-bio-block";
import { useReorderBioBlocks } from "../use-cases/use-reorder-bio-blocks";
import { useToggleBioBlockVisibility } from "../use-cases/use-toggle-bio-block-visibility";
import { BioBlockDialog, type BlockTarget } from "./bio-block-dialog";
import { BioPanel, BioSectionHeader } from "./bio-layout";
import { arrayMove, SortableItem, SortableList } from "./sortable-list";

/** Links take turns, so that a list of them is easy to scan. */
const LINK_TILES = [
  "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
];

const EMBED_TILE = "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300";

/** What is on the page below the social icons, in its order. */
export function BioLinksSection({ blocks }: { blocks: BioBlock[] }) {
  const [items, setItems] = useState<BioBlock[]>(() => {
    return contentBlocks(blocks);
  });

  const [target, setTarget] = useState<BlockTarget | null>(null);
  const { reorder } = useReorderBioBlocks();

  useEffect(() => {
    setItems(contentBlocks(blocks));
  }, [blocks]);

  const onReorder = (oldIndex: number, newIndex: number) => {
    const next = arrayMove(items, oldIndex, newIndex);

    setItems(next);

    reorder(
      next.map((block) => {
        return block.id;
      }),
      {
        onError: () => {
          return setItems(contentBlocks(blocks));
        },
      },
    );
  };

  return (
    <>
      <BioSectionHeader title="Links" description="Drag them into the order people see.">
        <AddMenu
          onAdd={(type) => {
            return setTarget({ type, block: null });
          }}
        />
      </BioSectionHeader>

      <BioPanel>
        {items.length === 0 ? (
          <button
            type="button"
            onClick={() => {
              return setTarget({ type: "link", block: null });
            }}
            className="flex h-32 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <PlusIcon className="size-4" />
            Add your first link
          </button>
        ) : (
          <SortableList
            ids={items.map((block) => {
              return block.id;
            })}
            onReorder={onReorder}
            className="flex flex-col divide-y"
          >
            {items.map((block) => {
              return (
                <SortableItem
                  key={block.id}
                  id={block.id}
                  className="h-17 gap-1.5 pr-2.5 pl-2 first:rounded-t-xl last:rounded-b-xl"
                >
                  <BlockRow
                    block={block}
                    onEdit={() => {
                      return setTarget({
                        type: block.type as ContentBlockType,
                        block,
                      });
                    }}
                  />
                </SortableItem>
              );
            })}
          </SortableList>
        )}
      </BioPanel>

      <BioBlockDialog
        target={target}
        onClose={() => {
          return setTarget(null);
        }}
      />
    </>
  );
}

function AddMenu({ onAdd }: { onAdd: (type: ContentBlockType) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button">
          <PlusIcon />
          Add
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {BLOCK_TYPES.map(({ type, label, icon: Icon }) => {
          return (
            <DropdownMenuItem
              key={type}
              onSelect={() => {
                return onAdd(type);
              }}
            >
              <Icon />
              {label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function BlockRow({ block, onEdit }: { block: BioBlock; onEdit: () => void }) {
  const { confirm } = useConfirmation();
  const { remove } = useDeleteBioBlock();
  const { toggle } = useToggleBioBlockVisibility();
  const title = blockTitle(block);

  const onDelete = async () => {
    if (
      await confirm({
        message: `Delete "${title}"?`,
        description: "To take it off the page for a while, switch it off instead.",
        confirmLabel: "Delete",
        destructive: true,
      })
    ) {
      remove(block);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label={`Edit ${title}`}
        onClick={onEdit}
        className={cn(
          "flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 rounded-lg py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          !block.is_visible && "opacity-50",
        )}
      >
        <BlockTile block={block} />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{title}</span>
          <span className="truncate text-[0.8125rem] text-muted-foreground">
            {blockSubtitle(block)}
          </span>
        </span>
      </button>
      <Switch
        size="sm"
        aria-label={`Show ${title}`}
        checked={block.is_visible}
        onCheckedChange={() => {
          return toggle(block);
        }}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label={`More for ${title}`}>
            <EllipsisIcon className="text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-32">
          <DropdownMenuItem onSelect={onEdit}>
            <PencilIcon />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2Icon />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function BlockTile({ block }: { block: BioBlock }) {
  const { type, image_url } = block;
  const { icon: Icon } = blockType(type);

  if (type === "image" && image_url) {
    return <img src={image_url} alt="" className="size-10 shrink-0 rounded-lg object-cover" />;
  }

  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground",
        type === "link" && LINK_TILES[block.id % LINK_TILES.length],
        type === "embed" && EMBED_TILE,
      )}
    >
      <Icon className="size-4.5" />
    </span>
  );
}
