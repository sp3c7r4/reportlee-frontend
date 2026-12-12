import { redirect } from "next/navigation";

/* @info - There is no Analytics page any more. The old address still works for bookmarks. */
export default function AnalyticsPage() {
  redirect("/dashboard");
}
