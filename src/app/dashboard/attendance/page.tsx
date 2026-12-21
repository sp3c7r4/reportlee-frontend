import type { Metadata } from "next";
import { AttendanceScreen } from "@/components/attendance/attendance-screen";

export const metadata: Metadata = {
  title: "Attendance | Reportlee",
  description:
    "Check in and out with a photo and a location, and see who is on site.",
};

export default function AttendancePage() {
  return <AttendanceScreen />;
}
