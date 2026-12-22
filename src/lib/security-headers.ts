/**
 * @info - The response headers every page carries. A pure function so it is tested without Next.
 * The CSP is Report-Only until a full pass over every screen shows no violation, then it is enforced.
 */

export type HeaderEnv = {
  /** NEXT_PUBLIC_API_URL, or empty. Only its origin is allowed, never a second constant. */
  apiUrl: string;
  dev: boolean;
};

export type Header = { key: string; value: string };

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

export function contentSecurityPolicy(env: HeaderEnv): string {
  const api = originOf(env.apiUrl);
  const connect = ["'self'", ...(api ? [api] : [])];
  // Next's dev server needs eval and a websocket for hot reload. Production gets neither.
  if (env.dev) connect.push("ws://localhost:*", "http://localhost:*");
  return [
    "default-src 'self'",
    // shortcut: 'unsafe-inline' for scripts until nonces are wired (Cache Components limits dynamic
    // rendering); tighten when the report-only run lists no inline violation.
    `script-src 'self' 'unsafe-inline'${env.dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline' https://api.fontshare.com",
    "font-src 'self' https://cdn.fontshare.com",
    "img-src 'self' data: blob: https://images.unsplash.com https://cdn.reportlee.app",
    `connect-src ${connect.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function securityHeaders(
  env: HeaderEnv,
  options: { enforceCsp?: boolean } = {},
): Header[] {
  return [
    {
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // The Report form can ask for the person's location, so the app itself keeps geolocation.
    {
      key: "Permissions-Policy",
      value: "camera=(self), microphone=(), geolocation=(self)",
    },
    {
      key: options.enforceCsp
        ? "Content-Security-Policy"
        : "Content-Security-Policy-Report-Only",
      value: contentSecurityPolicy(env),
    },
  ];
}
