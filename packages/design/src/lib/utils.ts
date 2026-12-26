import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge our own shadows, so they replace each other.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      shadow: [
        { shadow: ["ledge", "ledge-primary", "ledge-destructive", "ledge-sm", "ledge-sm-primary"] },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
