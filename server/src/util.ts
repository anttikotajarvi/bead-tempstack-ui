export function safeFilename(input:string, {
  replacement = "_",
  maxLen = 120,
} = {}) {
  // 1) trim + collapse whitespace
  let s = String(input).trim().replace(/\s+/g, " ");

  // 2) remove control chars + Windows-forbidden chars: \ / : * ? " < > | plus NUL
  s = s.replace(/[\u0000-\u001F\u007F]/g, "");
  s = s.replace(/[\\/:*?"<>|]/g, replacement);

  // 3) avoid path traversal / weird segments
  s = s.replace(/\.\.+/g, ".");       // collapse ".."
  s = s.replace(/[\/\\]/g, replacement);

  // 4) Windows: no trailing dot/space
  s = s.replace(/[. ]+$/g, "");

  // 5) Windows reserved device names
  // CON, PRN, AUX, NUL, COM1..9, LPT1..9 (case-insensitive), also with extensions
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(s)) {
    s = `${s}${replacement}`;
  }

  // 6) length cap
  if (s.length > maxLen) s = s.slice(0, maxLen).replace(/[. ]+$/g, "");

  return s || "untitled";
}
