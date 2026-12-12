/* @info - Release check: node scripts/check-headers.mjs https://staging.reportlee.app https://api-staging.reportlee.app
 * Exits 1 and names the host and header when a required header is missing. Read only (GET). */
const REQUIRED = [
  "strict-transport-security",
  "x-content-type-options",
  "x-frame-options",
  "referrer-policy",
];
const hosts = process.argv.slice(2);
if (hosts.length === 0) {
  console.error("Usage: node scripts/check-headers.mjs <baseUrl> [...]");
  process.exit(2);
}
let failed = false;
for (const host of hosts) {
  const res = await fetch(host, { redirect: "manual" });
  const missing = REQUIRED.filter((name) => !res.headers.has(name));
  if (missing.length > 0) {
    failed = true;
    console.error(`FAIL ${host} is missing: ${missing.join(", ")}`);
  } else {
    console.log(`OK   ${host}`);
  }
}
process.exit(failed ? 1 : 0);
