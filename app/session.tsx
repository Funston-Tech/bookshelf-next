"use client";

import { useState } from "react";
import { LibraryProvider } from "@/store";
import { useSession } from "@/store/session";

function AuthForm() {
  const { signIn, signUp } = useSession();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSignUp = mode === "sign-up";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = {
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? ""),
    };

    setIsSaving(true);
    setError(null);
    try {
      await (isSignUp ? signUp(input) : signIn(input));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Authentication failed.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <h1 className="text-2xl font-semibold">
        {isSignUp ? "Create your account" : "Sign in to Bookshelf"}
      </h1>
      <p className="mt-2 text-sm text-gray-500">
        Your reading list and notes are private to your account.
      </p>
      <form onSubmit={onSubmit} className="mt-6 space-y-3">
        <label className="block text-sm">
          <span className="mb-1 block">Email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            className="w-full rounded border border-gray-300 px-2 py-1"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block">Password</span>
          <input
            type="password"
            name="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={isSignUp ? 8 : 1}
            required
            className="w-full rounded border border-gray-300 px-2 py-1"
          />
        </label>
        {isSignUp ? (
          <p className="text-xs text-gray-500">
            Use at least 8 characters for your password.
          </p>
        ) : null}
        <button
          type="submit"
          disabled={isSaving}
          className="text-sm underline disabled:text-gray-400"
        >
          {isSaving ? "Please wait…" : isSignUp ? "Sign up" : "Sign in"}
        </button>
        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}
      </form>
      <button
        type="button"
        className="mt-6 text-sm underline"
        onClick={() => {
          setMode(isSignUp ? "sign-in" : "sign-up");
          setError(null);
        }}
      >
        {isSignUp
          ? "Already have an account? Sign in"
          : "Need an account? Sign up"}
      </button>
    </main>
  );
}

export function SessionGate({ children }: { children: React.ReactNode }) {
  const { account, isLoading, signOut } = useSession();
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <p className="text-sm text-gray-500">Loading your account…</p>
      </main>
    );
  }
  if (!account) return <AuthForm />;

  return (
    <>
      <div className="mx-auto flex max-w-2xl items-center justify-between px-6 pt-6 text-sm">
        <span className="truncate pr-4 text-gray-500">{account.email}</span>
        <button
          type="button"
          className="shrink-0 underline"
          onClick={async () => {
            setError(null);
            try {
              await signOut();
            } catch (cause) {
              setError(
                cause instanceof Error ? cause.message : "Sign out failed.",
              );
            }
          }}
        >
          Sign out
        </button>
      </div>
      {error ? (
        <p role="alert" className="mx-auto mt-2 max-w-2xl px-6 text-sm text-red-600">
          {error}
        </p>
      ) : null}
      <LibraryProvider>{children}</LibraryProvider>
    </>
  );
}
