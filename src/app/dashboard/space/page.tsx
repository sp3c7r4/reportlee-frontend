import type { Metadata } from "next";
import { MySpace } from "@/components/people/my-space";

export const metadata: Metadata = {
  title: "My Space | Reportlee",
  description: "Your Space, its Reports and its members.",
};

export default function MySpacePage() {
  return <MySpace />;
}
