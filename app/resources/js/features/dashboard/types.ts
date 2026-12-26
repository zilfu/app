/** The types of `App\Services\Analytics\Reporting\DashboardResults`. */

export type ResultPoint = { date: string; value: number | null };

export type ResultFigure = {
  key: string;
  label: string;
  value: number;
  /** "daily" is what each day's posts earned, and "level" is a total such as followers. */
  kind: "daily" | "level";
  points: ResultPoint[];
};

export type ResultsState = "ready" | "never_published" | "quiet" | "collecting" | "unavailable";

export type Results = { state: ResultsState; figures: ResultFigure[] };
