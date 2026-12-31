/** Turn a file into text. Excel often saves CSV files as UTF-16 or Windows-1252. */
export function decodeCsv(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);

  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(buffer);
  }

  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(buffer);
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-1252").decode(buffer);
  }
}

/** Determine if a file is an Excel workbook, which is a ZIP or an old Office file. */
export function isSpreadsheetFile(buffer: ArrayBuffer): boolean {
  const [a, b] = new Uint8Array(buffer);

  return (a === 0x50 && b === 0x4b) || (a === 0xd0 && b === 0xcf);
}

const DELIMITERS = [",", ";", "\t", "|"];

/** Get the character that separates the cells, from the first record. */
function detectDelimiter(text: string): string {
  const counts = new Map(
    DELIMITERS.map((delimiter) => {
      return [delimiter, 0];
    }),
  );

  let quoted = false;

  for (const char of text) {
    if (char === '"') {
      quoted = !quoted;
    } else if (!quoted && (char === "\n" || char === "\r")) {
      break;
    } else if (!quoted && counts.has(char)) {
      counts.set(char, counts.get(char)! + 1);
    }
  }

  return [...counts.entries()].reduce((best, entry) => {
    return entry[1] > best[1] ? entry : best;
  })[0];
}

/**
 * Split a CSV file into its records.
 *
 * A quoted cell can hold line breaks, delimiters and doubled quotes. Every record keeps
 * its position, even an empty one, so its number matches the row in a spreadsheet.
 */
export function parseCsv(source: string): string[][] {
  const text = source.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(text);
  const records: string[][] = [];

  let record: string[] = [];
  let cell = "";
  let quoted = false;

  const endCell = () => {
    record.push(cell.trim());
    cell = "";
  };

  const endRecord = () => {
    endCell();
    records.push(record);
    record = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (quoted) {
      if (char !== '"') {
        cell += char;
      } else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = false;
      }
    } else if (char === '"' && cell.trim() === "") {
      cell = "";
      quoted = true;
    } else if (char === delimiter) {
      endCell();
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") {
        i++;
      }

      endRecord();
    } else {
      cell += char;
    }
  }

  if (cell !== "" || record.length > 0) {
    endRecord();
  }

  return records;
}

/** Determine if a record has no text at all. */
export function isEmptyRecord(record: string[]): boolean {
  return record.every((cell) => {
    return cell === "";
  });
}
