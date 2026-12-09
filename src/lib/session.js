// Fallback session for browsers that block cross-site cookies (Safari/WebKit on iPhone, iPad and Mac).
//
// Normal case: the server's session cookie just works and nothing is stored here.
// Fallback: right after sign-in the app checks that the cookie really came back; if not, it keeps the server
// session key and sends it as `Authorization: Bearer <key>`. Same server-side session, same expiry, ended on logout.

const KEY = "saed.session";
let memory = "";

export function getSessionToken() {
  if (memory) return memory;
  try { memory = localStorage.getItem(KEY) || ""; } catch { /* storage blocked: memory only */ }
  return memory;
}

export function setSessionToken(token) {
  memory = token || "";
  try {
    if (memory) localStorage.setItem(KEY, memory); else localStorage.removeItem(KEY);
  } catch { /* storage blocked: memory only (lasts until the tab closes) */ }
}

export function clearSessionToken() {
  setSessionToken("");
}

export function hasSessionToken() {
  return Boolean(getSessionToken());
}

/** Headers to add to any request that must carry the session (fetch/XHR) when the fallback is in use. */
export function authHeaders() {
  const t = getSessionToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}
