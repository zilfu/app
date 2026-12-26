import { useEffect } from "react";
import { useStorage } from "@/shared/hooks/use-storage";

export type Appearance = "light" | "dark" | "system";

const STORAGE_KEY = "appearance";

function prefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyAppearance(appearance: Appearance): void {
  const isDark = appearance === "dark" || (appearance === "system" && prefersDark());

  document.documentElement.classList.toggle("dark", isDark);
}

function storedAppearance(): Appearance {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '"light"') as Appearance;
  } catch {
    return "light";
  }
}

// Apply the saved theme, and follow the system's when that is selected.
export function initializeAppearance(): void {
  applyAppearance(storedAppearance());

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    return applyAppearance(storedAppearance());
  });
}

export function useAppearance(): [Appearance, (value: Appearance) => void] {
  const [appearance, setAppearance] = useStorage<Appearance>(STORAGE_KEY, "light");

  useEffect(() => {
    return applyAppearance(appearance);
  }, [appearance]);

  return [appearance, setAppearance];
}
