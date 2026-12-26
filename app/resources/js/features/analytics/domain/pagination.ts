/** Get the page numbers to show, with null for a gap. */
export function pageWindow(current: number, last: number, span = 1): (number | null)[] {
  if (last < 1) {
    return [];
  }

  const pages = new Set<number>([1, last]);

  for (let page = current - span; page <= current + span; page++) {
    if (page >= 1 && page <= last) {
      pages.add(page);
    }
  }

  const window: (number | null)[] = [];
  let previous = 0;

  for (const page of [...pages].toSorted((a, b) => {
    return a - b;
  })) {
    if (previous > 0 && page - previous > 1) {
      window.push(null);
    }

    window.push(page);
    previous = page;
  }

  return window;
}
