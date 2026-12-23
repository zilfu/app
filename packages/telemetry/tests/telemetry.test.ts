import { afterEach, describe, expect, it, vi } from "vitest";
import { writeStoredConsent } from "../src/consent";
import { createTelemetry } from "../src/telemetry";
import type { Telemetry } from "../src/telemetry";

const client = vi.hoisted(() => {
  return {
    init: vi.fn(),
    capture: vi.fn(),
    register: vi.fn(),
    identify: vi.fn(),
    reset: vi.fn(),
    get_property: vi.fn(),
    opt_in_capturing: vi.fn(),
    opt_out_capturing: vi.fn(),
  };
});

vi.mock("posthog-js", () => {
  return { default: client };
});

const controllers: Telemetry[] = [];

function create(options = {}) {
  const telemetry = createTelemetry({ surface: "landing", ...options });

  controllers.push(telemetry);

  return telemetry;
}

afterEach(() => {
  controllers.splice(0).forEach((telemetry) => {
    telemetry.stop();
  });
  vi.clearAllMocks();
});

describe("telemetry lifecycle", () => {
  it("distinguishes a pending choice from an explicit rejection", () => {
    const telemetry = create();

    telemetry.start();
    expect(telemetry.getSnapshot().consent).toBeNull();
    telemetry.setConsent({ analytics: false });
    expect(telemetry.getSnapshot().consent).toEqual({ analytics: false });
  });

  it("disables tracking while impersonating", async () => {
    writeStoredConsent({ analytics: true, marketing: true });

    const telemetry = create({
      disabled: true,
      metaPixelId: "123",
      posthog: {
        key: "ph_test",
        apiHost: "https://ph.example.com",
        uiHost: "https://eu.posthog.com",
      },
    });

    telemetry.pageview(window.location.href);
    telemetry.capture("signed_up");
    expect(telemetry.captureMeta("CompleteRegistration")).toBe(false);
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    expect(client.init).not.toHaveBeenCalled();
    expect(window.fbq).toBeUndefined();
  });

  it("refreshes consent changed on another host when the tab gains focus", () => {
    const telemetry = create({ cookieDomain: "zilfu.app" });

    telemetry.setConsent({ analytics: true });
    writeStoredConsent({ analytics: false }, "zilfu.app");
    window.dispatchEvent(new Event("focus"));

    expect(telemetry.getSnapshot().consent?.analytics).toBe(false);
  });

  it("deduplicates router pageviews, but counts a revisit after navigation", async () => {
    const telemetry = create({
      posthog: {
        key: "ph_test",
        apiHost: "https://ph.example.com",
        uiHost: "https://eu.posthog.com",
      },
    });

    telemetry.pageview("https://app.zilfu.app/");
    telemetry.pageview("https://app.zilfu.app/");
    telemetry.pageview("https://app.zilfu.app/pricing");
    telemetry.pageview("https://app.zilfu.app/");
    await vi.waitFor(() => {
      expect(client.capture).toHaveBeenCalledTimes(3);
    });
  });
});

function tracked(event: string) {
  return window.fbq?.queue?.filter((args) => {
    return args[0] === "track" && args[1] === event;
  });
}

describe("Meta pixel", () => {
  it("loads on the landing site only with marketing consent and counts each view once", () => {
    const telemetry = create({ metaPixelId: "123" });

    telemetry.pageview(window.location.href);
    telemetry.setConsent({ analytics: true, marketing: false });
    expect(window.fbq).toBeUndefined();

    telemetry.setConsent({ analytics: false, marketing: true });
    telemetry.pageview(window.location.href);
    expect(window.fbq?.queue).toEqual([
      ["set", "autoConfig", false, "123"],
      ["init", "123"],
      ["track", "PageView"],
    ]);
    expect(window.fbq?.disablePushState).toBe(true);
    expect(document.querySelectorAll('script[src*="facebook.net"]')).toHaveLength(1);

    telemetry.pageview("https://app.zilfu.app/pricing");
    expect(tracked("PageView")).toHaveLength(2);
  });

  it("keeps app pages from Meta and loads only to report an event", () => {
    const telemetry = create({ surface: "app", metaPixelId: "123" });

    telemetry.setConsent({ analytics: false, marketing: true });
    telemetry.pageview("https://app.zilfu.app/reset-password/token");
    expect(window.fbq).toBeUndefined();

    expect(telemetry.captureMeta("CompleteRegistration", {}, "event-42")).toBe(true);
    telemetry.pageview("https://app.zilfu.app/posts");
    expect(tracked("CompleteRegistration")).toEqual([
      ["track", "CompleteRegistration", {}, { eventID: "event-42" }],
    ]);
    expect(tracked("PageView")).toEqual([]);
  });

  it("asks again when the saved choice never covered marketing", () => {
    writeStoredConsent({ analytics: true });

    const withoutPixel = create();

    withoutPixel.start();
    expect(withoutPixel.getSnapshot().consent?.analytics).toBe(true);

    const withPixel = create({ metaPixelId: "123" });

    withPixel.start();
    expect(withPixel.getSnapshot().consent).toBeNull();
    expect(withPixel.captureMeta("CompleteRegistration")).toBe(false);
  });

  it("revokes a running pixel, purges its cookies and reloads on withdrawal", () => {
    const reload = vi.fn();
    const browser = window;

    vi.stubGlobal("window", {
      location: {
        hostname: "app.zilfu.app",
        protocol: "https:",
        href: "https://app.zilfu.app/",
        reload,
      },
      localStorage: browser.localStorage,
      addEventListener: browser.addEventListener.bind(browser),
      removeEventListener: browser.removeEventListener.bind(browser),
    });
    const telemetry = create({ cookieDomain: "zilfu.app", metaPixelId: "123" });

    telemetry.setConsent({ analytics: true, marketing: true });
    document.cookie = "_fbp=identifier; Path=/; Domain=zilfu.app";
    telemetry.setConsent({ analytics: true, marketing: false });

    expect(window.fbq?.queue).toContainEqual(["consent", "revoke"]);
    expect(document.cookie).not.toContain("_fbp=");
    expect(reload).toHaveBeenCalledOnce();
    expect(telemetry.captureMeta("CompleteRegistration")).toBe(false);
    telemetry.stop();
  });

  it("does not reload when the pixel never ran", () => {
    const telemetry = create({ surface: "app", metaPixelId: "123" });

    telemetry.setConsent({ analytics: false, marketing: true });

    // jsdom reports an unimplemented navigation if this reloads.
    const error = vi.spyOn(console, "error");

    telemetry.setConsent({ analytics: false, marketing: false });
    expect(error).not.toHaveBeenCalled();
  });
});
