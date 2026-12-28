// Ignore emojis, punctuation and case when comparing.
const plain = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");

export function startsWithHook(caption: string, hook: string) {
  return plain(caption).startsWith(plain(hook));
}
