import { telemetryConfig } from "./telemetry-config";

/**
 * The support chat, without its floating button.
 *
 * That button would cover the app's own, so NavSupport opens the chat instead. It loads
 * right away, so an answer can still show up later.
 *
 * It needs no consent, because it stores nothing until the chat is opened.
 */

type CrispSdk = (typeof import("crisp-sdk-web"))["Crisp"];

let loading: Promise<CrispSdk> | null = null;

function websiteId(): string {
  return telemetryConfig().crispWebsiteId ?? "";
}

/** Determine if this server has a support chat. */
export function isSupportChatEnabled(): boolean {
  return websiteId() !== "";
}

/** Loaded separately, because it is large. */
function sdk(): Promise<CrispSdk> {
  loading ??= import("crisp-sdk-web").then(({ Crisp }) => {
    return Crisp;
  });

  return loading;
}

export async function bootSupportChat(): Promise<void> {
  const id = websiteId();

  if (id === "") {
    return;
  }

  const Crisp = await sdk();

  Crisp.configure(id);
  Crisp.chat.hide();

  // Show the button again when there is an answer.
  Crisp.message.onMessageReceived(() => {
    return Crisp.chat.show();
  });
  Crisp.session.onLoaded(() => {
    if (Crisp.chat.unreadCount() > 0) {
      Crisp.chat.show();
    }
  });

  Crisp.chat.onChatClosed(() => {
    return Crisp.chat.hide();
  });
}

export async function openSupportChat(): Promise<void> {
  if (websiteId() === "") {
    return;
  }

  const Crisp = await sdk();

  Crisp.chat.show();
  Crisp.chat.open();
}
