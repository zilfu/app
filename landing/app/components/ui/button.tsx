import { cn } from "@zilfu/design/utils";
import { Link } from "react-router";
import { appUrl } from "~/data/docs";

const base =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap tight transition duration-200 active:scale-[0.98] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-[1.1em] [&_svg]:shrink-0";

const looks = {
  ink: "bg-ink text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_8px_20px_-8px_rgb(11_16_22/0.55)] hover:bg-[#1e2936]",
  sky: "bg-linear-to-b from-[#e3f0fe] to-[#bddbfa] text-deep shadow-[inset_0_1px_0_white,0_1px_2px_rgb(11_42_94/0.12)] hover:to-[#a9d0f8]",
  white: "bg-white text-ink shadow-float hover:bg-mist",
  glass:
    "bg-white/18 text-white ring-1 ring-white/45 ring-inset backdrop-blur-md hover:bg-white/28",
  line: "bg-white text-ink ring-1 ring-line ring-inset hover:bg-mist",
};

const sizes = {
  sm: "h-10 px-4 text-[0.9375rem]",
  md: "h-12 px-5.5 text-base",
  lg: "h-14 px-7 text-[1.0625rem]",
};

export type ButtonLook = keyof typeof looks;

export function buttonClass(look: ButtonLook = "ink", size: keyof typeof sizes = "md") {
  return cn(base, looks[look], sizes[size]);
}

type Props = {
  href: string;
  look?: ButtonLook;
  size?: keyof typeof sizes;
  className?: string;
  children: React.ReactNode;
};

/** A link that looks like a button. Paths of this site load without a full page load. */
export function ButtonLink({ href, look, size, className, children }: Props) {
  const classes = cn(buttonClass(look, size), className);

  // The prices come from the app at request time, so the pricing page is always loaded in full.
  if (href.startsWith("/") && href !== "/pricing") {
    return (
      <Link to={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <a href={href} className={classes}>
      {children}
    </a>
  );
}

/** The one offer of the site, worded the same on every page. */
export function TrialButton({
  look = "ink",
  size,
  className,
  children = "Start 7 days free",
}: Partial<Omit<Props, "href">>) {
  return (
    <ButtonLink href={appUrl("/signup")} look={look} size={size} className={className}>
      {children}
    </ButtonLink>
  );
}
