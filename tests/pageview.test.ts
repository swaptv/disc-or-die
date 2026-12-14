import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import vm from "node:vm";
import { analyticsConfig } from "../src/lib/analytics.ts";

type Sent = { url: string; options: RequestInit; data: { event: string; properties: Record<string, unknown> } };
type Started = { page: () => void; pathOf: (path: string) => string } | null;
type Start = (config: { token?: string; host?: string; ids?: string; site?: string } | null, env: unknown) => Started;

const source = readFileSync(new URL("../public/pageview.js", import.meta.url), "utf8");
const config = { token: "phc_test123", host: "https://us.i.posthog.com", ids: "", site: "disc-or-die" };

function fixture(pathname = "/", nav: Record<string, unknown> = {}) {
  const sandbox = { module: { exports: {} as { start?: Start } }, URL };
  vm.runInNewContext(source, sandbox);
  const storage = new Map<string, string>(), calls: Sent[] = [], timers: (() => void)[] = [];
  const listeners: Record<string, () => void> = {};
  const env = {
    crypto: { randomUUID }, navigator: { userAgent: "Chrome/120", ...nav },
    location: { origin: "https://discordie.swaptv.tokyo", host: "discordie.swaptv.tokyo", pathname },
    document: { referrer: "https://www.google.com/search?q=private" },
    localStorage: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, v); } },
    history: {
      pushState(_s: unknown, _t: string, url: string) { env.location.pathname = url; },
      replaceState(_s: unknown, _t: string, url: string) { env.location.pathname = url; },
    },
    addEventListener: (type: string, fn: () => void) => { listeners[type] = fn; },
    setTimeout: (fn: () => void) => { timers.push(fn); },
    fetch: (url: string, options: RequestInit) => { calls.push({ url, options, data: JSON.parse(String(options.body)) }); return Promise.resolve({ ok: true }); },
  };
  const flush = () => { while (timers.length) timers.shift()!(); };
  const start = (c: typeof config | null) => sandbox.module.exports.start!(c, env);
  return { start, env, calls, storage, listeners, flush };
}

test("sends a page view only for the top page, without query, cookies or the referrer's path", () => {
  const share = fixture("/share");
  share.start(config);
  assert.equal(share.calls.length, 0);
  const { start, calls } = fixture("/");
  start(config);
  assert.equal(calls.length, 1);
  const { url, options, data } = calls[0];
  assert.equal(url, "https://us.i.posthog.com/i/v0/e/");
  assert.equal(options.credentials, "omit");
  assert.equal(data.event, "$pageview");
  assert.equal(data.properties.site, "disc-or-die");
  assert.equal(data.properties.$pathname, "/");
  assert.equal(data.properties.referrer_host, "www.google.com");
  assert.doesNotMatch(JSON.stringify(data), /private/);
});

test("in-app navigation counts only returns to the top page", () => {
  const { start, env, calls, listeners, flush } = fixture("/");
  start(config);
  env.history.pushState(null, "", "/share"); flush();
  env.history.replaceState(null, "", "/share"); flush();
  env.location.pathname = "/"; listeners.popstate(); flush();
  assert.deepEqual(calls.map(c => c.data.properties.$pathname), ["/", "/"]);
});

test("invalid configuration, Do Not Track and Global Privacy Control send nothing", () => {
  const cases: [typeof config | null, Record<string, unknown>][] = [
    [null, {}], [{ ...config, token: "secret" }, {}], [{ ...config, host: "https://evil.example" }, {}],
    [config, { doNotTrack: "1" }], [config, { globalPrivacyControl: true }],
  ];
  for (const [c, nav] of cases) {
    const { start, calls, storage } = fixture("/", nav);
    assert.equal(start(c), null);
    assert.equal(calls.length, 0);
    assert.equal(storage.size, 0);
  }
});

test("the script is only for Vercel Production with a valid public token", () => {
  const ok = { VERCEL_ENV: "production", POSTHOG_TOKEN: "phc_abc123" };
  assert.deepEqual(analyticsConfig(ok), { token: "phc_abc123", host: "https://us.i.posthog.com" });
  for (const env of [{}, { ...ok, VERCEL_ENV: "preview" }, { ...ok, POSTHOG_TOKEN: "phx_personal" }, { ...ok, POSTHOG_HOST: "https://evil.example" }]) {
    assert.equal(analyticsConfig(env), null);
  }
});
