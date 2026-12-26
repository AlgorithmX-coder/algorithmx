import { auth } from "@/app/lib/auth";
import { packAccess } from "@/app/lib/teacherPackAccess";

/**
 * The teacher pack on its own: the finished A4 document and nothing else, so
 * the pack page can show it in a frame and print exactly its pages.
 *
 * Packs are paid content, so the document is never a public file. It is
 * handed out here, per request, after the same check the pack page makes
 * (app/lib/teacherPackAccess.ts). Signed out goes to the school sign-in, the
 * way the class page does; anything else that is not "open" is not found.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ course: string; n: string }> }) {
  const { course, n } = await params;
  const session = await auth();
  const access = await packAccess(session?.user?.id, course, n);

  if (access.state === "signed-out") {
    const back = encodeURIComponent(`/schools/packs/${encodeURIComponent(course)}/${encodeURIComponent(n)}`);
    return new Response(null, { status: 307, headers: { Location: `/schools/login?callbackUrl=${back}`, "Cache-Control": "no-store" } });
  }
  if (access.state !== "open") {
    return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  }

  const html = await access.pack.load();
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      /* Per teacher, never kept by a shared cache. */
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
