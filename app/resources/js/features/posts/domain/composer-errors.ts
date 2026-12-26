import type { Account } from "@/shared/types";

/**
 * Turns the errors of both submit paths into the same list.
 *
 * Inertia returns the errors of a new post by path (`items.0.main.content`), and `$fetch`
 * throws those of an update without that prefix (`content`). Every error is listed, even
 * one without a field.
 */

/** The fields an error can mark. */
export type ComposerField =
  | "account"
  | "content"
  | "media"
  | "comment"
  | "at"
  | "title"
  | "topicTag"
  | "link";

export type ComposerIssue = {
  /** The id that a field's `aria-describedby` points to. */
  id: string;
  message: string;
  /** The field to mark, if there is one. */
  field?: ComposerField;
  /**
   * The accounts the error is about, or none for the whole post.
   *
   * Laravel uses the position in the request, which changes with the selection, so ids
   * are kept instead.
   */
  accountIds: string[];
};

export type ComposerErrors = { issues: ComposerIssue[] };

export const NO_COMPOSER_ERRORS: ComposerErrors = { issues: [] };

/** The composer the error belongs to. The page can have two, so their ids must differ. */
export type ComposerScope = "create" | "edit";

/** Get the id of an error, for `aria-describedby`. */
export function composerIssueId(scope: ComposerScope, position: number): string {
  return `${scope}-composer-issue-${position}`;
}

/**
 * The request that failed.
 *
 * The post and the comment both name their text `content`.
 */
export type ComposerStage = "post" | "comment";

/** The errors the composer adds itself, with the same keys as the server. */
export type ComposerRefusalKey = "items" | "at";

/** The fields to mark, with the id of their error. */
export type ComposerMarks = Partial<Record<ComposerField, string>>;

const ITEM_KEY = /^items\.(\d+)\.(.+)$/;
const MEDIA_KEY = /^(main\.)?media(\.|$)/;
const COMMENT_KEY = /^comment(\.|$)/;

/** Get the field of an error, from its key without the item prefix. */
function fieldFor(rest: string, stage: ComposerStage): ComposerField | undefined {
  if (stage === "comment") {
    return "comment";
  }

  if (rest === "items" || rest === "account_id") {
    return "account";
  }

  if (rest === "content" || rest === "main.content") {
    return "content";
  }

  if (rest === "at") {
    return "at";
  }

  if (MEDIA_KEY.test(rest)) {
    return "media";
  }

  if (COMMENT_KEY.test(rest)) {
    return "comment";
  }

  if (rest === "metadata.title") {
    return "title";
  }

  if (rest === "metadata.topic_tag") {
    return "topicTag";
  }

  if (rest === "metadata.link") {
    return "link";
  }

  /** Not a fallback, because the error may be about any field. */
  return undefined;
}

type RawIssue = { message: string; field?: ComposerField; index?: number };

/** Split a key into its item and its field. */
function classify(key: string, stage: ComposerStage): { field?: ComposerField; index?: number } {
  const match = ITEM_KEY.exec(key);

  return {
    index: match ? Number(match[1]) : undefined,
    field: fieldFor(match ? match[2] : key, stage),
  };
}

/** Get the handles of the accounts, such as `@alpha, @beta`. */
function handles(accountIds: string[], submitted: Account[]): string {
  return accountIds
    .map((id) => {
      return submitted.find((account) => {
        return String(account.id) === id;
      });
    })
    .filter((account): account is Account => {
      return account !== undefined;
    })
    .map((account) => {
      return `@${account.handler}`;
    })
    .join(", ");
}

/**
 * Group the same errors of several accounts.
 *
 * Accounts are only named when the post has more than one.
 */
