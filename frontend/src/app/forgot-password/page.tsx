"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { apiPost } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await apiPost<{ message: string }>("/auth/forgot-password", { email: email.trim() });
      setMessage(result.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not request password reset");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/login" className="mb-8 inline-flex items-center gap-3">
          <Image src="/synapseos-symbol.png" alt="" width={36} height={40} />
          <span className="font-semibold text-slate-900">SynapseOS</span>
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Reset your password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Enter your company email and we’ll send a secure reset link if the account exists.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-2 block text-xs font-medium text-slate-700">Work email</span>
            <input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="h-11 w-full rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50" />
          </label>
          {message && <p role="status" className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-700">{message}</p>}
          {error && <p role="alert" className="rounded-md bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
          <button disabled={busy} className="h-11 w-full rounded-md bg-[#315efb] text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">{busy ? "Sending…" : "Send reset link"}</button>
        </form>
        <Link href="/login" className="mt-6 block text-center text-xs font-medium text-blue-600 hover:text-blue-700">Back to sign in</Link>
      </section>
    </main>
  );
}
