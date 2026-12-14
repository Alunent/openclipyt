import { customAlphabet } from "nanoid";

/** URL-safe short ids (~8 chars, ~47 bits). */
const nanoid = customAlphabet("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", 8);

const deleteToken = customAlphabet(
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
  24,
);

export function createClipId(): string {
  return nanoid();
}

export function createDeleteToken(): string {
  return deleteToken();
}

export function extensionForMime(mime: string): string {
  switch (mime) {
    case "video/webm":
      return "webm";
    case "video/mp4":
      return "mp4";
    case "video/quicktime":
      return "mov";
    default:
      return "bin";
  }
}
