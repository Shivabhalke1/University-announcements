"use client";

import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  FileText,
  Filter,
  Loader2,
  Lock,
  Pencil,
  RefreshCw,
  Search,
  User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CategoryBadge, PriorityBadge } from "@/components/badges";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/states";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ANNOUNCEMENT_CATEGORIES } from "@/types/announcement";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [activeScope, setActiveScope] = useState<
    "all" | "university" | "department" | "class_section" | "placements" | "communities"
  >("all");

  const googleSyncMutation = useMutation({
    mutationFn: () => api.calendar.syncGoogle(),
    onSuccess: (res) => setSyncMessage(res.message),
    onError: (err: Error) => setSyncMessage(err.message),
  });

  useEffect(() => {
    try {
      setBookmarks(JSON.parse(localStorage.getItem("noir_bookmarks") || "[]"));
    } catch {
      setBookmarks([]);
    }
  }, []);

  const statsQuery = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: api.getDashboardStats,
    enabled: Boolean(user),
  });

  const deadlinesQuery = useQuery({
    queryKey: ["dashboard-deadlines"],
    queryFn: () => api.getUpcomingDeadlines(6),
    enabled: Boolean(user),
  });

  const listQuery = useQuery({
    queryKey: [
      "dashboard-announcements",
      searchQuery,
      category,
      priority,
      dateFrom,
      dateTo,
      page,
      activeScope,
    ],
    queryFn: () =>
      api.listAnnouncements({
        page,
        page_size: 8,
        q: searchQuery.trim() || undefined,
        category: category || undefined,
        priority: priority || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        scope: activeScope === "all" ? undefined : activeScope,
      }),
    enabled: Boolean(user),
  });

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Sign In Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Please sign in to access the Student Dashboard, department notices, and Google
            Calendar deadline sync.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stats = statsQuery.data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live overview of official university notices, priorities, and extracted deadlines.
          </p>
        </div>
        <Link
          href="/history"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View Full History
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Student Profile Summary Banner */}
      {user && (
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700">
              <UserIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">{user.name}</h2>
                <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-blue-700">
                  {user.role === "community_admin" ? "Community Admin" : user.role}
                </span>
                {user.srn && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                    SRN: {user.srn}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                {user.class_section && <span>Section: {user.class_section}</span>}
                {user.semester && <span>{user.semester}</span>}
                {user.department && <span>{user.department}</span>}
                <span>{user.outlook_email || user.email}</span>
              </div>
            </div>
          </div>
          <Link
            href="/profile"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Pencil className="h-3.5 w-3.5 text-blue-700" />
            {user.profile_completed ? "Edit Profile" : "Complete Profile"}
          </Link>
        </div>
      )}

      {/* Statistics Cards */}
      {statsQuery.isLoading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : statsQuery.isError ? (
        <div className="mt-6">
          <ErrorState
            title="Could not load dashboard statistics"
            message={statsQuery.error.message}
            onRetry={() => statsQuery.refetch()}
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>TOTAL ANNOUNCEMENTS</span>
              <FileText className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {stats?.total_announcements ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-red-600">
              <span>HIGH PRIORITY</span>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {stats?.high_priority_count ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-blue-700">
              <span>UPCOMING DEADLINES</span>
              <CalendarClock className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {stats?.upcoming_deadlines_count ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
              <span>AI SUMMARIZED</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {stats?.completed_count ?? 0}
            </p>
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Left 2 cols: 5 Notification Sections + Filters + Notices */}
        <div className="space-y-5 lg:col-span-2">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-2">
            {(
              [
                ["all", "All Notices"],
                ["university", "University-Wide"],
                ["department", "My Department"],
                ["class_section", "Semester & Section"],
                ["placements", "Placements & CDC"],
                ["communities", "My Communities"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setActiveScope(val);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeScope === val
                    ? "bg-blue-700 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              Search &amp; Filters
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative sm:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search announcements..."
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by category"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="">All Categories</option>
                {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by priority"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="">All Priorities</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>

              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                aria-label="From date"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                aria-label="To date"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setBookmarkedOnly((prev) => !prev)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors sm:col-span-2 ${
                  bookmarkedOnly
                    ? "border-blue-300 bg-blue-50 text-blue-700"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarkedOnly ? "fill-blue-700" : ""}`} />
                {bookmarkedOnly ? "Showing Bookmarked" : "Bookmarked Only"}
              </button>
            </div>
          </div>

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
              title="No announcements found"
              description="No announcements match your current filters yet. Check back once college administrators publish new notices."
            />
          ) : (
            <div className="space-y-3">
              {(bookmarkedOnly
                ? listQuery.data.items.filter((item) => bookmarks.includes(item.id))
                : listQuery.data.items
              ).map((item) => (
                <Link
                  key={item.id}
                  href={`/announcements/${item.id}`}
                  className="block rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-300"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <PriorityBadge priority={item.priority} />
                      <CategoryBadge category={item.category} />
                    </div>
                    <span className="text-xs text-slate-500">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="mt-3 text-base font-semibold text-slate-900">{item.title}</h2>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                    {item.ai_summary?.short_summary || item.original_text}
                  </p>
                </Link>
              ))}

              {/* Pagination */}
              {listQuery.data.total_pages > 1 && (
                <div className="flex items-center justify-between pt-2 text-sm">
                  <span className="text-slate-600">
                    Page {listQuery.data.page} of {listQuery.data.total_pages} (
                    {listQuery.data.total} total)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= listQuery.data.total_pages}
                      onClick={() => setPage((p) => p + 1)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right col: Upcoming Deadlines + Categories */}
        <aside className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Upcoming Deadlines</h2>
            </div>
            {user?.google_id ? (
              <div className="mt-2.5">
                <button
                  type="button"
                  onClick={() => googleSyncMutation.mutate()}
                  disabled={googleSyncMutation.isPending}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {googleSyncMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Sync Deadlines to Google Calendar
                </button>
                {syncMessage && (
                  <p className="mt-1.5 text-[11px] text-blue-700">{syncMessage}</p>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <CalendarPlus className="h-3.5 w-3.5 text-blue-700" />
                Sign in with Google to Auto-Sync
              </Link>
            )}
            {deadlinesQuery.isLoading ? (
              <div className="mt-4 space-y-2">
                <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
              </div>
            ) : deadlinesQuery.isError ? (
              <p className="mt-3 text-xs text-red-600">{deadlinesQuery.error.message}</p>
            ) : !deadlinesQuery.data || deadlinesQuery.data.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No extracted deadlines recorded yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {deadlinesQuery.data.map((d, idx) => (
                  <li key={`${d.announcement_id}-${idx}`}>
                    <Link
                      href={`/announcements/${d.announcement_id}`}
                      className="block rounded-lg border border-slate-200 bg-slate-50 p-3 hover:border-blue-300"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-blue-700">{d.date_text}</span>
                        <PriorityBadge priority={d.priority} />
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-900">{d.label}</p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                        {d.announcement_title}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Categories Breakdown</h2>
            {!stats || stats.categories.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No category data yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {stats.categories.map((cat) => (
                  <li key={cat.category} className="flex items-center justify-between text-xs">
                    <span className="text-slate-700">{cat.category}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">
                      {cat.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
