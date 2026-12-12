import { redirect } from "next/navigation";

/* @info - Preferences live under Settings now. The old address still works for bookmarks. */
export default function OldNotificationPreferencesPage() {
  redirect("/dashboard/settings/notifications");
}
