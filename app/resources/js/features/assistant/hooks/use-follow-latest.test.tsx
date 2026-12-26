// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { useFollowLatest } from "./use-follow-latest";

function Chat({ lines }: { lines: number }) {
  const { scroller, onScroll, following, toLatest } = useFollowLatest(lines);

  return (
    <>
      <div
        ref={(element) => {
          if (element) {
            // jsdom has no layout, so each line is 100px and the window is 200px.
            Object.defineProperty(element, "scrollHeight", {
              configurable: true,
              value: lines * 100,
            });
            Object.defineProperty(element, "clientHeight", { configurable: true, value: 200 });
          }

          scroller.current = element;
        }}
        data-testid="scroller"
        onScroll={onScroll}
      />
      {!following && <button onClick={toLatest}>Latest</button>}
    </>
  );
}

function scrollTo(top: number) {
  fireEvent.scroll(screen.getByTestId("scroller"), { target: { scrollTop: top } });
}

it("follows a growing chat until the person scrolls up to read", () => {
  const { rerender } = render(<Chat lines={5} />);
  const scroller = screen.getByTestId("scroller");

  expect(scroller.scrollTop).toBe(500);

  scrollTo(300);
  scrollTo(280);
  rerender(<Chat lines={8} />);

  expect(scroller.scrollTop).toBe(280);

  fireEvent.click(screen.getByText("Latest"));

  expect(scroller.scrollTop).toBe(800);
  expect(screen.queryByText("Latest")).not.toBeInTheDocument();
});

it("follows again once the person is back at the end", () => {
  const { rerender } = render(<Chat lines={5} />);

  scrollTo(300);
  scrollTo(100);
  scrollTo(290);
  rerender(<Chat lines={8} />);

  expect(screen.getByTestId("scroller").scrollTop).toBe(800);
});
