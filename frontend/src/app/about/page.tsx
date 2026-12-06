import { Bot, Code2, Cpu, Database, FileText, Lock, MessageSquare, Sparkles, Users } from "lucide-react";

const STEPS = [
  {
    icon: FileText,
    title: "1. Admin Uploads",
    text: "Admins upload a PDF or paste text. Scanned PDFs and duplicates are caught automatically.",
  },
  {
    icon: Sparkles,
    title: "2. AI Summarizes",
    text: "AI extracts a short summary, deadlines, venue, category, and priority without guessing.",
  },
  {
    icon: Users,
    title: "3. Students Track",
    text: "Students filter notices, export .ics calendar events, check off tasks, and ask Q&A.",
  },
  {
    icon: MessageSquare,
    title: "4. Community Chat",
    text: "Private clubs/teams chat live with one-shot missed-chat catch-up and AI grammar polish.",
  },
];

const LLM_POINTS = [
  {
    title: "Dual LLM + Auto Fallback",
    text: "Runs on Google Gemini (gemini-3.5-flash-lite) with automatic fallback to OpenAI (gpt-4o-mini).",
  },
  {
    title: "No Made-Up Dates",
    text: "Separates circular dates from exam/submission deadlines and marks missing info clearly.",
  },
  {
    title: "Safe & Validated",
    text: "Every AI output is checked by Pydantic schemas and isolated from prompt injection.",
  },
];

const STACK = [
  {
    icon: Code2,
    title: "Frontend",
    text: "Next.js 15, TypeScript, Tailwind CSS, TanStack Query, React Hook Form, Zod, Lucide",
  },
  {
    icon: Cpu,
    title: "Backend & AI",
    text: "Python, FastAPI, WebSockets, PyMuPDF, Pydantic, Gemini & OpenAI APIs",
  },
  {
    icon: Database,
    title: "Database",
    text: "Neon PostgreSQL (JSONB), SQLAlchemy 2.x, Alembic Migrations",
  },
  {
    icon: Lock,
    title: "Auth & Security",
    text: "Role-based JWT Auth (scrypt), Approval-Gated Communities, Rate Limiting",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
          Project NOIR • M50
        </span>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          University Announcement Summarizer
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Turns long university circulars into clear summaries, deadlines, and private team
          communities with AI-assisted live chat.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-lg font-bold text-slate-900">How It Works</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <Icon className="h-5 w-5 text-blue-700" />
                <h3 className="mt-2.5 text-sm font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{s.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-blue-700" />
          <h2 className="text-lg font-bold text-slate-900">How the AI Works</h2>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {LLM_POINTS.map((p) => (
            <div key={p.title} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">{p.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-lg font-bold text-slate-900">Tech Stack</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {STACK.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-600">{item.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
