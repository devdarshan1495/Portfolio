import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth-server";
import { getDbDiagnostics, listMessages, type ContactMessage } from "@/lib/db";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  let messages: ContactMessage[] = [];
  let initialError: string | undefined;

  try {
    messages = await listMessages();
  } catch (error) {
    console.error("AdminPage DB error:", error);
    const detail = error instanceof Error ? error.message : "Unknown database error";
    const cause =
      error instanceof Error && error.cause instanceof Error
        ? ` | cause: ${error.cause.message}`
        : "";
    initialError = `Database error (${getDbDiagnostics()}): ${detail}${cause}`;
  }

  return (
    <div className="bg-cream min-h-full">
      <section className="mx-auto max-w-[var(--max-width-content)] px-[var(--spacing-page)] py-12 md:py-16">
        <AdminDashboard
          initialMessages={messages}
          username={session.sub}
          initialError={initialError}
        />
      </section>
    </div>
  );
}
