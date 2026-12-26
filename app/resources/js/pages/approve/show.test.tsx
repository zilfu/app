// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { resetInertia, router, setRouterErrors } from "@/test/inertia";
import ApprovePage from "./show";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

type Props = React.ComponentProps<typeof ApprovePage>;

const review = {
  id: 9,
  version: "9-100",
  publish_now: false,
  scheduled_at: "2027-01-10T09:00:00Z",
  feedback: [],
  post: {
    id: 42,
    content: "Fresh bread every morning.",
    metadata: { post_type: null },
    account: { display_name: "Bakery", handler: "bakery", social: "threads", avatar: null },
    media: [],
    children: [],
    scheduled_comments: [],
  },
} as unknown as Props["reviews"][number];

function open(props: Partial<Props> = {}) {
  render(
    <ApprovePage
      token="secret"
      organization_name="Northlight Studio"
      organization_logo={null}
      space_name="Bakery"
      client_name={null}
      reviews={[review]}
      {...props}
    />,
  );

  return userEvent.setup();
}

beforeEach(() => {
  resetInertia();
  setRouterErrors({});
});

it("asks for a name before the first decision", async () => {
  const user = open();

  await user.click(screen.getByRole("button", { name: "Approve" }));

  expect(router.post).not.toHaveBeenCalled();
  expect(screen.getByText("Enter your name first.")).toBeInTheDocument();
  expect(screen.getByLabelText("Your name")).toHaveFocus();
});

it("approves the version the client is looking at", async () => {
  const user = open({ client_name: "Clara" });

  await user.click(screen.getByRole("button", { name: "Approve" }));

  expect(router.post).toHaveBeenCalledWith(
    "/approve/secret/reviews/9/approve",
    { name: "Clara", version: "9-100", comment: "" },
    expect.anything(),
  );
  expect(screen.getByRole("status")).toHaveTextContent("Approved");
  expect(
    within(screen.getByRole("region", { name: "Done" })).getByText("Fresh bread every morning."),
  ).toBeInTheDocument();
});

it("sends what should change", async () => {
  const user = open({ client_name: "Clara" });

  await user.click(screen.getByRole("button", { name: "Ask for changes" }));
  expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  await user.type(screen.getByLabelText("What should change?"), "Use the new logo");
  await user.click(screen.getByRole("button", { name: "Send" }));

  expect(router.post).toHaveBeenCalledWith(
    "/approve/secret/reviews/9/request-changes",
    { name: "Clara", version: "9-100", comment: "Use the new logo" },
    expect.anything(),
  );
});

it("says that approving publishes a post without a time", () => {
  open({ reviews: [{ ...review, publish_now: true, scheduled_at: null }] });

  expect(screen.getByText("Goes out as soon as you approve it")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Approve & publish" })).toBeInTheDocument();
});

it("explains a decision that came too late", async () => {
  setRouterErrors({ decision: "This post changed while you were looking at it." });
  const user = open({ client_name: "Clara" });

  await user.click(screen.getByRole("button", { name: "Approve" }));

  expect(screen.getByRole("alert")).toHaveTextContent("This post changed");
});

it("opens another post, and keeps nothing of the one before", async () => {
  const other = {
    ...review,
    id: 10,
    version: "10-100",
    post: { ...review.post, id: 43, content: "Closed on Monday." },
  };

  const user = open({ client_name: "Clara", reviews: [review, other] });

  expect(screen.getByRole("heading", { name: "2 posts to approve" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Ask for changes" }));
  await user.click(screen.getByRole("button", { name: /Closed on Monday/ }));

  expect(screen.queryByLabelText("What should change?")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Approve" }));
  expect(router.post).toHaveBeenCalledWith(
    "/approve/secret/reviews/10/approve",
    { name: "Clara", version: "10-100", comment: "" },
    expect.anything(),
  );
});

it("shows what clients asked for before", () => {
  open({ reviews: [{ ...review, feedback: [{ id: 1, author_name: "Clara", body: "New logo" }] }] });

  expect(screen.getByText("New logo")).toBeInTheDocument();
});

it("has a page for a link that was turned off, and one for an empty list", () => {
  open({ token: null, reviews: [] });
  expect(screen.getByText("This link doesn't work anymore")).toBeInTheDocument();

  open({ reviews: [] });
  expect(screen.getByText("Nothing to approve")).toBeInTheDocument();
});
