import { Button } from "@zilfu/design/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@zilfu/design/empty";
import {
  ArrowDownIcon,
  CalendarDaysIcon,
  ChartNoAxesColumnIcon,
  PenLineIcon,
  SparklesIcon,
} from "lucide-react";
import { type ReactNode, useMemo } from "react";
import { PAGE_SHELL_SCROLLER, PageShell } from "@/components/page-shell";
import {
  AssistantComposer,
  AssistantMessages,
  AssistantRequestError,
  type ChatFailure,
  useAssistantChat,
  useFollowLatest,
} from "@/features/assistant";
import { AppLayout } from "@/layouts/app-layout";
import type { Account } from "@/shared/types";

interface Props {
  /** Whether the server has an API key for its AI provider. */
  enabled: boolean;
  /** The current space's accounts, so a post waiting for confirmation can name them. */
  accounts: { data: Account[] };
  /** The zone a scheduled time is shown in. */
  timezone: string;
  /** The space the page is open in. Null when the person has none. */
  space_id: number | null;
}

/** What to tell the person when a message could not be answered. */
function describeFailure(error: Error | undefined): ChatFailure | null {
  if (!error) {
    return null;
  }

  const status = error instanceof AssistantRequestError ? error.status : null;

  if (status === 429) {
    return {
      message: "You are sending messages too quickly. Wait a minute and try again.",
      action: "retry",
    };
  }

  // Refused for what was sent, so sending it again cannot work.
  if (status === 422 || status === 413) {
    return {
      message: "This chat can't take that message. Start a new chat and try again.",
      action: "reset",
    };
  }

  return { message: "The assistant could not answer. Try again in a moment.", action: "retry" };
}

const SUGGESTIONS = [
  { Icon: PenLineIcon, text: "Draft a post about our latest news for all my accounts" },
  { Icon: CalendarDaysIcon, text: "What is scheduled for this week?" },
  { Icon: ChartNoAxesColumnIcon, text: "Which of my posts did best this month?" },
];

/**
 * The same header as Posts, Approvals and Inbox: the page's name as a small
 * label, and under it the one line that says where things stand.
 */
function Header({ headline, actions }: { headline: string; actions?: ReactNode }) {
  return (
    <header className="flex shrink-0 flex-col gap-4 px-6 pt-5 pb-4">
      <div className="flex min-w-0 flex-col gap-1">
        {/* Below md the layout's bar already names the page. */}
        <h1 className="hidden text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase md:block">
          Assistant
        </h1>
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <p className="text-2xl font-semibold tracking-tight">{headline}</p>
          {actions}
        </div>
      </div>
    </header>
  );
}

function Assistant({ enabled, accounts, timezone, space_id: spaceId }: Props) {
  const { messages, pending, error, send, decide, retry, stop, reset } = useAssistantChat();
  const failure = describeFailure(error);

  // The status and the error sit under the messages, so they move the end too.
  const { scroller, onScroll, following, toLatest } = useFollowLatest(
    useMemo(() => {
      return { messages, pending, error };
    }, [messages, pending, error]),
  );

  // Whoever asks wants the answer, wherever they had scrolled to.
  const ask: typeof send = (content, media) => {
    toLatest();
    send(content, media);
  };

  if (!enabled) {
    return (
      <PageShell variant="card">
        <Header headline="Not set up yet" />
        <Empty className="flex-1">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SparklesIcon />
            </EmptyMedia>
            <EmptyTitle>The assistant is not set up</EmptyTitle>
            <EmptyDescription>
              It needs an API key from an AI provider. Whoever runs this server can turn it on by
              setting <code>ANTHROPIC_API_KEY</code>, or another provider with{" "}
              <code>AI_PROVIDER</code>, in the environment.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </PageShell>
    );
  }

  return (
    <PageShell variant="card">
      <Header
        headline={messages.length === 0 ? "New chat" : "Chat"}
        actions={
          messages.length > 0 && (
            <Button variant="outline" onClick={reset}>
              New chat
            </Button>
          )
        }
      />
      <div ref={scroller} onScroll={onScroll} className={`${PAGE_SHELL_SCROLLER} px-4`}>
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col py-6">
          {messages.length === 0 ? (
            <Empty className="flex-1 px-0">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SparklesIcon />
                </EmptyMedia>
                <EmptyTitle>What would you like to do?</EmptyTitle>
                <EmptyDescription>
                  Ask for a post, a schedule or your numbers. This chat is not saved: it ends when
                  you leave the page.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent className="items-stretch gap-2">
                {SUGGESTIONS.map(({ Icon, text }) => {
                  return (
                    <Button
                      key={text}
                      variant="outline"
                      size="lg"
                      className="h-auto min-h-8 justify-start py-1.5 text-left text-pretty whitespace-normal"
                      onClick={() => {
                        return ask(text);
                      }}
                    >
                      <Icon className="text-muted-foreground" />
                      {text}
                    </Button>
                  );
                })}
              </EmptyContent>
            </Empty>
          ) : (
            <AssistantMessages
              messages={messages}
              pending={pending}
              failure={failure}
              accounts={accounts.data}
              timezone={timezone}
              spaceId={spaceId}
              onDecide={decide}
              onRetry={retry}
              onReset={reset}
            />
          )}
        </div>
      </div>

      <div className="shrink-0 px-4 pb-4">
        <div className="relative mx-auto w-full max-w-3xl">
          {!following && messages.length > 0 && (
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Go to the latest message"
              className="absolute -top-11 left-1/2 -translate-x-1/2"
              onClick={toLatest}
            >
              <ArrowDownIcon />
            </Button>
          )}
          <AssistantComposer
            pending={pending}
            onSend={ask}
            onStop={() => {
              return void stop();
            }}
          />
        </div>
      </div>
    </PageShell>
  );
}

Assistant.layout = (page: React.ReactNode) => {
  return <AppLayout title="Assistant">{page}</AppLayout>;
};

export default Assistant;
