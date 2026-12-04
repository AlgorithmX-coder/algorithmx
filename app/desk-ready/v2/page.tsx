import { redirect } from "next/navigation";

/**
 * /desk-ready/v2 - the old address of the rebuilt course's home, used while
 * it was being tested. The home is now the course page itself, so anyone
 * with the old link lands there (it has its own sign-in check).
 */
export default function DeskReadyV2Home() {
  redirect("/desk-ready/course");
}
