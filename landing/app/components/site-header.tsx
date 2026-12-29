import { cn } from "@zilfu/design/utils";
import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { TrialButton } from "~/components/ui/button";
import { Logo } from "~/components/ui/logo";
import { NetworkIcon } from "~/components/ui/network-icon";
import { appUrl } from "~/data/docs";
import { audiencePages, productPages, resourcePages, type NavItem } from "~/data/navigation";
import { networks } from "~/data/networks";
import { repositoryUrl } from "~/lib/meta";

type MenuName = "product" | "networks" | "resources";

function MenuLink({ item }: { item: NavItem }) {
  return (
    <Link to={item.to} className="block rounded-xl px-3.5 py-2.5 transition-colors hover:bg-mist">
      <span className="block font-medium tight">{item.label}</span>
      <span className="block text-sm text-slate">{item.blurb}</span>
    </Link>
  );
}

function MenuBody({ name }: { name: MenuName }) {
  if (name === "networks") {
    return (
      <div className="grid w-[30rem] grid-cols-2 gap-1">
        {networks.map((item) => {
          return (
            <Link
              key={item.key}
              to={item.to}
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-colors hover:bg-mist"
            >
              <NetworkIcon name={item.key} className="size-5" />
              <span>
                <span className="block font-medium tight">{item.name}</span>
                <span className="block text-sm text-slate">{item.formats}</span>
              </span>
            </Link>
          );
        })}
      </div>
    );
  }

  if (name === "resources") {
    return (
      <div className="grid w-72 gap-1">
        {resourcePages.map((item) => {
          return <MenuLink key={item.to} item={item} />;
        })}
      </div>
    );
  }

  return (
    <div className="grid w-[46rem] grid-cols-3 gap-1">
      {productPages.map((item) => {
        return <MenuLink key={item.to} item={item} />;
      })}
    </div>
  );
}

const menus: { name: MenuName; label: string }[] = [
  { name: "product", label: "Product" },
  { name: "networks", label: "Networks" },
  { name: "resources", label: "Resources" },
];

function DesktopNav() {
  const [open, setOpen] = useState<MenuName | null>(null);
  const root = useRef<HTMLElement>(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(null);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(null);
      }
    }

    function onPress(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) {
        setOpen(null);
      }
    }

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  const plain = "rounded-full px-3.5 py-2 transition-colors hover:bg-mist";

  return (
    <nav
      ref={root}
      aria-label="Main navigation"
      className="hidden items-center text-[0.9375rem] font-medium tight lg:flex"
    >
      {menus.map((menu) => {
        const shown = open === menu.name;

        return (
          <div
            key={menu.name}
            className="relative"
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                setOpen(menu.name);
              }
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") {
                setOpen(null);
              }
            }}
          >
            <button
              type="button"
              aria-expanded={shown}
              aria-controls={`menu-${menu.name}`}
              className={cn(plain, "flex cursor-pointer items-center gap-1", shown && "bg-mist")}
              onClick={(event) => {
                // A mouse has already opened the menu by pointing at it, so a click must not
                // close it again. Only the keyboard and touch toggle.
                const mouse = (event.nativeEvent as PointerEvent).pointerType === "mouse";

                setOpen(shown && !mouse ? null : menu.name);
              }}
            >
              {menu.label}
              <ChevronDown
                className={cn("size-3.5 text-haze transition-transform", shown && "rotate-180")}
                aria-hidden
              />
            </button>
            <div
              id={`menu-${menu.name}`}
              className={cn("absolute top-full left-0 pt-4", !shown && "hidden")}
            >
              <div className="rounded-3xl bg-white p-2.5 shadow-lift ring-1 ring-line">
                <MenuBody name={menu.name} />
              </div>
            </div>
          </div>
        );
      })}
      <Link to="/for/agencies" className={plain}>
        Agencies
      </Link>
      <a href="/pricing" className={plain}>
        Pricing
      </a>
    </nav>
  );
}

function PhoneGroup({ title, items }: { title: string; items: { label: string; to: string }[] }) {
  return (
    <div>
      <p className="text-sm font-medium text-slate">{title}</p>
      <ul className="mt-2 grid grid-cols-2 gap-x-4">
        {items.map((item) => {
          return (
            <li key={item.to}>
              <Link to={item.to} className="flex min-h-11 items-center font-medium tight">
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PhoneNav() {
  const menu = useRef<HTMLDetailsElement>(null);
  const location = useLocation();

  useEffect(() => {
    menu.current?.removeAttribute("open");
  }, [location.pathname]);

  return (
    <details ref={menu} className="group lg:hidden">
      <summary
        aria-label="Menu"
        className="grid size-11 cursor-pointer list-none place-items-center rounded-full bg-mist [&::-webkit-details-marker]:hidden"
      >
        <Menu className="size-5 group-open:hidden" aria-hidden />
        <X className="hidden size-5 group-open:block" aria-hidden />
      </summary>
      <nav
        aria-label="Mobile navigation"
        className="absolute inset-x-0 top-full mt-2 grid max-h-[calc(100svh-6rem)] gap-6 overflow-y-auto rounded-3xl bg-white p-6 shadow-lift ring-1 ring-line"
      >
        <PhoneGroup title="Product" items={productPages} />
        <PhoneGroup
          title="Networks"
          items={networks.map((item) => {
            return { label: item.name, to: item.to };
          })}
        />
        <PhoneGroup title="Who it's for" items={audiencePages} />
        <PhoneGroup title="Resources" items={resourcePages} />
        <div className="grid grid-cols-2 gap-x-4 border-t border-line pt-4 font-medium">
          <a href="/pricing" className="flex min-h-11 items-center">
            Pricing
          </a>
          <a
            href={repositoryUrl}
            target="_blank"
            rel="noopener"
            className="flex min-h-11 items-center"
          >
            GitHub
          </a>
          <a href={appUrl("/signin")} className="flex min-h-11 items-center">
            Sign in
          </a>
        </div>
        <TrialButton className="w-full" />
      </nav>
    </details>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-3 z-50 px-3 sm:top-4 sm:px-5">
      <div className="relative mx-auto flex max-w-[72rem] items-center gap-2 rounded-full bg-white/92 p-1.5 pl-3 shadow-float ring-1 ring-line/80 backdrop-blur-xl sm:pl-4">
        <Link
          to="/"
          className="mr-auto flex items-center gap-2.5 rounded-full py-1 pr-3 text-xl font-semibold tracking-[-0.03em] lg:mr-3"
        >
          <Logo />
          Zilfu
        </Link>
        <DesktopNav />
        <div className="flex items-center gap-1 lg:ml-auto">
          <a
            href={appUrl("/signin")}
            className="hidden rounded-full px-3.5 py-2 text-[0.9375rem] font-medium tight transition-colors hover:bg-mist sm:block"
          >
            Sign in
          </a>
          <TrialButton size="sm" className="h-11 max-[22rem]:hidden">
            Start free
          </TrialButton>
          <PhoneNav />
        </div>
      </div>
    </header>
  );
}
