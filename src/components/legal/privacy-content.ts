import type { LegalSection } from "./legal-document";

export const PRIVACY_UPDATED = "1 December 2026";

export const PRIVACY_INTRO =
  "Reportlee is a weekly reporting product for organisations. People write structured reports, reviewers approve them or ask for changes, and Admins manage Spaces and members. This policy explains what personal information Reportlee handles to do that, why, who else sees it, and the choices you have. It is written for the people who use Reportlee, not for lawyers.";

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    paragraphs: [
      'Reportlee is built and operated by Arthurite Integrated Group ("we", "us"). For the information described in this policy, we are the controller of your account details and of how the service itself is run.',
      "Your organisation decides what its people write in their reports. For that report content, your organisation is responsible for what it puts in, and we act on its behalf to store and process it.",
    ],
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    paragraphs: [
      "We collect only what the product needs. It falls into three groups.",
    ],
    list: [
      "Account details you give us: your first and last name, work email address, and a password. Optionally a job title, phone number, short bio, and a profile picture.",
      "Workspace content that you or your colleagues create: reports (accomplishments, challenges, next plans, KPI figures, attachment names and sizes, and tagged colleagues), comments on reports, review decisions and the reasons given, tasks, Space and member records, and invitations.",
      "Technical and security information: sign-in times, your IP address, browser and device type, an approximate location derived from the IP address, and a record of important actions in a Workspace (for example, a report being submitted or a member's role changing).",
    ],
    after: [
      "If your Workspace turns on location tagging, a report can carry the latitude, longitude and accuracy your browser reports when you choose to attach it. Your browser asks for your permission first, and you can submit a report without it.",
      "We do not ask for payment card details in the product today.",
    ],
  },
  {
    id: "how-we-use-it",
    title: "How we use your information",
    list: [
      "To run Reportlee: create and secure your account, show you the reports and screens your role is allowed to see, send the notifications you have not turned off, and keep the audit trail of Workspace changes.",
      "To keep the service safe: verify your email with a one-time code, limit repeated sign-in attempts, detect misuse, and investigate security problems.",
      "To send service messages: verification and sign-in codes, password resets, invitations, and notices about your Workspace. These are not marketing.",
      "To improve reliability: understanding errors and slow screens so we can fix them.",
    ],
    after: [
      "We do not sell your personal information, and we do not use report content to advertise to you.",
    ],
  },
  {
    id: "ai-features",
    title: "AI features",
    paragraphs: [
      "Reportlee has an assistant that can help draft a report and answer questions about reports a person is allowed to see. These features are controlled by a Workspace Admin and are off unless the Workspace's plan includes them and an Admin switches them on.",
      "When AI features are on, the text needed for a request (for example, your draft notes or the report content relevant to a question) is sent to our AI provider to produce the answer. The assistant only receives content the person asking is allowed to see, and what it writes is a suggestion that a person reads before anything is submitted. AI output can be wrong, so check it.",
    ],
  },
  {
    id: "who-sees-it",
    title: "Who can see your information",
    paragraphs: ["Inside Reportlee, access follows roles."],
    list: [
      "Staff see their own reports and the comments on them.",
      "A Head of Space sees reports from their own Space and reviews them.",
      "A Workspace Admin sees the Workspace's members, Spaces, reports and audit log.",
      "Each Workspace is separate. People in one Workspace cannot see another Workspace's data.",
    ],
    after: [
      "Reportlee staff do not read your reports as part of normal operation. Access to production systems is limited to the people who run them and is used to operate and secure the service or to help you when you ask.",
    ],
  },
  {
    id: "service-providers",
    title: "Service providers we use",
    paragraphs: [
      "We use other companies to run parts of the service. They process information only to provide their service to us, and only what is needed.",
    ],
    list: [
      "Cloud hosting and databases, which store the data described above.",
      "Email delivery, which sends verification codes, invitations and notices to your address.",
      "File storage, which holds profile pictures and any files the product stores for you.",
      "An AI provider (DeepSeek, or Cloudflare Workers AI where we have turned it on), used only when AI features are on, as described above.",
    ],
    after: [
      "We may also disclose information when the law requires it, to protect people's safety or our rights, or as part of a merger or sale of the business, in which case we will tell you.",
      "Some providers operate in other countries, so your information may be processed outside the country where you live. We choose providers that protect it to a standard consistent with this policy.",
    ],
  },
  {
    id: "retention",
    title: "How long we keep it",
    list: [
      "Account details are kept while your account is active and removed or anonymised after you delete it, except where we must keep a record for security or legal reasons.",
      "Reports belong to your Workspace and are kept while the Workspace exists. On the free Starter plan only the last 30 days of reports are shown; older reports are kept and appear again if the Workspace upgrades.",
      "When a Workspace stops paying, it moves to a read-only state after a grace period. Nothing is deleted at that point.",
      "Deleted items are removed from view first and purged from our systems on a schedule. Backups expire on their own cycle.",
      "The audit trail of Workspace changes is kept so the Workspace can show who did what, and it holds identifiers and action names rather than report text.",
    ],
  },
  {
    id: "security",
    title: "How we protect it",
    list: [
      "Traffic between your browser and Reportlee is encrypted.",
      "Passwords are stored as one-way hashes, never as plain text.",
      "Verification and sign-in codes are single-use and expire.",
      "Repeated failed sign-ins are limited, and password resets require the emailed code.",
      "Each Workspace's data is separated, and the server checks your role on every request, not only in what the screen shows.",
      "Sensitive values in our logs, such as passwords and codes, are redacted.",
    ],
    after: [
      "No system is perfectly secure. If we learn of a breach that affects your information, we will tell you and the affected organisation as the law requires.",
    ],
  },
  {
    id: "your-choices",
    title: "Your choices and rights",
    paragraphs: ["Depending on where you live, you may have the right to:"],
    list: [
      "see the personal information we hold about you and get a copy;",
      "correct information that is wrong (you can edit most account details yourself);",
      "ask us to delete your account and personal information;",
      "object to or limit some processing, and withdraw consent where we rely on it;",
      "complain to your local data protection authority.",
    ],
    after: [
      "To use any of these rights, write to hello@reportlee.app from the email address on your account. If your request concerns report content, we may need to involve your organisation, because it decides what its reports contain. In your account you can also turn off optional notification categories. Invitations and security notices cannot be turned off.",
    ],
  },
  {
    id: "cookies",
    title: "Cookies and local storage",
    paragraphs: [
      "Reportlee uses your browser's storage to keep you signed in and to remember your choices, such as your theme and whether the sidebar is collapsed. These are needed for the product to work and are not used for advertising or to follow you across other websites.",
      "We do not use third-party advertising cookies. The public pages load a font from a font service, which can see that your browser requested it.",
    ],
  },
  {
    id: "children",
    title: "Children",
    paragraphs: [
      "Reportlee is a workplace product and is not directed at children. If you believe a child has created an account, write to us and we will remove it.",
    ],
  },
  {
    id: "changes",
    title: "Changes to this policy",
    paragraphs: [
      "We may update this policy as the product changes. We will change the date at the top, and for material changes we will tell account holders by email or in the product before the change takes effect.",
    ],
  },
  {
    id: "contact",
    title: "Contact",
    paragraphs: [
      "For anything in this policy, write to hello@reportlee.app. Please include the email address on your account so we can find it.",
    ],
  },
];
