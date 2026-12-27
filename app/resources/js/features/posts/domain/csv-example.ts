import { DateTime } from "luxon";

/** Write a small file that shows the format, with dates that are still ahead. */
export function exampleCsv(now: Date): string {
  const day = (offset: number) => {
    return DateTime.fromJSDate(now).plus({ days: offset }).toFormat("yyyy-MM-dd");
  };

  return [
    "Date,Network,Text,Images and videos,Link",
    `${day(7)} 09:00,"Instagram, Facebook","A new week, a new roast.",https://example.com/roast.jpg,`,
    `${day(8)} 17:30,LinkedIn,"We're hiring a barista. Know someone?",,https://example.com/jobs`,
    ",Threads,A post without a date becomes a draft.,,",
    "",
  ].join("\r\n");
}
