"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ErrorState } from "@/components/states";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

function MicrosoftCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuth();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const err = searchParams.get("error");
    const token = searchParams.get("token");

    if (err) {
      setErrorMsg(err);
      return;
    }
    if (!token) {
      setErrorMsg("Missing authentication token from Microsoft callback.");
      return;
    }

    localStorage.setItem("noir_token", token);
    api.auth
      .me()
      .then((user) => {
        setSession(token, user);
        router.replace("/dashboard");
      })
      .catch((e: Error) => {
        localStorage.removeItem("noir_token");
        setErrorMsg(e.message || "Failed to load user profile.");
      });
  }, [router, searchParams, setSession]);

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <ErrorState title="Microsoft Sign-In Error" message={errorMsg} />
        <Link
          href="/login"
          className="mt-4 inline-block rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
        >
          Back to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 text-sm text-slate-600">
      <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
      <p className="mt-3">Completing Microsoft Outlook sign-in...</p>
    </div>
  );
}

export default function MicrosoftCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24 text-sm text-slate-500">Loading...</div>
      }
    >
      <MicrosoftCallbackInner />
    </Suspense>
  );
}
