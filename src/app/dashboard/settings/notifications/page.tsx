import type { Metadata } from "next";
import { SettingsScreen } from "@/components/settings/settings-screen";

export const metadata: Metadata = {
  title: "Notification preferences | Reportlee",
  description:
    "Choose which notifications reach you. Invitations and security notices cannot be switched off.",
};

export default function NotificationPreferencesPage() {
  return <SettingsScreen initialTab="notifications" />;
}
