import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { newReportCount } from "@/app/lib/problemReport.server";
import { countUnhandledEnquiries } from "@/app/lib/schoolEnquiries";
import BrandCube from "@/app/components/BrandCube";
import AdminNav from "./AdminNav";
import AdminCrumb from "./AdminCrumb";
import LiveRefresh from "./RefreshButton";
import SkipStaffCounting from "./SkipStaffCounting";
import Wordmark from "./Wordmark";
import { SignOutIcon } from "./icons";
import "./admin.css";

/* /admin: the staff-only management console - schools, organisations,
 * firms and individuals, one portal. One flat permission tier: any staff
 * user (role "staff", or PLATFORM_STAFF_EMAILS) sees and does everything
 * here, same gate as /ai-cleared/ops. Every page underneath still
 * re-checks staff status itself - a page is a public endpoint whatever
 * renders around it. Styling lives in ./admin.css, shared by every page
 * under here and by /admin-login. */
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/admin-login?callbackUrl=%2Fadmin");

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/admin-login" });
  }

  if (!(await isStaffUser(session.user.id))) {
    /* Signed in, but not as staff: say who, and give a way to switch
     * account right here. Without the sign-out this screen is a dead end
     * for anyone whose browser still holds an ordinary customer session. */
    return (
      <div className="admin-ui admin-gate">
        <div className="admin-gate-card">
          <span className="admin-gate-mark"><BrandCube size={44} /></span>
          <p className="admin-gate-kicker">Staff only</p>
          <p className="admin-gate-title">This area is for AlgorithmX staff.</p>
          <p className="admin-gate-who">Signed in as {session.user.email}</p>
          <div className="admin-gate-actions">
            <form action={handleSignOut}>
              <button type="submit" className="ad-btn ad-btn-pri">Sign out and switch account</button>
            </form>
            <Link href="/">Back to the site</Link>
          </div>
        </div>
      </div>
    );
  }

  const email = session.user.email ?? "";
  const initial = email.trim().charAt(0).toUpperCase() || "A";
  /* The red numbers: reports nobody has looked at yet, and enquiries
     nobody has ticked off. */
  const [problems, enquiries] = await Promise.all([newReportCount(), countUnhandledEnquiries()]);

  return (
    <div className="admin-ui">
      <SkipStaffCounting />
      <div className="admin-shell">
        <aside className="admin-side">
          <Link href="/admin" className="admin-brand" aria-label="AlgorithmX admin, overview">
            <BrandCube size={30} />
            <Wordmark />
          </Link>
          <AdminNav counts={{ problems, enquiries }} />
          <div className="admin-account">
            <div className="admin-account-row">
              <span className="admin-avatar" aria-hidden="true">{initial}</span>
              <span className="admin-who"><small>Signed in</small>{email}</span>
            </div>
            <form action={handleSignOut}>
              <button type="submit" className="admin-signout">
                <SignOutIcon /> <span>Sign out</span>
              </button>
            </form>
          </div>
        </aside>
        <div className="admin-body">
          <header className="admin-topbar">
            <AdminCrumb />
            <div className="admin-right">
              <LiveRefresh />
            </div>
          </header>
          <main className="admin-main">{children}</main>
        </div>
      </div>
    </div>
  );
}
