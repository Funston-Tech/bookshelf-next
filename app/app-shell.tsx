"use client";

import {
  SignInButton,
  SignUpButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import { LibraryProvider } from "@/store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, user } = useUser();

  if (!isLoaded) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <p className="text-sm text-gray-500">Loading your shelf…</p>
      </main>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <h1 className="text-2xl font-semibold">Reading list</h1>
        <p className="mt-4 text-sm text-gray-500">
          Sign in to see your reading list.
        </p>
        <div className="mt-6 flex items-center gap-4 text-sm">
          <SignInButton mode="modal">
            <button type="button" className="underline">
              Sign in
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button type="button" className="underline">
              Create account
            </button>
          </SignUpButton>
        </div>
      </main>
    );
  }

  return (
    <>
      <header className="mx-auto flex max-w-2xl justify-end px-6 pt-4">
        <UserButton userProfileMode="modal" />
      </header>
      <LibraryProvider key={user.id} userId={user.id}>
        {children}
      </LibraryProvider>
    </>
  );
}
