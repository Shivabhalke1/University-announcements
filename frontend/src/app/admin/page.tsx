"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  FileText,
  FileUp,
  GraduationCap,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Type,
  UserPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type DragEvent, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/states";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { manualTextSchema, type ManualTextFormValues } from "@/lib/schemas";
import {
  ANNOUNCEMENT_CATEGORIES,
  DEPARTMENT_OPTIONS,
  type Announcement,
  type PDFPreviewResponse,
  type PriorityLevel,
} from "@/types/announcement";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ADMIN_ROLES = new Set(["superadmin", "general_admin", "dept_admin", "college_admin"]);

export default function AdminPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, loading: authLoading, setSession } = useAuth();

  // Locked Admin Sign-In form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"notices" | "students" | "superadmin">("notices");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [edits, setEdits] = useState<
    Record<string, { category: string; priority: PriorityLevel }>
  >({});

  // Push Notice state
  const [mode, setMode] = useState<"pdf" | "text">("pdf");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState<PDFPreviewResponse | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [noticeScope, setNoticeScope] = useState<
    "university" | "department" | "class_section" | "placements"
  >("university");
  const [targetDept, setTargetDept] = useState("");

  // Student directory search/filter
  const [studentQuery, setStudentQuery] = useState("");
  const [studentDeptFilter, setStudentDeptFilter] = useState("");

  // Super Admin create admin state
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<"dept_admin" | "general_admin">("dept_admin");
  const [newAdminDept, setNewAdminDept] = useState<string>(DEPARTMENT_OPTIONS[0]);

  const isAdmin = Boolean(user && ADMIN_ROLES.has(user.role));
  const isSuperAdmin = user?.role === "superadmin";
  const isDeptAdmin = user?.role === "dept_admin";
  const isGeneralAdmin = user?.role === "general_admin";

  const {
    register,
    handleSubmit,
    reset: resetTextForm,
    formState: { errors },
  } = useForm<ManualTextFormValues>({
    resolver: zodResolver(manualTextSchema),
    defaultValues: { title: "", text: "" },
  });

  const listQuery = useQuery({
    queryKey: ["admin-announcements", user?.id],
    queryFn: () => api.listAnnouncements({ page: 1, page_size: 50, include_drafts: true }),
    enabled: isAdmin,
  });

  const studentsQuery = useQuery({
    queryKey: ["admin-students", studentDeptFilter, studentQuery, user?.id],
    queryFn: () =>
      api.admin.students({
        department: isDeptAdmin ? undefined : studentDeptFilter || undefined,
        q: studentQuery.trim() || undefined,
      }),
    enabled: isAdmin && activeTab === "students",
  });

  const adminsQuery = useQuery({
    queryKey: ["superadmin-admins", user?.id],
    queryFn: api.superadmin.listAdmins,
    enabled: isSuperAdmin && activeTab === "superadmin",
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-announcements"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-deadlines"] });
    queryClient.invalidateQueries({ queryKey: ["history-announcements"] });
  };

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await api.auth.login({ email: loginEmail, password: loginPassword });
      if (!ADMIN_ROLES.has(res.user.role)) {
        setLoginError("This account is a Student account and does not have Admin access.");
        setLoginLoading(false);
        return;
      }
      setSession(res.access_token, res.user);
      if (res.user.role === "dept_admin") {
        setNoticeScope("department");
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Invalid admin credentials.");
    } finally {
      setLoginLoading(false);
    }
  };

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      category,
      priority,
      is_published,
    }: {
      id: string;
      category?: string;
      priority?: PriorityLevel;
      is_published?: boolean;
    }) => api.updateAnnouncementAdmin(id, { category, priority, is_published }),
    onSuccess: () => {
      setErrorMsg(null);
      setFeedback("Announcement updated successfully.");
      invalidateAll();
    },
    onError: (err: Error) => {
      setFeedback(null);
      setErrorMsg(err.message);
    },
  });

  const retryAiMutation = useMutation({
    mutationFn: (id: string) => api.summarizeAnnouncement(id),
    onSuccess: (updated) => {
      setErrorMsg(null);
      setFeedback(`AI summary generated for "${updated.title}".`);
      invalidateAll();
    },
    onError: (err: Error) => {
      setFeedback(null);
      setErrorMsg(err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteAnnouncement(id),
    onSuccess: () => {
      setErrorMsg(null);
      setFeedback("Announcement deleted successfully.");
      invalidateAll();
    },
    onError: (err: Error) => {
      setFeedback(null);
      setErrorMsg(err.message);
    },
  });

  const createAdminMutation = useMutation({
    mutationFn: () =>
      api.superadmin.createAdmin({
        name: newAdminName,
        email: newAdminEmail,
        password: newAdminPassword,
        role: newAdminRole,
        department: newAdminRole === "dept_admin" ? newAdminDept : undefined,
      }),
    onSuccess: (created) => {
      setErrorMsg(null);
      setFeedback(`Created ${created.role} account for ${created.email}.`);
      setNewAdminName("");
      setNewAdminEmail("");
      setNewAdminPassword("");
      queryClient.invalidateQueries({ queryKey: ["superadmin-admins"] });
    },
    onError: (err: Error) => {
      setFeedback(null);
      setErrorMsg(err.message);
    },
  });

  const deleteAdminMutation = useMutation({
    mutationFn: (id: string) => api.superadmin.deleteAdmin(id),
    onSuccess: () => {
      setErrorMsg(null);
      setFeedback("Admin account and all related records deleted.");
      queryClient.invalidateQueries({ queryKey: ["superadmin-admins"] });
      queryClient.invalidateQueries({ queryKey: ["admin-students"] });
    },
    onError: (err: Error) => {
      setFeedback(null);
      setErrorMsg(err.message);
    },
  });

  const deleteStudentMutation = useMutation({
    mutationFn: (id: string) => api.superadmin.deleteUser(id),
    onSuccess: () => {
      setErrorMsg(null);
      setFeedback("Student account and all related records completely deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin-students"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin-admins"] });
    },
    onError: (err: Error) => {
      setFeedback(null);
      setErrorMsg(err.message);
    },
  });

  const validateAndSelectFile = (file: File | null) => {
    setErrorMsg(null);
    setPreview(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setErrorMsg("Unsupported file type. Please select a valid PDF document (.pdf).");
      return;
    }
    if (file.size === 0) {
      setErrorMsg("The selected PDF file is empty.");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg("File exceeds the 10 MB size limit.");
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    validateAndSelectFile(e.dataTransfer.files?.[0] || null);
  };

  const handlePreviewPdf = async () => {
    if (!selectedFile) return;
    setErrorMsg(null);
    setIsPreviewing(true);
    try {
      const data = await api.previewPdf(selectedFile);
      setPreview(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to extract PDF text.");
    } finally {
      setIsPreviewing(false);
    }
  };

  const resolvedScope = isDeptAdmin
    ? noticeScope === "class_section"
      ? "class_section"
      : "department"
    : isGeneralAdmin
    ? noticeScope === "placements"
      ? "placements"
      : "university"
    : noticeScope;

  const resolvedDept = isDeptAdmin
    ? user?.department || undefined
    : isSuperAdmin && (resolvedScope === "department" || resolvedScope === "class_section")
    ? targetDept || undefined
    : undefined;

  const handleUploadPdf = async () => {
    if (!selectedFile) return;
    setErrorMsg(null);
    setFeedback(null);
    setIsPublishing(true);
    try {
      const result = await api.uploadPdf(
        selectedFile,
        true,
        publishImmediately,
        undefined,
        resolvedScope,
        resolvedDept
      );
      setSelectedFile(null);
      setPreview(null);
      invalidateAll();
      router.push(`/announcements/${result.id}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to process PDF announcement.");
    } finally {
      setIsPublishing(false);
    }
  };

  const onSubmitText = async (values: ManualTextFormValues) => {
    setErrorMsg(null);
    setFeedback(null);
    setIsPublishing(true);
    try {
      const result = await api.submitText({
        title: values.title?.trim() || undefined,
        text: values.text,
        auto_summarize: true,
        is_published: publishImmediately,
        notice_scope: resolvedScope,
        target_department: resolvedDept,
      });
      resetTextForm();
      invalidateAll();
      router.push(`/announcements/${result.id}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to publish announcement text.");
    } finally {
      setIsPublishing(false);
    }
  };

  const getEditState = (item: Announcement) =>
    edits[item.id] || {
      category: item.category,
      priority: item.priority,
    };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  // LOCKED GATE: Not logged in as an admin
  if (!isAdmin) {
    const demoSuperEmail = process.env.NEXT_PUBLIC_DEMO_SUPERADMIN_EMAIL || "";
    const demoSuperPass = process.env.NEXT_PUBLIC_DEMO_SUPERADMIN_PASS || "";
    const demoAimlEmail = process.env.NEXT_PUBLIC_DEMO_AIML_EMAIL || "";
    const demoAimlPass = process.env.NEXT_PUBLIC_DEMO_AIML_PASS || "";

    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-7">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">Admin Portal Locked</h1>
                <p className="text-xs text-slate-500">
                  Sign in with Super Admin, General Admin, or Department Admin credentials.
                </p>
              </div>
            </div>

            {user && !isAdmin && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Signed in as <strong>{user.email}</strong> ({user.role}), which does not have
                administrative privileges. Sign in with an admin account below.
              </div>
            )}

            {loginError && (
              <div className="mt-4">
                <ErrorState title="Access Denied" message={loginError} />
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Admin Email</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@reva.edu.in"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {loginLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Unlock Admin Portal
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-blue-700" />
                <h2 className="text-base font-bold text-slate-900">Admin Demo Credentials</h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Configured via <code className="text-slate-700">frontend/.env.local</code> for
                local testing.
              </p>

              <div className="mt-5 space-y-3 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">Super Admin</span>
                    {demoSuperEmail && (
                      <button
                        type="button"
                        onClick={() => {
                          setLoginEmail(demoSuperEmail);
                          if (demoSuperPass) setLoginPassword(demoSuperPass);
                        }}
                        className="rounded border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100"
                      >
                        Fill Credentials
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-slate-600">
                    Username:{" "}
                    <span className="font-mono font-medium text-slate-900">
                      {demoSuperEmail || "Not configured in .env.local"}
                    </span>
                  </p>
                  <p className="mt-1 text-slate-600">
                    Password:{" "}
                    <span className="font-mono font-medium text-slate-900">
                      {demoSuperPass || "Set NEXT_PUBLIC_DEMO_SUPERADMIN_PASS"}
                    </span>
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">CSE_AIML Dept Admin</span>
                    {demoAimlEmail && (
                      <button
                        type="button"
                        onClick={() => {
                          setLoginEmail(demoAimlEmail);
                          if (demoAimlPass) setLoginPassword(demoAimlPass);
                        }}
                        className="rounded border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100"
                      >
                        Fill Credentials
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-slate-600">
                    Username:{" "}
                    <span className="font-mono font-medium text-slate-900">
                      {demoAimlEmail || "Not configured in .env.local"}
                    </span>
                  </p>
                  <p className="mt-1 text-slate-600">
                    Password:{" "}
                    <span className="font-mono font-medium text-slate-900">
                      {demoAimlPass || "Set NEXT_PUBLIC_DEMO_AIML_PASS"}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-5 text-[11px] text-slate-400">
              Note: Leave demo env vars unset in production deployments.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {isSuperAdmin
                ? "Super Admin Portal"
                : isDeptAdmin
                ? `${user?.department || "Department"} Admin Portal`
                : "General Admin Portal"}
            </h1>
            <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-blue-700">
              {user?.role}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {isDeptAdmin
              ? `Scoped to ${user?.department}: push department notices and view registered ${user?.department} students.`
              : isGeneralAdmin
              ? "Scoped to University-Wide (General) and Placements & CDC announcements."
              : "Full control: manage department/general admins, view all students, and publish notices."}
          </p>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("notices")}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === "notices"
              ? "bg-blue-700 text-white"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
          }`}
        >
          Push &amp; Manage Notices
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("students")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === "students"
              ? "bg-blue-700 text-white"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
          }`}
        >
          <GraduationCap className="h-3.5 w-3.5" />
          {isDeptAdmin ? `${user?.department} Students` : "Student Directory"}
        </button>

        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab("superadmin")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === "superadmin"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Manage Admin Accounts
          </button>
        )}
      </div>

      {feedback && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="mt-4">
          <ErrorState title="Admin Action Failed" message={errorMsg} />
        </div>
      )}

      {/* TAB 1: PUSH & MANAGE NOTICES */}
      {activeTab === "notices" && (
        <>
          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Push New Announcement
                </h2>
                <p className="text-xs text-slate-500">
                  Upload a PDF circular or paste text to summarize and publish.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("pdf");
                    setErrorMsg(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                    mode === "pdf"
                      ? "bg-blue-700 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <FileUp className="h-3.5 w-3.5" />
                  PDF Upload
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("text");
                    setErrorMsg(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                    mode === "text"
                      ? "bg-blue-700 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Type className="h-3.5 w-3.5" />
                  Manual Text
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={publishImmediately}
                  onChange={(e) => setPublishImmediately(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                Publish immediately to Student Dashboard
              </label>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-slate-700">Target Section:</span>
                <select
                  value={resolvedScope}
                  onChange={(e) =>
                    setNoticeScope(
                      e.target.value as
                        | "university"
                        | "department"
                        | "class_section"
                        | "placements"
                    )
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                >
                  {!isDeptAdmin && <option value="university">University-Wide (General)</option>}
                  {!isGeneralAdmin && <option value="department">Department / School</option>}
                  {!isGeneralAdmin && <option value="class_section">Semester &amp; Section</option>}
                  {!isDeptAdmin && <option value="placements">Placements &amp; CDC</option>}
                </select>

                {isSuperAdmin &&
                  (resolvedScope === "department" || resolvedScope === "class_section") && (
                    <select
                      value={targetDept}
                      onChange={(e) => setTargetDept(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                    >
                      <option value="">All Departments</option>
                      {DEPARTMENT_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  )}
              </div>
            </div>

            {mode === "pdf" ? (
              <div className="mt-5">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                    dragActive
                      ? "border-blue-600 bg-blue-50"
                      : "border-slate-300 bg-slate-50 hover:border-slate-400"
                  }`}
                >
                  <FileUp className="h-8 w-8 text-slate-400" />
                  <p className="mt-2 text-sm font-medium text-slate-900">
                    Drag and drop an official PDF circular here
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Text-based PDFs only • Maximum 10 MB
                  </p>
                  <label className="mt-3 cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    Browse PDF File
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      className="sr-only"
                      onChange={(e) => validateAndSelectFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>

                {selectedFile && (
                  <div className="mt-4 flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-blue-700" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">{selectedFile.name}</p>
                        <p className="text-xs text-slate-500">
                          {(selectedFile.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePreviewPdf}
                        disabled={isPreviewing || isPublishing}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        {isPreviewing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Preview Text
                      </button>
                      <button
                        type="button"
                        onClick={handleUploadPdf}
                        disabled={isPublishing || isPreviewing}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
                      >
                        {isPublishing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        {isPublishing ? "Processing with AI..." : "Publish & Summarize"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setPreview(null);
                        }}
                        aria-label="Clear selected file"
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {preview && (
                  <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">Extracted Text Preview</span>
                      <span>
                        {preview.page_count} page(s) • {preview.char_count} characters
                      </span>
                    </div>
                    <pre className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-md border border-slate-200 bg-white p-3 font-sans text-xs leading-relaxed text-slate-700">
                      {preview.extracted_text}
                    </pre>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmitText)} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="admin-title" className="block text-xs font-medium text-slate-700">
                    Announcement Title (Optional)
                  </label>
                  <input
                    id="admin-title"
                    type="text"
                    placeholder="Auto-detected by AI if left blank"
                    {...register("title")}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                  {errors.title && (
                    <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="admin-text" className="block text-xs font-medium text-slate-700">
                    Announcement Text
                  </label>
                  <textarea
                    id="admin-text"
                    rows={7}
                    placeholder="Paste the official university announcement text here..."
                    {...register("text")}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                  {errors.text && (
                    <p className="mt-1 text-xs text-red-600">{errors.text.message}</p>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isPublishing}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
                  >
                    {isPublishing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {isPublishing ? "Publishing..." : "Publish & Summarize"}
                  </button>
                </div>
              </form>
            )}
          </section>

          <div className="mt-8">
            <h2 className="mb-3 text-base font-semibold text-slate-900">
              Manage Published Announcements
            </h2>
            {listQuery.isLoading ? (
              <LoadingSkeleton rows={4} />
            ) : listQuery.isError ? (
              <ErrorState
                title="Failed to load announcements"
                message={listQuery.error.message}
                onRetry={() => listQuery.refetch()}
              />
            ) : !listQuery.data || listQuery.data.items.length === 0 ? (
              <EmptyState
                title="No announcements to manage"
                description="Published announcements will appear here for administrative review."
              />
            ) : (
              <div className="space-y-3">
                {listQuery.data.items.map((item) => {
                  const current = getEditState(item);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <PriorityBadge priority={item.priority} />
                          <StatusBadge status={item.processing_status} />
                          <span
                            className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                              item.is_published
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-slate-300 bg-slate-100 text-slate-700"
                            }`}
                          >
                            {item.is_published ? "Published" : "Draft"}
                          </span>
                          {item.target_department && (
                            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                              {item.target_department}
                            </span>
                          )}
                          <span className="text-xs text-slate-500">
                            {new Date(item.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <Link
                          href={`/announcements/${item.id}`}
                          className="mt-2 block truncate text-base font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                          {item.ai_summary?.short_summary || item.original_text}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {item.processing_status !== "completed" && (
                          <button
                            type="button"
                            disabled={retryAiMutation.isPending}
                            onClick={() => retryAiMutation.mutate(item.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-40"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${
                                retryAiMutation.isPending ? "animate-spin" : ""
                              }`}
                            />
                            Run AI
                          </button>
                        )}

                        <select
                          value={current.category}
                          onChange={(e) =>
                            setEdits((prev) => ({
                              ...prev,
                              [item.id]: { ...current, category: e.target.value },
                            }))
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                        >
                          {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>

                        <select
                          value={current.priority}
                          onChange={(e) =>
                            setEdits((prev) => ({
                              ...prev,
                              [item.id]: { ...current, priority: e.target.value as PriorityLevel },
                            }))
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                        >
                          <option value="HIGH">HIGH</option>
                          <option value="MEDIUM">MEDIUM</option>
                          <option value="LOW">LOW</option>
                        </select>

                        <button
                          type="button"
                          disabled={updateMutation.isPending}
                          onClick={() =>
                            updateMutation.mutate({
                              id: item.id,
                              is_published: !item.is_published,
                            })
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        >
                          {item.is_published ? "Unpublish" : "Publish"}
                        </button>

                        <button
                          type="button"
                          disabled={updateMutation.isPending}
                          onClick={() =>
                            updateMutation.mutate({
                              id: item.id,
                              category: current.category,
                              priority: current.priority,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-40"
                        >
                          <Save className="h-3.5 w-3.5" />
                          Save
                        </button>

                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => deleteMutation.mutate(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 2: DEPARTMENT STUDENTS DIRECTORY */}
      {activeTab === "students" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Search by name, SRN, section, or email..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            {!isDeptAdmin && (
              <select
                value={studentDeptFilter}
                onChange={(e) => setStudentDeptFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
              >
                <option value="">All Departments</option>
                {DEPARTMENT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}
          </div>

          {studentsQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : studentsQuery.isError ? (
            <ErrorState
              title="Failed to load students"
              message={studentsQuery.error.message}
              onRetry={() => studentsQuery.refetch()}
            />
          ) : !studentsQuery.data || studentsQuery.data.length === 0 ? (
            <EmptyState
              title="No registered students found"
              description="Students who register or complete onboarding for this department will appear here."
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">SRN</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Class / Section</th>
                      <th className="px-4 py-3">Semester</th>
                      <th className="px-4 py-3">Outlook Email</th>
                      <th className="px-4 py-3">Login Email</th>
                      <th className="px-4 py-3">Phone</th>
                      {isSuperAdmin && <th className="px-4 py-3">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {studentsQuery.data.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                        <td className="px-4 py-3 font-mono text-slate-700">{s.srn || "—"}</td>
                        <td className="px-4 py-3 text-slate-700">{s.department || "—"}</td>
                        <td className="px-4 py-3 text-slate-700">{s.class_section || "—"}</td>
                        <td className="px-4 py-3 text-slate-700">{s.semester || "—"}</td>
                        <td className="px-4 py-3 text-slate-700">{s.outlook_email || "—"}</td>
                        <td className="px-4 py-3 text-slate-500">{s.email}</td>
                        <td className="px-4 py-3 text-slate-500">{s.phone || "—"}</td>
                        {isSuperAdmin && (
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => deleteStudentMutation.mutate(s.id)}
                              disabled={deleteStudentMutation.isPending}
                              className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUPER ADMIN — MANAGE ADMIN ACCOUNTS */}
      {activeTab === "superadmin" && isSuperAdmin && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-blue-700" />
              <h2 className="text-base font-semibold text-slate-900">
                Create Department / General Admin
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Create dedicated logins for CSE_AIML, CSE_AIDS, or the University-Wide General Admin.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createAdminMutation.mutate();
              }}
              className="mt-4 space-y-3"
            >
              <input
                type="text"
                required
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="Admin Name (e.g., CSE AIML Coordinator)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                type="email"
                required
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Admin Login Email"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                placeholder="Password (min 6 characters)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={newAdminRole}
                  onChange={(e) =>
                    setNewAdminRole(e.target.value as "dept_admin" | "general_admin")
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="dept_admin">Department Admin</option>
                  <option value="general_admin">General Admin (University-Wide)</option>
                </select>

                {newAdminRole === "dept_admin" && (
                  <select
                    value={newAdminDept}
                    onChange={(e) => setNewAdminDept(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {DEPARTMENT_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <button
                type="submit"
                disabled={createAdminMutation.isPending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {createAdminMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Create Admin Account
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Active Admin Accounts</h2>
            {adminsQuery.isLoading ? (
              <div className="mt-4">
                <LoadingSkeleton rows={3} />
              </div>
            ) : !adminsQuery.data || adminsQuery.data.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No admin accounts found.</p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {adminsQuery.data.map((adm) => (
                  <li
                    key={adm.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{adm.name}</p>
                      <p className="text-slate-600">{adm.email}</p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-800">
                          {adm.role}
                        </span>
                        {adm.department && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            {adm.department}
                          </span>
                        )}
                      </div>
                    </div>
                    {adm.role !== "superadmin" && (
                      <button
                        type="button"
                        onClick={() => deleteAdminMutation.mutate(adm.id)}
                        disabled={deleteAdminMutation.isPending}
                        className="rounded border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                        title="Delete admin"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
