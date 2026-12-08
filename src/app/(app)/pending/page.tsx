
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";

import { useAuth } from "@/lib/auth-context";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui";

export default function PendingPage() {
  const router = useRouter();

  const {
    user,
    restaurant,
    loading,
    isAdmin,
    authError,
  } = useAuth();

  useEffect(() => {
    if (loading || authError) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (isAdmin) {
      router.replace("/admin");
      return;
    }

    if (restaurant?.status?.toLowerCase() === "approved") {
      router.replace("/dashboard");
      return;
    }

    if (restaurant?.status?.toLowerCase() === "suspended") {
      router.replace("/suspended");
    }
  }, [loading, user, isAdmin, restaurant, authError, router]);

  async function handleLogout() {
    await signOut(auth());
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        Checking your account...
      </main>
    );
  }

  if (authError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-red-600">
            Account verification failed
          </h1>

          <p className="mt-4 text-stone-600">
            {authError}
          </p>

          <Button
            className="mt-6 w-full"
            onClick={() => window.location.reload()}
          >
            Try again
          </Button>

          <Button
            className="mt-3 w-full"
            variant="outline"
            onClick={handleLogout}
          >
            Sign out
          </Button>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        Redirecting to login...
      </main>
    );
  }

  if (isAdmin) {
    return null;
  }

  if (!restaurant) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold">
            Restaurant account not found
          </h1>

          <p className="mt-4 text-stone-600">
            We could not find a restaurant profile linked to this account.
            Please contact the administrator.
          </p>

          <Button
            className="mt-6 w-full"
            variant="outline"
            onClick={handleLogout}
          >
            Sign out
          </Button>
        </div>
      </main>
    );
  }

  if (
    restaurant.status?.toLowerCase() === "approved" ||
    restaurant.status?.toLowerCase() === "suspended"
  ) {
    return null;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
      <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-amber-100 text-3xl">
          ⏳
        </div>

        <h1 className="mt-6 text-2xl font-bold">
          Application Under Review
        </h1>

        <p className="mt-4 leading-7 text-stone-600">
          Your restaurant registration has been received.
          Our administration team is reviewing your application.
          You will be able to access your restaurant dashboard
          once your account has been approved.
        </p>

        <div className="mt-6 rounded-xl bg-stone-50 p-4 text-left">
          <p className="text-sm text-stone-500">
            Restaurant
          </p>

          <p className="font-semibold">
            {restaurant.name}
          </p>

          <p className="mt-3 text-sm text-stone-500">
            Status
          </p>

          <p className="font-semibold text-amber-600">
            {restaurant.status ?? "Pending approval"}
          </p>
        </div>

        <Button
          className="mt-8 w-full"
          variant="outline"
          onClick={handleLogout}
        >
          Sign out
        </Button>
      </div>
    </main>
  );
}
