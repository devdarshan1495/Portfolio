import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth-server";
import { listMessages, type ContactMessage } from "@/lib/db";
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
    const hasDbUrl = Boolean(process.env.DATABASE_URL?.trim());
    const hasDbToken = Boolean(process.env.DATABASE_AUTH_TOKEN?.trim());
    initialError = `Database error (DATABASE_URL=${hasDbUrl ? "set" : "missing"}, DATABASE_AUTH_TOKEN=${hasDbToken ? "set" : "missing"}): ${detail}`;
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
