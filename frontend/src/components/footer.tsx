import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <p className="font-medium text-slate-700">
            Project NOIR — University Announcement Summarizer (M50)
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="hover:text-slate-800">
            Dashboard
          </Link>
          <Link href="/upload" className="hover:text-slate-800">
            Upload
          </Link>
          <Link href="/about" className="hover:text-slate-800">
            About
          </Link>
        </div>
      </div>
    </footer>
  );
}
