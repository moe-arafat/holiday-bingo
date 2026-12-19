const WRAP_AFTER = /([/()[\].,;:!?\-–—])/;

/**
 * Split goal text so the UI can offer wrap points after punctuation
 * without inserting breaks inside ordinary words.
 */
export function goalWrapParts(text: string): string[] {
  return text.split(WRAP_AFTER).filter((part) => part.length > 0);
}

export function isWrapDelimiter(part: string): boolean {
  return part.length === 1 && WRAP_AFTER.test(part);
}
