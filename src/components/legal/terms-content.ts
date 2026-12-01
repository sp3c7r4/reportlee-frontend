import type { LegalSection } from "./legal-document";

export const TERMS_UPDATED = "1 December 2026";

export const TERMS_INTRO =
  'These terms are the agreement between you and Arthurite Integrated Group ("we", "us") for using Reportlee, a weekly reporting product for organisations. By creating an account or using Reportlee you agree to them. If you use Reportlee for an organisation, you confirm you are allowed to accept these terms for it.';

export const TERMS_SECTIONS: LegalSection[] = [
  {
    id: "the-service",
    title: "The service",
    paragraphs: [
      "Reportlee lets an organisation set up a Workspace, organise people into Spaces, collect structured reports on a schedule, review them, and see how reporting is going. We may improve, change or retire features over time. If we make a change that significantly reduces what a paid Workspace can do, we will give notice first.",
    ],
  },
  {
    id: "accounts",
    title: "Accounts and security",
    list: [
      "You must give accurate details and keep them up to date. You verify your email with a one-time code.",
      "You are responsible for what happens under your account. Keep your password private, do not share your sign-in codes, and tell us at once if you think someone else has access.",
      "One person, one account. Do not use someone else's account.",
      "You must be old enough to enter a binding agreement where you live, and be using Reportlee for work.",
    ],
  },
  {
    id: "workspaces-and-roles",
    title: "Workspaces and roles",
    paragraphs: [
      "A Workspace belongs to the organisation that created it. People in a Workspace have a role: Staff, Head of Space, or Admin.",
    ],
    list: [
      "Admins decide who is in the Workspace, what role each person has, how Spaces are organised, the reporting schedule, and which optional features are on. An Admin can see the reports in the Workspace and its audit log.",
      "Heads of Space review reports from their own Space.",
      "Staff write their own reports and see the discussion on them.",
    ],
    after: [
      "If you are an Admin, you are responsible for inviting the right people, for removing people who should no longer have access, and for making sure your organisation is entitled to put its reporting data into Reportlee. If you are not an Admin, your Admin controls your access and may be able to see what you submit.",
    ],
  },
  {
    id: "your-content",
    title: "Your content",
    paragraphs: [
      "Reports, comments, files and other material you or your organisation put into Reportlee (\"content\") stay yours or your organisation's. You give us the permission we need to store it, process it and show it to the people your Workspace's roles allow, so that we can provide the service. We do not claim ownership of your content and we do not use it for advertising.",
      "You are responsible for your content. Do not put in anything you do not have the right to share, and do not use reports to store information the law forbids you to hold.",
    ],
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    paragraphs: ["You agree not to:"],
    list: [
      "break the law, or use Reportlee to harass, defame or discriminate against anyone;",
      "upload malware, or try to disrupt, overload or probe the service for weaknesses without our written permission;",
      "try to access another Workspace's data or an account that is not yours;",
      "bypass limits or controls, including seat limits, rate limits and role checks;",
      "copy, resell or reverse engineer the service, except where the law allows it;",
      "use the service to build a competing product.",
    ],
    after: [
      "We may suspend or limit an account that breaks these rules or puts the service or other people at risk. Where we can, we will tell the Workspace Admin first.",
    ],
  },
  {
    id: "ai-features",
    title: "AI features",
    paragraphs: [
      "Where your plan includes them and an Admin has switched them on, AI features can suggest report text and answer questions about reports. Turning them on sends the relevant report text to our AI provider, as described in the Privacy Policy.",
      "AI output is a suggestion. It can be incomplete or wrong. You are responsible for reading it, correcting it, and deciding what is submitted. The assistant does not submit reports for you.",
    ],
  },
  {
    id: "plans-and-payment",
    title: "Plans, trials and payment",
    list: [
      "The Starter plan is free, for up to 10 seats, and shows the last 30 days of reports.",
      "A new Workspace gets a 30 day trial of Team features. After the trial there is a 14 day grace period, and then the Workspace becomes read-only: everyone can still read, and Admins can still manage members and choose a plan. Nothing is deleted.",
      "Paid plans and their prices are shown on our pricing page. The terms of payment, taxes and renewal for a paid plan will be shown to you when you subscribe, and apply from then.",
    ],
    after: [
      "Prices and plan features may change. A change to what you pay takes effect at your next renewal, after we have told you.",
    ],
  },
  {
    id: "availability",
    title: "Availability and support",
    paragraphs: [
      "We work to keep Reportlee available and to fix problems quickly, but we do not promise the service will be uninterrupted or error free. We may take it down for maintenance and will try to do that outside working hours. Support is by email at hello@reportlee.app.",
    ],
  },
  {
    id: "ending",
    title: "Ending your use",
    list: [
      "You can stop using Reportlee at any time. An Admin can ask us to close a Workspace; a person can ask us to delete their account.",
      "We may suspend or end access if you break these terms, if a payment is overdue beyond the grace period, if the law requires it, or if we stop offering the service. Where we can, we will give notice and a chance to take a copy of what you need.",
      "When a Workspace or account is closed, content is handled as the Privacy Policy describes. Sections that by their nature should continue (for example, limits of liability) continue after the agreement ends.",
    ],
  },
  {
    id: "warranty",
    title: "Disclaimers",
    paragraphs: [
      'Reportlee is provided "as is" and "as available". To the extent the law allows, we give no warranties other than those that cannot be excluded, including any warranty that the service will meet your exact needs, or that reports and any AI output are accurate or complete. Reportlee records and presents what people write; it does not check that it is true.',
    ],
  },
  {
    id: "liability",
    title: "Limits of liability",
    paragraphs: [
      "To the extent the law allows, we are not liable for indirect or consequential loss, loss of profit, loss of data, or loss of business that arises from using or being unable to use Reportlee. Our total liability for any claim arising from the service is limited to the amount you paid us for the service in the twelve months before the claim, or, if you use the free plan, to a reasonable amount for direct loss that you can prove.",
      "Nothing in these terms limits liability that cannot be limited by law, such as for fraud or for death or personal injury caused by negligence.",
    ],
  },
  {
    id: "changes",
    title: "Changes to these terms",
    paragraphs: [
      "We may update these terms. We will change the date at the top, and for material changes we will tell account holders by email or in the product before they apply. If you keep using Reportlee after a change takes effect, you accept the new terms. If you do not agree, you can stop using the service.",
    ],
  },
  {
    id: "law",
    title: "Governing law and disputes",
    paragraphs: [
      "These terms are governed by the laws of the jurisdiction in which Arthurite Integrated Group is incorporated, and the courts of that jurisdiction can hear disputes about them, unless the law where you live gives you rights that cannot be waived. We would like to hear about a problem first, so please write to us and give us a chance to put it right.",
    ],
  },
  {
    id: "contact",
    title: "Contact",
    paragraphs: [
      "Write to hello@reportlee.app with any question about these terms.",
    ],
  },
];
