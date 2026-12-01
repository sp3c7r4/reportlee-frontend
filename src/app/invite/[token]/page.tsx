import type { Metadata } from "next";
import { InviteAccept } from "@/components/invite/invite-accept";

export const metadata: Metadata = {
  title: "Join a workspace | Reportlee",
  description: "Accept your invitation to a Reportlee workspace.",
};

/* @info - Same reason as onboarding: the root layout's TooltipProvider is dynamic. */
export const instant = false;

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <InviteAccept token={token} />;
}
