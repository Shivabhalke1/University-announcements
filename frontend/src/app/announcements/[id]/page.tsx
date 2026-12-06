"use client";

import {
  ArrowLeft,
  Bookmark,
  Building2,
  CalendarClock,
  CalendarPlus,
  CheckSquare,
  Clock,
  Info,
  ListChecks,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CategoryBadge, PriorityBadge, StatusBadge } from "@/components/badges";
import { ErrorState, LoadingSkeleton } from "@/components/states";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { googleCalendarEventUrl } from "@/lib/calendar";

export default function AnnouncementDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { user } = useAuth();
  const [calSyncMsg, setCalSyncMsg] = useState<string | null>(null);

  const [bookmarked, setBookmarked] = useState(false);
  const [checkedActions, setCheckedActions] = useState<Record<number, boolean>>({});
  const [question, setQuestion] = useState("");
  const [qaHistory, setQaHistory] = useState<
    { q: string; a: string; grounded: boolean; model: string }[]
  >([]);

  useEffect(() => {
    if (!id) return;
    try {
      const savedBookmarks: string[] = JSON.parse(
        localStorage.getItem("noir_bookmarks") || "[]"
      );
      setBookmarked(savedBookmarks.includes(id));
      const savedChecks: Record<number, boolean> = JSON.parse(
        localStorage.getItem(`noir_actions_${id}`) || "{}"
      );
      setCheckedActions(savedChecks);
    } catch {
      // Ignore storage errors
    }
  }, [id]);

  const toggleBookmark = () => {
    if (!id) return;
    try {
      const saved: string[] = JSON.parse(localStorage.getItem("noir_bookmarks") || "[]");
      const next = saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id];
      localStorage.setItem("noir_bookmarks", JSON.stringify(next));
      setBookmarked(next.includes(id));
    } catch {
      setBookmarked((prev) => !prev);
    }
  };

  const toggleAction = (idx: number) => {
    const next = { ...checkedActions, [idx]: !checkedActions[idx] };
    setCheckedActions(next);
    if (id) {
      try {
        localStorage.setItem(`noir_actions_${id}`, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    }
  };

  const detailQuery = useQuery({
    queryKey: ["announcement", id],
    queryFn: () => api.getAnnouncement(id),
    enabled: Boolean(id),
  });

  const askMutation = useMutation({
    mutationFn: (qText: string) => api.askQuestion(id, qText),
    onSuccess: (res, qText) => {
      setQaHistory((prev) => [
        ...prev,
        { q: qText, a: res.answer, grounded: res.grounded, model: res.ai_model },
      ]);
      setQuestion("");
    },
  });

  const calSyncMutation = useMutation({
    mutationFn: () => api.calendar.syncGoogle(id),
    onSuccess: (res) => setCalSyncMsg(res.message),
    onError: (err: Error) => setCalSyncMsg(err.message),
  });

  const handleAskSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 3 || askMutation.isPending) return;
    askMutation.mutate(trimmed);
  };

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <ErrorState
          title="Could not load announcement"
          message={detailQuery.error?.message || "Announcement not found."}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const item = detailQuery.data;
  const summary = item.ai_summary;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        <button
          type="button"
          onClick={toggleBookmark}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            bookmarked
              ? "border-blue-300 bg-blue-50 text-blue-700"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? "fill-blue-700" : ""}`} />
          {bookmarked ? "Bookmarked" : "Bookmark"}
        </button>
      </div>

      {/* Header Card */}
      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={item.priority} />
            <CategoryBadge category={item.category} />
            <StatusBadge status={item.processing_status} />
            {!item.is_published && (
              <span className="rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                Draft
              </span>
            )}
          </div>
          <span className="text-xs text-slate-500">
            Source: {item.source_type.toUpperCase()}
            {item.original_filename ? ` (${item.original_filename})` : ""} •{" "}
            {new Date(item.created_at).toLocaleString()}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{item.title}</h1>

        {summary && summary.target_audience && summary.target_audience.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            {summary.target_audience.map((aud, idx) => (
              <span
                key={idx}
                className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
              >
                {aud}
              </span>
            ))}
          </div>
        )}

        {item.priority_reason && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <span className="font-semibold text-slate-900">Priority Reason: </span>
            {item.priority_reason}
          </div>
        )}

        {(item.processing_status !== "completed" || !summary) && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
            AI summary is pending or incomplete for this announcement. An authorized college
            administrator can trigger summarization from the Admin Panel.
          </div>
        )}
      </div>

      {summary && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Left 2 Columns */}
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Short Summary
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">
                {summary.short_summary}
              </p>

              <h2 className="mt-6 text-sm font-semibold uppercase tracking-wider text-slate-500">
                Main Purpose
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">
                {summary.main_purpose}
              </p>

              <h2 className="mt-6 text-sm font-semibold uppercase tracking-wider text-slate-500">
                Detailed Summary
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {summary.detailed_summary}
              </p>

              {summary.student_friendly_explanation && (
                <>
                  <h2 className="mt-6 text-sm font-semibold uppercase tracking-wider text-slate-500">
                    Student-Friendly Explanation
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {summary.student_friendly_explanation}
                  </p>
                </>
              )}
            </section>

            {summary.important_points.length > 0 && (
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-2">
                  <ListChecks className="h-4 w-4 text-blue-700" />
                  <h2 className="text-sm font-semibold text-slate-900">Important Points</h2>
                </div>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
                  {summary.important_points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </section>
            )}

            {summary.instructions.length > 0 && (
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-blue-700" />
                  <h2 className="text-sm font-semibold text-slate-900">Instructions</h2>
                </div>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
                  {summary.instructions.map((inst, i) => (
                    <li key={i}>{inst}</li>
                  ))}
                </ul>
              </section>
            )}

            {summary.required_actions.length > 0 && (
              <section className="rounded-xl border border-blue-200 bg-blue-50/50 p-6">
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-blue-700" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Required Student Actions (Checklist)
                  </h2>
                </div>
                <ul className="mt-3 space-y-2.5 text-sm text-slate-800">
                  {summary.required_actions.map((act, i) => (
                    <li key={i}>
                      <label className="flex cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={Boolean(checkedActions[i])}
                          onChange={() => toggleAction(i)}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                        />
                        <span className={checkedActions[i] ? "line-through text-slate-400" : ""}>
                          {act}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Grounded Notice Q&A */}
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-blue-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Ask About This Circular
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Answers are grounded strictly in the original announcement text.
              </p>

              <form onSubmit={handleAskSubmit} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., What is the late fee? Who is eligible?"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={askMutation.isPending || question.trim().length < 3}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
                >
                  {askMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Ask
                </button>
              </form>

              {askMutation.isError && (
                <p className="mt-2 text-xs text-red-600">{askMutation.error.message}</p>
              )}

              {qaHistory.length > 0 && (
                <div className="mt-4 space-y-3">
                  {qaHistory.map((qa, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                    >
                      <p className="font-semibold text-slate-900">Q: {qa.q}</p>
                      <p className="mt-1.5 text-slate-700">{qa.a}</p>
                      <span className="mt-1.5 inline-block text-[10px] text-slate-400">
                        {qa.grounded ? "Grounded in circular" : "Not specified in circular"} •{" "}
                        {qa.model}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Structured Metadata */}
          <aside className="space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-blue-700" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Important Dates &amp; Deadlines
                  </h2>
                </div>
                {user?.google_id && summary.extracted_dates.some((d) => d.iso_date) && (
                  <button
                    type="button"
                    onClick={() => calSyncMutation.mutate()}
                    disabled={calSyncMutation.isPending}
                    className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                  >
                    {calSyncMutation.isPending ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <CalendarPlus className="h-3 w-3" />
                    )}
                    Sync All
                  </button>
                )}
              </div>
              {calSyncMsg && (
                <p className="mt-2 text-[11px] font-medium text-emerald-700">{calSyncMsg}</p>
              )}
              {summary.extracted_dates.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  No specific dates or deadlines mentioned in this announcement.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {summary.extracted_dates.map((d, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-slate-900">{d.label}</span>
                        {d.iso_date &&
                          (user?.google_id ? (
                            <button
                              type="button"
                              onClick={() => calSyncMutation.mutate()}
                              disabled={calSyncMutation.isPending}
                              title="Sync directly to Google Calendar"
                              className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
                            >
                              <CalendarPlus className="h-3 w-3 text-blue-700" />
                              Sync
                            </button>
                          ) : (
                            <a
                              href={googleCalendarEventUrl({
                                title: `${item.title} — ${d.label}`,
                                isoDate: d.iso_date,
                                description: summary.short_summary,
                                location: summary.venue,
                              })}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Add to Google Calendar"
                              className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
                            >
                              <CalendarPlus className="h-3 w-3 text-blue-700" />
                              Google Cal
                            </a>
                          ))}
                      </div>
                      <p className="mt-0.5 font-medium text-blue-700">{d.date_text}</p>
                      <span className="mt-1 inline-block text-[11px] uppercase text-slate-500">
                        {d.date_type.replace(/_/g, " ")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
              <h2 className="text-sm font-semibold text-slate-900">Logistics &amp; Contacts</h2>
              <div className="flex items-start gap-2 text-slate-700">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <span className="font-medium text-slate-900">Department / Org: </span>
                  {summary.organization || "Not specified"}
                </div>
              </div>
              <div className="flex items-start gap-2 text-slate-700">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <span className="font-medium text-slate-900">Venue: </span>
                  {summary.venue || "Not specified"}
                </div>
              </div>
              <div className="flex items-start gap-2 text-slate-700">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <span className="font-medium text-slate-900">Timings: </span>
                  {summary.timings || "Not specified"}
                </div>
              </div>
              {summary.contact_information.length > 0 && (
                <div className="flex items-start gap-2 text-slate-700">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <span className="font-medium text-slate-900">Contact:</span>
                    <ul className="mt-1 space-y-1">
                      {summary.contact_information.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              <div className="border-t border-slate-200 pt-2 text-[11px] text-slate-400">
                Model: {summary.ai_model}
              </div>
            </section>

            {summary.missing_information.length > 0 && (
              <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-900">
                  Missing / Unspecified Info
                </h2>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-800">
                  {summary.missing_information.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      )}

      {/* Original Announcement Text */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Original Announcement Text</h2>
        <pre className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-700">
          {item.original_text}
        </pre>
      </section>
    </div>
  );
}
