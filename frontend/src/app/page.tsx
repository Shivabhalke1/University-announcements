import {
  ArrowRight,
  BellRing,
  CalendarClock,
  CheckCircle2,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

const FEATURES = [
  {
    icon: FileText,
    title: "PDF & Text Extraction",
    description:
      "Upload university circulars in PDF format or paste raw text directly. Scanned PDFs without extractable text are detected and flagged clearly.",
  },
  {
    icon: Sparkles,
    title: "Grounded AI Summaries",
    description:
      "Converts dense administrative notices into short summaries, detailed explanations, and clear student action items without inventing facts.",
  },
  {
    icon: CalendarClock,
    title: "Dates & Deadlines",
    description:
      "Distinguishes circular publication dates from examination dates, event schedules, and submission deadlines while preserving exact wording.",
  },
  {
    icon: Layers,
    title: "Automatic Classification",
    description:
      "Categorizes notices across Examination, Placements, Registration, Fees, Holidays, Workshops, and Academic Notices.",
  },
  {
    icon: BellRing,
    title: "Explained Priority Detection",
    description:
      "Assigns HIGH, MEDIUM, or LOW priority based on urgency and required student actions, accompanied by a clear explanation.",
  },
  {
    icon: ShieldCheck,
    title: "Source Preservation",
    description:
      "Every processed record retains the original announcement text alongside AI outputs for full verification and auditability.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Submit Circular",
    description: "Upload a university PDF circular or paste the announcement text.",
  },
  {
    step: "02",
    title: "Preview & Validate",
    description: "Inspect extracted text, verify readability, and prevent duplicate submissions.",
  },
  {
    step: "03",
    title: "AI Structuring",
    description: "Extract dates, instructions, category, and priority into validated JSON.",
  },
  {
    step: "04",
    title: "Review & Track",
    description: "Browse summaries, upcoming deadlines, and filtered notices on your dashboard.",
  },
];

export default function LandingPage() {
  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800">
              <span>Project NOIR • M50</span>
              <span className="text-blue-400">•</span>
              <span>REVA University</span>
            </div>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              University announcements, distilled into clear student actions.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              Upload official PDF circulars or paste notice text to extract verified deadlines,
              instructions, priority levels, and student-friendly summaries — while keeping the
              original announcement intact.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
              >
                Open Student Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/history"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              >
                Browse History
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Built for clarity and accuracy
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Designed to eliminate missed deadlines and ambiguous circular language without
            hallucinating dates or instructions.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">How it works</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((item) => (
              <div key={item.step} className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <span className="text-xs font-bold tracking-wider text-blue-700">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-900 p-6 text-white sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <p className="text-sm font-semibold">Official circular summaries, ready to review</p>
                <p className="text-xs text-slate-300">
                  College administrators publish verified circulars; students can browse deadlines,
                  priorities, and action items on the dashboard.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard"
              className="shrink-0 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100"
            >
              View Dashboard
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
