import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth-server";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <div className="bg-cream min-h-full">
      <section className="mx-auto max-w-md px-[var(--spacing-page)] py-16 md:py-24">
        <p className="font-mono text-xs tracking-widest uppercase text-charcoal/50 mb-3">
          Admin Portal
        </p>
        <h1 className="text-3xl font-bold text-charcoal mb-2">Sign In</h1>
        <p className="text-sm text-charcoal/65 mb-8">
          Enter your administrator credentials to manage contact messages.
        </p>

        <AdminLoginForm />
      </section>
    </div>
  );
}
