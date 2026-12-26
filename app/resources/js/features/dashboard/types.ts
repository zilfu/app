/**
 * The shape `App\Services\Analytics\Reporting\DashboardResults` serves.
 * `tests/Feature/DashboardTest.php` is the authoritative spec.
 */

export type ResultPoint = { date: string; value: number | null };

export type ResultFigure = {
  key: string;
  label: string;
  value: number;
  /**
   * `daily` is what the posts of each day earned; `level` is a standing count
   * such as followers, known only on the days it was read.
   */
  kind: "daily" | "level";
  points: ResultPoint[];
};

export type ResultsState = "ready" | "never_published" | "quiet" | "collecting" | "unavailable";

export type Results = { state: ResultsState; figures: ResultFigure[] };
