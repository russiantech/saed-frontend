import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/config.js", () => ({
  API_BASE_URL: "https://api.example.test/api",
  isCrossOriginApi: () => true,
  resolveMediaUrl: (u) => u,
}));

const json = (body, status = 200) => ({
  ok: status < 200 || status >= 300 ? false : true, status,
  headers: { get: () => "application/json" }, text: async () => JSON.stringify(body),
  json: async () => body,
});

describe("cross-site session fallback (Safari/WebKit)", () => {
  let api, session, calls;

  beforeEach(async () => {
    vi.resetModules();
    localStorage.clear();
    calls = [];
    session = await import("../lib/session.js");
    ({ api } = await import("../lib/api.js"));
  });
  afterEach(() => vi.restoreAllMocks());

  function mockServer({ cookieWorks }) {
    vi.stubGlobal("fetch", vi.fn(async (url, init = {}) => {
      calls.push({ url, init });
      if (url.endsWith("/auth/login/")) return json({ user: { id: 1 }, sessionToken: "KEY123" });
      if (url.endsWith("/auth/me/")) {
        const viaHeader = init.headers?.Authorization === "Bearer KEY123";
        return json({ user: cookieWorks || viaHeader ? { id: 1 } : null });
      }
      if (url.endsWith("/csrf/")) return json({ csrfToken: "c" });
      return json({});
    }));
  }

  it("asks the server for the fallback key when signing in cross-site", async () => {
    mockServer({ cookieWorks: true });
    await api("/auth/login/", { method: "POST", body: { email: "a@b.c", password: "x" } });
    const login = calls.find((c) => c.url.endsWith("/auth/login/"));
    expect(JSON.parse(login.init.body).tokenAuth).toBe(true);
  });

  it("discards the key when the cookie works", async () => {
    mockServer({ cookieWorks: true });
    const data = await api("/auth/login/", { method: "POST", body: { email: "a@b.c", password: "x" } });
    expect(data.sessionToken).toBeUndefined();
    expect(session.hasSessionToken()).toBe(false);
  });

  it("keeps the key and sends it as a bearer header when the cookie is dropped", async () => {
    mockServer({ cookieWorks: false });
    await api("/auth/login/", { method: "POST", body: { email: "a@b.c", password: "x" } });
    expect(session.getSessionToken()).toBe("KEY123");
    calls.length = 0;
    const me = await api("/auth/me/");
    expect(me.user).toEqual({ id: 1 });
    expect(calls[0].init.headers.Authorization).toBe("Bearer KEY123");
    // and no CSRF round-trip is needed for header sessions
    await api("/profile/anything/", { method: "POST", body: { a: 1 } });
    expect(calls.some((c) => c.url.endsWith("/csrf/"))).toBe(false);
  });

  it("forgets a stale key when the server rejects it", async () => {
    session.setSessionToken("OLD");
    vi.stubGlobal("fetch", vi.fn(async () => json({ detail: "Your session has expired. Please sign in again." }, 403)));
    await expect(api("/auth/me/")).rejects.toMatchObject({ status: 401 });
    expect(session.hasSessionToken()).toBe(false);
  });
});
