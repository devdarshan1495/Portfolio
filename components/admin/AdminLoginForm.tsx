"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Username and password are required");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      if (res.ok) {
        router.push("/admin");
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error || "Invalid username or password");
        setLoading(false);
      }
    } catch {
      setError("Unable to sign in. Please try again.");
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      data-testid="admin-login-form"
      className="space-y-5 bg-white/70 border border-charcoal/10 rounded-xl p-6 md:p-8 shadow-sm"
    >
      <div>
        <label
          htmlFor="username"
          className="block font-mono text-xs font-semibold tracking-wider uppercase text-charcoal mb-2"
        >
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          data-testid="admin-username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full px-4 py-3 bg-white border border-charcoal/15 rounded-lg text-charcoal placeholder:text-charcoal/30 focus:outline-none focus:ring-2 focus:ring-charcoal/20"
          placeholder="admin"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="block font-mono text-xs font-semibold tracking-wider uppercase text-charcoal mb-2"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          data-testid="admin-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-3 bg-white border border-charcoal/15 rounded-lg text-charcoal placeholder:text-charcoal/30 focus:outline-none focus:ring-2 focus:ring-charcoal/20"
          placeholder="••••••••"
        />
      </div>

      {error && (
        <p
          data-testid="admin-login-error"
          role="alert"
          className="text-sm text-red-700 bg-red-50 border border-red-200 px-4 py-2.5 rounded-lg"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        data-testid="admin-login-submit"
        disabled={loading}
        className="w-full px-6 py-3 bg-charcoal text-cream font-mono text-sm tracking-wide rounded-lg hover:bg-charcoal/85 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? "Signing in..." : "Sign In"}
      </button>
    </form>
  );
}