function toIssues(raw: RawIssue[], submitted: Account[], scope: ComposerScope): ComposerIssue[] {
  const groups = new Map<
    string,
    { message: string; field?: ComposerField; accountIds: string[] }
  >();

  raw.forEach(({ message, field, index }) => {
    const key = `${field ?? ""}::${message}`;
    const group = groups.get(key) ?? { message, field, accountIds: [] };
    const account = index === undefined ? undefined : submitted[index];

    if (account && !group.accountIds.includes(String(account.id))) {
      group.accountIds.push(String(account.id));
    }

    groups.set(key, group);
  });

  const fanOut = submitted.length > 1;

  return [...groups.values()].map((group, position) => {
    const named = fanOut ? handles(group.accountIds, submitted) : "";

    return {
      id: composerIssueId(scope, position),
      message: named === "" ? group.message : `${named} — ${group.message}`,
      field: group.field,
      accountIds: group.accountIds,
    };
  });
}

/**
 * Get the errors of a new post.
 *
 * `submitted` are the accounts that were sent, not the ones selected now.
 */
export function composerErrorsFromForm(
  errors: Record<string, string>,
  submitted: Account[] = [],
  scope: ComposerScope = "create",
): ComposerErrors {
  const raw = Object.entries(errors).map(([key, message]) => {
    const { field, index } = classify(key, "post");

    return { message, field, index };
  });

  return { issues: toIssues(raw, submitted, scope) };
}

/**
 * Get the errors of an update, or null when the server didn't explain the failure.
 *
 * `abort(422)` only has a `message`, without the `errors` that a validation has. When
 * `errors` is empty, the message says nothing useful.
 */
export function composerErrorsFromResponse(
  error: unknown,
  {
    submitted = [],
    stage = "post",
    scope = "create",
  }: { submitted?: Account[]; stage?: ComposerStage; scope?: ComposerScope } = {},
): ComposerErrors | null {
  const failure = error as {
    status?: number;
    data?: { message?: string; errors?: Record<string, string[]> };
  } | null;

  const bag = failure?.data?.errors;

  if (bag) {
    if (Object.keys(bag).length === 0) {
      return null;
    }

    const raw = Object.entries(bag).flatMap(([key, messages]) => {
      return messages.map((message) => {
        return { message, ...classify(key, stage) };
      });
    });

    return { issues: toIssues(raw, submitted, scope) };
  }

  const message = failure?.data?.message;

  if (failure?.status === 422 && typeof message === "string" && message !== "") {
    return { issues: toIssues([{ message }], submitted, scope) };
  }

  return null;
}

/** Get errors without a field, for the review. Its keys would mark the wrong fields. */
export function composerIssuesFromMessages(
  messages: string[],
  scope: ComposerScope = "create",
): ComposerErrors {
  return {
    issues: toIssues(
      messages.map((message) => {
        return { message };
      }),
      [],
      scope,
    ),
  };
}

/**
 * Get the errors that still apply.
 *
 * The ones of deselected accounts don't, and the ones without an account always do.
 */
export function visibleComposerIssues(
  issues: ComposerIssue[],
  selectedIds: string[],
): ComposerIssue[] {
  const selected = new Set(selectedIds);

  return issues.flatMap((issue) => {
    if (issue.accountIds.length === 0) {
      return [issue];
    }

    const kept = issue.accountIds.filter((id) => {
      return selected.has(id);
    });

    if (kept.length === 0) {
      return [];
    }

    return [kept.length === issue.accountIds.length ? issue : { ...issue, accountIds: kept }];
  });
}

/** Get the fields to mark, for each account and overall. */
export function composerMarks(issues: ComposerIssue[]): {
  /** For the post as a whole. */
  shared: ComposerMarks;
  byAccount: Record<string, ComposerMarks>;
  /** Everything in `shared` and `byAccount`. */
  any: ComposerMarks;
} {
  const shared: ComposerMarks = {};
  const byAccount: Record<string, ComposerMarks> = {};
  const any: ComposerMarks = {};

  issues.forEach(({ id, field, accountIds }) => {
    if (!field) {
      return;
    }

    any[field] ??= id;

    if (accountIds.length === 0) {
      shared[field] ??= id;

      return;
    }

    accountIds.forEach((accountId) => {
      byAccount[accountId] ??= {};
      byAccount[accountId][field] ??= id;
    });
  });

  return { shared, byAccount, any };
}
