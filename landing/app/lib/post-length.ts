/** The length of a post as X counts it: a link is 23 characters, and most emoji are 2. */
export function xLength(text: string) {
  let length = 0;

  const rest = text.replace(/https?:\/\/\S+|www\.\S+/g, () => {
    length += 23;

    return "";
  });

  for (const char of rest) {
    length += char.codePointAt(0)! > 0xffff ? 2 : 1;
  }

  return length;
}
