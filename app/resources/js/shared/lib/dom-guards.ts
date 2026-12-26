import * as Sentry from "@sentry/react";

/**
 * Keep React from crashing when something else has changed the DOM.
 *
 * Chrome's translator wraps text nodes in its own elements, so React fails to remove
 * them. Those nodes are no longer in React's tree, so they can be ignored.
 */

/** Reported once per page load, because it happens often. */
let reported = false;
let installed = false;

function reportOnce(operation: string): void {
  if (reported) {
    return;
  }

  reported = true;
  Sentry.captureMessage(
    `DOM mutated outside React (${operation}) — page translation or an extension`,
    "warning",
  );
}

export function installDomGuards(): void {
  if (installed) {
    return;
  }

  installed = true;

  const nativeRemoveChild = Node.prototype.removeChild;
  const nativeInsertBefore = Node.prototype.insertBefore;

  Node.prototype.removeChild = function removeChild<T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) {
      reportOnce("removeChild");

      return child;
    }

    return nativeRemoveChild.call(this, child) as T;
  };

  Node.prototype.insertBefore = function insertBefore<T extends Node>(
    this: Node,
    node: T,
    reference: Node | null,
  ): T {
    // The position is lost, so add the node at the end.
    if (reference !== null && reference.parentNode !== this) {
      reportOnce("insertBefore");

      return this.appendChild(node);
    }

    return nativeInsertBefore.call(this, node, reference) as T;
  };
}
