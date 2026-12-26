import { BotIcon } from "lucide-react";
import type { ComponentType } from "react";
import { RiOpenaiFill } from "react-icons/ri";
import { SiClaude, SiCursor, SiGooglegemini } from "react-icons/si";
import { VscVscode } from "react-icons/vsc";
import { cn } from "@/shared/lib/utils";

/** Matched on a part of the name, because clients choose their own. The first match wins. */
const LOGOS: {
  match: RegExp;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  color: string;
}[] = [
  { match: /claude/i, icon: SiClaude, color: "text-[#D97757]" },
  { match: /chatgpt|openai|codex/i, icon: RiOpenaiFill, color: "text-foreground" },
  { match: /cursor/i, icon: SiCursor, color: "text-foreground" },
  { match: /vs ?code|visual studio code/i, icon: VscVscode, color: "text-[#007ACC]" },
  { match: /gemini/i, icon: SiGooglegemini, color: "text-[#1C7DFF]" },
];

/** An assistant's logo, or a robot when it has none. */
export function AssistantLogo({ name, className }: { name: string; className?: string }) {
  const logo = LOGOS.find(({ match }) => {
    return match.test(name);
  });

  const Icon = logo?.icon ?? BotIcon;

  return (
    <Icon aria-hidden className={cn("size-4", logo?.color ?? "text-muted-foreground", className)} />
  );
}
