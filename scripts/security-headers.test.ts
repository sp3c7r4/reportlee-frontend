import assert from "node:assert/strict";
import test from "node:test";
import {
  contentSecurityPolicy,
  securityHeaders,
} from "../src/lib/security-headers.ts";

const prod = { apiUrl: "https://api.reportlee.app/api/v1", dev: false };
const names = (headers: { key: string }[]) => headers.map((h) => h.key);

test("every baseline header is present", () => {
  const keys = names(securityHeaders(prod));
  for (const required of [
    "Strict-Transport-Security",
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Referrer-Policy",
    "Permissions-Policy",
  ]) {
    assert.ok(keys.includes(required), `missing ${required}`);
  }
});

test("the policy is report-only until it is switched to enforced", () => {
  assert.ok(
    names(securityHeaders(prod)).includes(
      "Content-Security-Policy-Report-Only",
    ),
  );
  const enforced = names(securityHeaders(prod, { enforceCsp: true }));
  assert.ok(enforced.includes("Content-Security-Policy"));
  assert.ok(!enforced.includes("Content-Security-Policy-Report-Only"));
});

test("geolocation stays allowed for the app itself", () => {
  const value = securityHeaders(prod).find(
    (h) => h.key === "Permissions-Policy",
  )?.value;
  assert.match(value ?? "", /geolocation=\(self\)/);
  assert.match(value ?? "", /camera=\(self\)/);
});

test("connect-src allows the API origin only, without the path", () => {
  const csp = contentSecurityPolicy(prod);
  assert.match(csp, /connect-src 'self' https:\/\/api\.reportlee\.app(;|$)/);
  assert.ok(!csp.includes("/api/v1"));
});

test("production allows no eval and no websocket; development does", () => {
  assert.ok(!contentSecurityPolicy(prod).includes("unsafe-eval"));
  assert.ok(!contentSecurityPolicy(prod).includes("ws://"));
  const dev = contentSecurityPolicy({ ...prod, dev: true });
  assert.ok(dev.includes("unsafe-eval"));
  assert.ok(dev.includes("ws://localhost:*"));
});

test("framing, plugins and base tag are locked down", () => {
  const csp = contentSecurityPolicy(prod);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'self'/);
});

test("a bad API url does not break the policy", () => {
  const csp = contentSecurityPolicy({ apiUrl: "not a url", dev: false });
  assert.match(csp, /connect-src 'self'(;|$)/);
});
