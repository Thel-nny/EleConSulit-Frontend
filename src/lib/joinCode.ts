/**
 * Room join codes, as printed on the QR sticker on a room's submeter.
 * Must match the backend (app/core/codes.py): 8 characters, no 0/O/1/I/L.
 */
const JOIN_CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/;

/**
 * Accepts what the camera reads (eleconsulit://join?code=ABCD2345) or what the user
 * types (" abcd-2345 "). Returns "ABCD2345", or null if it is not a room code.
 * Only checks the shape: the backend decides whether the room exists.
 */
export function parseJoinCode(input: string): string | null {
  let text = input.trim();

  // A scanned QR holds a link. Only our own link is accepted, never another app's URL.
  if (text.includes("://")) {
    const match = /^eleconsulit:\/\/join\/?\?(?:.*&)?code=([^&#]+)/i.exec(text);
    if (!match) return null;
    try {
      text = decodeURIComponent(match[1]);
    } catch {
      return null;
    }
  }

  const code = text.replace(/[\s-]/g, "").toUpperCase();
  return JOIN_CODE.test(code) ? code : null;
}

/** ABCD2345 -> ABCD-2345, the way it is printed under the QR. */
export function formatJoinCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}
