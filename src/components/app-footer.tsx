import Link from 'next/link';

export function AppFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#060913]">
      <div className="container flex flex-col items-center justify-between gap-4 py-6 text-xs text-slate-400 sm:flex-row">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-white">SkillMap</span>
          <span className="text-white/15">|</span>
          <span>Knowledge graphs, document study, and step assessments</span>
        </div>
        <div className="flex items-center gap-6">
          <Link
            href="/generate"
            className="transition-colors hover:text-white"
          >
            Topic Map
          </Link>
          <Link
            href="/documents"
            className="transition-colors hover:text-white"
          >
            Documents
          </Link>
          <Link
            href="/privacy"
            className="transition-colors hover:text-white"
          >
            Privacy
          </Link>
          <Link
            href="/tos"
            className="transition-colors hover:text-white"
          >
            Terms
          </Link>
        </div>
      </div>
    </footer>
  );
}
