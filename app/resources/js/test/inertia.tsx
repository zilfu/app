import type { ReactNode } from "react";
import { useRef, useState } from "react";
import { vi } from "vitest";

/**
 * A small mock of @inertiajs/react for component tests. Every visit succeeds right away.
 *
 * vi.mock("@inertiajs/react", async () => await import("@/test/inertia"));
 */

type VisitCallbacks = {
  onSuccess?: () => void;
  onError?: (errors: Record<string, string>) => void;
  onFinish?: () => void;
};

let routerErrors: Record<string, string> = {};

/** Reject the next router visit with these errors. */
export function setRouterErrors(errors: Record<string, string>) {
  routerErrors = errors;
}

function succeed(options?: VisitCallbacks) {
  if (Object.keys(routerErrors).length > 0) {
    options?.onError?.(routerErrors);
    options?.onFinish?.();

    return;
  }

  options?.onSuccess?.();
  options?.onFinish?.();
}

export const router = {
  get: vi.fn((_url: string, _data?: unknown, options?: VisitCallbacks) => {
    return succeed(options);
  }),
  post: vi.fn((_url: string, _data?: unknown, options?: VisitCallbacks) => {
    return succeed(options);
  }),
  put: vi.fn((_url: string, _data?: unknown, options?: VisitCallbacks) => {
    return succeed(options);
  }),
  patch: vi.fn((_url: string, _data?: unknown, options?: VisitCallbacks) => {
    return succeed(options);
  }),
  delete: vi.fn((_url: string, options?: VisitCallbacks) => {
    return succeed(options);
  }),
  reload: vi.fn((options?: VisitCallbacks) => {
    return succeed(options);
  }),
  visit: vi.fn(),
  on: vi.fn(() => {
    return () => {};
  }),
};

const defaultPageProps = {
  auth: { user: null, spaces: [], paused_organizations: [] },
  flash: {
    new_token: null,
    new_space_id: null,
    oauth_success: null,
    oauth_error: null,
    success: null,
    error: null,
    new_webhook_secret: null,
  },
  self_hosted: false,
  impersonating: false,
  current_space_id: null,
  connected_assistants: [],
  sidebar_accounts: [],
  account_alerts: { disconnected: [], degraded: [] },
  platform_incidents: [],
  failed_posts: false,
  approval_waiting: 0,
  /** As on a server with every OAuth key set. */
  connect_socials: [
    "threads",
    "tiktok",
    "facebook",
    "instagram",
    "pinterest",
    "linkedin",
    "x",
    "youtube",
    "google_business",
  ],
  media: { transform: false, host: null },
  quota: null,
};

let pageProps: Record<string, unknown> = { ...defaultPageProps };
let pageUrl = "/";

/** Set the shared page props, on top of the defaults. */
export function setPageProps(overrides: Record<string, unknown>) {
  pageProps = { ...defaultPageProps, ...overrides };
}

/** Set the current URL. */
export function setPageUrl(url: string) {
  pageUrl = url;
}

/** Reset the page props, the requests and the router's calls. */
export function resetInertia() {
  pageProps = { ...defaultPageProps };
  pageUrl = "/";
  formErrors = {};
  routerErrors = {};
  formRequests.length = 0;
  for (const fn of Object.values(router)) {
    fn.mockClear();
  }
}

export function usePage() {
  return { component: "", props: pageProps, url: pageUrl, version: null } as never;
}

export const usePoll = vi.fn();

/** The forms submitted through useForm(), oldest first. */
export const formRequests: { method: string; url: string; data: Record<string, unknown> }[] = [];

/** Applied when the form is submitted, because a dialog clears its errors when it opens. */
let formErrors: Record<string, string> = {};

/** Reject the next form with these errors, keyed as Laravel does (`items.0.social`). */
export function setFormErrors(errors: Record<string, string>) {
  formErrors = errors;
}

export function useForm<TForm extends Record<string, unknown>>(initial: TForm) {
  const initialRef = useRef(initial);
  const [data, setData] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  /** The last transform() callback, applied to the recorded data. */
  const transformRef = useRef<(data: TForm) => Record<string, unknown>>((current) => {
    return current;
  });

  const submit = (method: string) => {
    return (url: string, options?: VisitCallbacks) => {
      formRequests.push({ method, url, data: transformRef.current(data) });

      if (Object.keys(formErrors).length > 0) {
        setErrors(formErrors);
        options?.onError?.(formErrors);
        options?.onFinish?.();

        return;
      }

      succeed(options);
    };
  };

  return {
    data,
    errors: errors as Partial<Record<keyof TForm, string>>,
    processing: false,
    setData: (key: keyof TForm, value: TForm[keyof TForm]) => {
      return setData((current) => {
        return { ...current, [key]: value };
      });
    },
    reset: (...fields: (keyof TForm)[]) => {
      return setData((current) => {
        return fields.length === 0
          ? initialRef.current
          : {
              ...current,
              ...Object.fromEntries(
                fields.map((f) => {
                  return [f, initialRef.current[f]];
                }),
              ),
            };
      });
    },
    /** As in Inertia, a field is only cleared by its exact name. */
    clearErrors: (...fields: string[]) => {
      return setErrors((current) => {
        return fields.length === 0
          ? {}
          : Object.fromEntries(
              Object.entries(current).filter(([key]) => {
                return !fields.includes(key);
              }),
            );
      });
    },
    setError: (key: string, message: string) => {
      return setErrors((current) => {
        return { ...current, [key]: message };
      });
    },
    transform: (fn: (data: TForm) => Record<string, unknown>) => {
      transformRef.current = fn;
    },
    get: submit("get"),
    post: submit("post"),
    put: submit("put"),
    patch: submit("patch"),
    delete: submit("delete"),
  };
}

export function Deferred({
  children,
}: {
  children: ReactNode;
  data: string | string[];
  fallback?: ReactNode;
}) {
  return <>{children}</>;
}

export function InfiniteScroll({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/** The props that `Link` handles itself, and which React would warn about on an anchor. */
const VISIT_PROPS = new Set([
  "method",
  "data",
  "replace",
  "preserveScroll",
  "preserveState",
  "only",
  "except",
  "headers",
  "queryStringArrayFormat",
  "async",
  "prefetch",
  "cacheFor",
  "onCancelToken",
  "onBefore",
  "onStart",
  "onProgress",
  "onFinish",
  "onCancel",
  "onSuccess",
  "onError",
]);

export function Link({
  href,
  children,
  ...props
}: { href: string | { url: string }; children?: ReactNode } & Record<string, unknown>) {
  const attributes = Object.fromEntries(
    Object.entries(props).filter(([prop]) => {
      return !VISIT_PROPS.has(prop);
    }),
  );

  return (
    <a href={typeof href === "string" ? href : href.url} {...attributes}>
      {children}
    </a>
  );
}

export function Head() {
  return null;
}
