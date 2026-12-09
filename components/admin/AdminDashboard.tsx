"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ContactMessage } from "@/lib/db";

interface AdminDashboardProps {
  initialMessages: ContactMessage[];
  username: string;
  initialError?: string;
}

export default function AdminDashboard({
  initialMessages,
  username,
  initialError,
}: AdminDashboardProps) {
  const router = useRouter();
  const [messages, setMessages] = useState<ContactMessage[]>(initialMessages);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(initialError ? { type: "error", text: initialError } : null);

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
    );
  }, [messages, search]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/messages", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) {
        setStatusMsg({ type: "error", text: "Failed to refresh messages." });
        return;
      }
      const data = await res.json();
      setMessages(data.messages || []);
    } catch {
      setStatusMsg({ type: "error", text: "Failed to refresh messages." });
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/messages/${id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) {
        const data = await res.json();
        setStatusMsg({
          type: "error",
          text: data.error || "Failed to delete message.",
        });
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== id));
      setStatusMsg({ type: "success", text: "Message deleted." });
    } catch {
      setStatusMsg({ type: "error", text: "Failed to delete message." });
    } finally {
      setDeletingId(null);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-charcoal/10">
        <div>
          <p className="font-mono text-xs tracking-widest uppercase text-charcoal/50 mb-1">
            Admin Dashboard
          </p>
          <h1 className="text-3xl font-bold text-charcoal">
            Contact Messages
          </h1>
          <p className="mt-1 text-sm text-charcoal/65">
            Signed in as <span className="font-mono font-medium text-charcoal">{username}</span> ·{" "}
            <span data-testid="admin-message-count">
              {filteredMessages.length} {filteredMessages.length === 1 ? "message" : "messages"}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="admin-refresh-button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-4 py-2 text-sm font-mono bg-white border border-charcoal/15 text-charcoal rounded-lg hover:bg-charcoal/5 transition-colors disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
          <button
            type="button"
            data-testid="admin-logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="px-4 py-2 text-sm font-mono bg-charcoal text-cream rounded-lg hover:bg-charcoal/85 transition-colors disabled:opacity-50"
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </div>

      {/* Search / Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <label htmlFor="message-search" className="sr-only">
            Search messages
          </label>
          <input
            id="message-search"
            type="search"
            data-testid="admin-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, subject, or message..."
            className="w-full px-4 py-2.5 bg-white border border-charcoal/15 rounded-lg text-sm text-charcoal placeholder:text-charcoal/40 focus:outline-none focus:ring-2 focus:ring-charcoal/20"
          />
        </div>
        {search && (
          <button
            type="button"
            data-testid="admin-search-clear"
            onClick={() => setSearch("")}
            className="px-4 py-2.5 text-sm font-mono bg-white border border-charcoal/15 text-charcoal rounded-lg hover:bg-charcoal/5 transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Action Status */}
      {statusMsg && (
        <p
          data-testid="admin-action-status"
          role="status"
          className={`text-sm px-4 py-2.5 rounded-lg ${
            statusMsg.type === "success"
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {statusMsg.text}
        </p>
      )}

      {/* Messages List */}
      {filteredMessages.length > 0 ? (
        <div data-testid="admin-messages-list" className="space-y-4">
          {filteredMessages.map((msg) => (
            <article
              key={msg.id}
              data-testid={`admin-message-row-${msg.id}`}
              className="bg-white/80 border border-charcoal/10 rounded-xl p-5 md:p-6 shadow-sm"
            >
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h2
                      data-testid="admin-message-subject"
                      className="text-lg font-semibold text-charcoal"
                    >
                      {msg.subject}
                    </h2>
                    <span
                      data-testid="admin-message-date"
                      className="font-mono text-xs text-charcoal/45"
                    >
                      {msg.created_at}
                    </span>
                  </div>
                  <p className="text-sm text-charcoal/75">
                    <span data-testid="admin-message-name" className="font-medium text-charcoal">
                      {msg.name}
                    </span>{" "}
                    &lt;
                    <span data-testid="admin-message-email" className="font-mono text-xs">
                      {msg.email}
                    </span>
                    &gt;
                  </p>
                  <p
                    data-testid="admin-message-body"
                    className="pt-2 text-sm text-charcoal/85 whitespace-pre-wrap leading-relaxed"
                  >
                    {msg.message}
                  </p>
                </div>

                <div className="flex-shrink-0">
                  <button
                    type="button"
                    data-testid={`admin-delete-button-${msg.id}`}
                    aria-label={`Delete message from ${msg.name}`}
                    onClick={() => handleDelete(msg.id)}
                    disabled={deletingId === msg.id}
                    className="px-3.5 py-2 text-xs font-mono text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
                  >
                    {deletingId === msg.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div
          data-testid="admin-messages-empty"
          className="bg-white/60 border border-charcoal/10 rounded-xl p-10 text-center"
        >
          <p className="text-base font-medium text-charcoal">
            {search ? "No messages match your search." : "No contact messages yet."}
          </p>
        </div>
      )}
    </div>
  );
}
