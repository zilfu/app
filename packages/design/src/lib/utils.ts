import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge the custom shadows from styles.css, so `shadow-xs` passed in a
// className replaces `shadow-ledge` instead of both being kept.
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
