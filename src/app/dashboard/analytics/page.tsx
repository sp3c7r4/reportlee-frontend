import { redirect } from "next/navigation";

/* @info - Analytics now lives in the Overview. The old address still works for bookmarks. */
export default function AnalyticsPage() {
  redirect("/dashboard");
}
