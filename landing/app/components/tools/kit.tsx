import { cn } from "@zilfu/design/utils";
import { Check, Copy, ImageUp, Lock } from "lucide-react";
import { useId, useRef, useState } from "react";
import { buttonClass } from "~/components/ui/button";

/** What the reader puts in on a white sheet, and what comes out next to it. */
export function Board({
  input,
  children,
  className,
}: {
  input: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 items-start gap-3 rounded-3xl bg-mist p-3 sm:rounded-4xl lg:grid-cols-2",
        className,
      )}
    >
      <div className="rounded-2xl bg-white p-5 shadow-float sm:rounded-3xl sm:p-8 lg:sticky lg:top-24">
        {input}
      </div>
      <div className="min-w-0 p-3 sm:p-6">{children}</div>
    </div>
  );
}

const field =
  "w-full rounded-2xl bg-mist px-4.5 text-lg placeholder:text-slate/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azure";

export function Label({
  children,
  hint,
  ...props
}: React.ComponentProps<"label"> & { hint?: string }) {
  return (
    <label className="mb-2 block font-medium tight" {...props}>
      {children}
      {hint && <span className="font-normal text-slate"> {hint}</span>}
    </label>
  );
}

export function TextInput({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(field, "h-13", className)} {...props} />;
}

export function TextArea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(field, "block min-h-56 resize-y py-4 leading-relaxed", className)}
      {...props}
    />
  );
}

const option =
  "flex min-h-11 cursor-pointer items-center rounded-full bg-mist px-4.5 text-[0.9375rem] font-medium tight transition-colors hover:bg-frost has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-azure";

/** One of a few options. */
export function Choice<Value extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value | null;
  onChange: (value: Value) => void;
  className?: string;
}) {
  const name = useId();

  return (
    <fieldset className={className}>
      <legend className="mb-2 font-medium tight">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((item) => {
          return (
            <label key={item.value} className={option}>
              <input
                type="radio"
                className="sr-only"
                name={name}
                checked={item.value === value}
                onChange={() => {
                  onChange(item.value);
                }}
              />
              {item.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** An option that is on or off by itself. */
export function Tick({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className={option}>
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
      {children}
    </label>
  );
}

export function CopyButton({
  text,
  children = "Copy",
  look = "sky",
  className,
}: {
  text: string;
  children?: React.ReactNode;
  look?: "sky" | "ink";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      disabled={!text}
      className={cn(buttonClass(look, "sm"), className)}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => {
          setCopied(false);
        }, 1500);
      }}
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span aria-live="polite">{copied ? "Copied" : children}</span>
    </button>
  );
}

export function Counts({ items }: { items: readonly (readonly [value: number, label: string])[] }) {
  return (
    <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
      {items.map(([value, label]) => {
        return (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-slate">{label}</dt>
            <dd className="text-3xl heading tabular-nums">{value.toLocaleString("en-US")}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function Tip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("mt-6 leading-relaxed text-pretty text-slate", className)}>{children}</p>;
}

export type Tone = "ok" | "warn" | "over";

export const toneText: Record<Tone, string> = {
  ok: "text-slate",
  warn: "text-[#8f5a00]",
  over: "text-[#c22a2a]",
};

export const toneBar: Record<Tone, string> = {
  ok: "bg-azure",
  warn: "bg-[#e39a1c]",
  over: "bg-[#d63a3a]",
};

/** Asks for a picture. It stays on the reader's computer. */
export function DropImage({ label, onFile }: { label: string; onFile: (file: File) => void }) {
  const [over, setOver] = useState(false);

  return (
    <label
      className={cn(
        "flex min-h-[26rem] cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-[#9dbfe4] bg-mist p-8 text-center transition-colors hover:bg-frost has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-azure sm:rounded-4xl",
        over && "border-azure bg-frost",
      )}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => {
        setOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        pick(event.dataTransfer.files, onFile);
      }}
    >
      <input
        type="file"
        accept="image/*"
        aria-label={label}
        className="sr-only"
        onChange={(event) => {
          pick(event.target.files, onFile);
        }}
      />
      <span className="mb-4 grid size-16 place-items-center rounded-2xl bg-white text-azure shadow-float">
        <ImageUp className="size-7" aria-hidden />
      </span>
      <span className="text-3xl heading">Drop a picture here</span>
      <span className="text-lg text-slate">or click to choose one. JPG, PNG or WebP</span>
      <span className="mt-5 flex items-center gap-2 text-slate">
        <Lock className="size-4" aria-hidden /> It never leaves your browser
      </span>
    </label>
  );
}

function pick(files: FileList | null, onFile: (file: File) => void) {
  const file = files?.[0];

  if (file?.type.startsWith("image/")) {
    onFile(file);
  }
}

/** The picture in use, with a way to change it. */
export function ChosenImage({
  name,
  size,
  onFile,
}: {
  name: string;
  size: string;
  onFile: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
      <p>
        <span className="font-medium tight wrap-anywhere">{name}</span>
        <span className="block text-slate">{size}</span>
      </p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          pick(event.target.files, onFile);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        className={buttonClass("sky", "sm")}
        onClick={() => {
          input.current?.click();
        }}
      >
        Change picture
      </button>
    </div>
  );
}
