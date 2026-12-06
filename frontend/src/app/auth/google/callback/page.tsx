"use client";

import { GraduationCap, Loader2, Shield } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { ErrorState } from "@/components/states";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { DEPARTMENT_OPTIONS } from "@/types/announcement";

function GoogleCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuth();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const [selectedRole, setSelectedRole] = useState<"student" | "community_admin">("student");
  const [srn, setSrn] = useState("");
  const [classSection, setClassSection] = useState("");
  const [semester, setSemester] = useState("");
  const [department, setDepartment] = useState("");
  const [outlookEmail, setOutlookEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const err = searchParams.get("error");
    const token = searchParams.get("token");
    const isNew = searchParams.get("is_new") === "1";

    if (err) {
      setErrorMsg(err);
      return;
    }
    if (!token) {
      setErrorMsg("Missing authentication token from Google callback.");
      return;
    }

    localStorage.setItem("noir_token", token);
    api.auth
      .me()
      .then((user) => {
        setSession(token, user);
        if (isNew) {
          setSrn(user.srn || "");
          setClassSection(user.class_section || "");
          setSemester(user.semester || "");
          setDepartment(user.department || "");
          setOutlookEmail(user.outlook_email || "");
          setPhone(user.phone || "");
          setNeedsOnboarding(true);
        } else {
          router.replace("/dashboard");
        }
      })
      .catch((e: Error) => {
        localStorage.removeItem("noir_token");
        setErrorMsg(e.message || "Failed to load user profile.");
      });
  }, [router, searchParams, setSession]);

  const handleCompleteOnboarding = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await api.auth.updateProfile({
        role: selectedRole,
        srn,
        class_section: classSection,
        semester,
        department,
        outlook_email: outlookEmail,
        phone,
      });
      setSession(res.access_token, res.user);
      router.replace("/dashboard");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save profile.");
      setSaving(false);
    }
  };

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <ErrorState title="Google Sign-In Error" message={errorMsg} />
        <Link
          href="/login"
          className="mt-4 inline-block rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
        >
          Back to Sign In
        </Link>
      </div>
    );
  }

  if (needsOnboarding) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <form
          onSubmit={handleCompleteOnboarding}
          className="rounded-xl border border-slate-200 bg-white p-7 space-y-5"
        >
          <div>
            <h1 className="text-xl font-bold text-slate-900">Complete Your Student Profile</h1>
            <p className="mt-1 text-xs text-slate-600">
              One-time setup for your first Google sign-in. Future logins will go straight to your
              dashboard.
            </p>
          </div>

          <div className="space-y-2.5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Account Role
            </span>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSelectedRole("student")}
                className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-left ${
                  selectedRole === "student"
                    ? "border-blue-600 bg-blue-50/60"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">Student</p>
                  <p className="mt-0.5 text-[11px] text-slate-600">Join communities &amp; view notices</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedRole("community_admin")}
                className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-left ${
                  selectedRole === "community_admin"
                    ? "border-blue-600 bg-blue-50/60"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">Community Admin</p>
                  <p className="mt-0.5 text-[11px] text-slate-600">Team Lead / Club Manager</p>
                </div>
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">SRN *</label>
              <input
                type="text"
                required
                value={srn}
                onChange={(e) => setSrn(e.target.value)}
                placeholder="e.g., R24CS001"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Class / Section *</label>
              <input
                type="text"
                required
                value={classSection}
                onChange={(e) => setClassSection(e.target.value)}
                placeholder="e.g., CSE-AIML A"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Semester *</label>
              <input
                type="text"
                required
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="e.g., Semester III"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Department *</label>
              <select
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="">Select Department</option>
                {DEPARTMENT_OPTIONS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                College Outlook Email *
              </label>
              <input
                type="email"
                required
                value={outlookEmail}
                onChange={(e) => setOutlookEmail(e.target.value)}
                placeholder="25010800051@reva.edu.in"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Phone (Optional)</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 ..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save &amp; Continue
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 text-sm text-slate-600">
      <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
      <p className="mt-3">Completing Google sign-in...</p>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24 text-sm text-slate-500">Loading...</div>
      }
    >
      <GoogleCallbackInner />
    </Suspense>
  );
}
