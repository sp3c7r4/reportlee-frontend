import { redirect } from "next/navigation";

/* @info - Analytics has its own page. The old address still works for bookmarks. */
export default function MyRecordPage() {
  redirect("/dashboard/analytics");
}
