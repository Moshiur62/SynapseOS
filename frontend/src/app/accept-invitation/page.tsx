"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/api";

export default function AcceptInvitationPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setToken(window.location.hash.slice(1));
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await apiPost("/auth/invitations/accept", { token, name: name.trim(), password });
      router.replace("/login?invitation=accepted");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not accept invitation");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/" className="mb-8 inline-flex items-center gap-3">
          <Image src="/synapseos-symbol.png" alt="" width={36} height={40} />
          <span className="font-semibold text-slate-900">SynapseOS</span>
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Join your workspace</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Set your name and password to activate your invited company account.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-2 block text-xs font-medium text-slate-700">Full name</span>
            <input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="h-11 w-full rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50" />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-medium text-slate-700">Password</span>
            <input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 w-full rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50" />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-medium text-slate-700">Confirm password</span>
            <input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="h-11 w-full rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50" />
          </label>
          {!token && <p role="alert" className="rounded-md bg-amber-50 p-3 text-xs text-amber-800">This invitation link is missing its token. Ask your administrator for a new invitation.</p>}
          {error && <p role="alert" className="rounded-md bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
          <button disabled={busy || !token} className="h-11 w-full rounded-md bg-[#315efb] text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">{busy ? "Activating…" : "Activate account"}</button>
        </form>
      </section>
    </main>
  );
}
