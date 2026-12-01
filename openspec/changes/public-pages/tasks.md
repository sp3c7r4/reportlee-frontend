# Tasks

- [x] 1.1 FE legal stand-in pages (AC4)
- [x] 1.2 FE CTAs and pricing links, Watch Demo and See All FAQs (AC2)
- [x] 1.3 FE footer and status badge (AC1)
- [x] 1.4 FE sign-up consent line (AC3)
- [x] 1.5 FE Browser pass
- [ ] 2.1 Owner: supply the real Privacy Policy and Terms of Service text
- [ ] 3.1 Self-review

## Validation

- `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean. `npm test`: see the final run.
- Browser, signed out: 7 call-to-action links found (sign-up, or mailto:hello@reportlee.app); 0 do-nothing buttons left; internal links /login /signup /privacy /terms all 200; footer headings About, Product, Resources, Legal; no "System Operational". Clicking Get Started went to /signup, which shows the consent sentence linking /terms and /privacy. /privacy shows the stand-in text.
- Not exercised: the mailto handoff to a mail client; phone layout of the changed buttons; social links (they point at profiles that may not exist).
