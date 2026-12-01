import Link from 'next/link';

export function AppFooter() {
  return (
    <footer className="border-t border-border bg-background dark:border-white/10 dark:bg-[#060913] transition-colors">
      <div className="container flex flex-col items-center justify-between gap-4 py-6 text-xs text-muted-foreground sm:flex-row">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-foreground">SkillMap</span>
          <span className="text-border">|</span>
          <span>Knowledge graphs, document study, and step assessments</span>
        </div>
        <div className="flex items-center gap-6">
          <Link
            href="/generate"
            className="transition-colors hover:text-foreground"
          >
            Topic Map
          </Link>
          <Link
            href="/documents"
            className="transition-colors hover:text-foreground"
          >
            Documents
          </Link>
          <Link
            href="/privacy"
            className="transition-colors hover:text-foreground"
          >
            Privacy
          </Link>
          <Link
            href="/tos"
            className="transition-colors hover:text-foreground"
          >
            Terms
          </Link>
        </div>
      </div>
    </footer>
  );
}
