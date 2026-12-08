import { redirect } from "next/navigation";

/* @info - No backend serves this screen yet, and it only showed sample data. Hidden from the
   nav and redirected here until it is built on real figures. */
export default function Page() {
  redirect("/dashboard");
}
