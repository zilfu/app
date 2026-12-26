/**
 * The tour's progress, kept while the user connects an account on another site.
 *
 * `acted` is whether the user has done the step. The progress is stored with the user's
 * id, because the tab may outlive a sign-out.
 */
const PROGRESS_KEY = "zilfu.product-tour";

type Progress = { user: number; step: string; acted: boolean };

// Storage can be blocked, and then the tour starts over.

export function saveTourProgress(progress: Progress) {
  try {
    sessionStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // A connection to another site then starts the tour over.
  }
}

/** Get the user's progress, or null when there is none. */
export function loadTourProgress(user: number): Progress | null {
  try {
    const raw = sessionStorage.getItem(PROGRESS_KEY);
    const progress = raw ? (JSON.parse(raw) as Partial<Progress> | null) : null;

    return progress?.user === user && typeof progress.step === "string"
      ? { user, step: progress.step, acted: progress.acted === true }
      : null;
  } catch {
    return null;
  }
}

export function clearTourProgress() {
  try {
    sessionStorage.removeItem(PROGRESS_KEY);
  } catch {
    // There may be nothing to clear.
  }
}
