import { redirect } from "next/navigation";

/**
 * /desk-ready/office/[job] - the first version's office jobs, retired: every
 * module now does its practice on the practice computer inside the module.
 * A bookmarked job lands on the course home, which also asks for sign-in.
 */
export default function DeskOfficeJobPage() {
  redirect("/desk-ready/course");
}
