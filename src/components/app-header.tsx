'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRight,
  FileText,
  LogOut,
  Menu,
  Network,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from './ui/button';
import { useAuth } from '@/context/auth-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Skeleton } from './ui/skeleton';
import { cn } from '@/lib/utils';

function SkillMapLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={cn('h-7 w-7', className)}
      aria-hidden="true"
    >
      <path
        d="M9.5 6.5C7 6.5 5 8.5 5 11C5 12.1 5.4 13.1 6 13.9C5.4 14.7 5 15.8 5 17C5 19.5 7 21.5 9.5 21.5C11 21.5 12.3 20.8 13.1 19.7V8.3C12.3 7.2 11 6.5 9.5 6.5Z"
        stroke="url(#skillmap-grad)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18.5 6.5C21 6.5 23 8.5 23 11C23 12.1 22.6 13.1 22 13.9C22.6 14.7 23 15.8 23 17C23 19.5 21 21.5 18.5 21.5C17 21.5 15.7 20.8 14.9 19.7V8.3C15.7 7.2 17 6.5 18.5 6.5Z"
        stroke="url(#skillmap-grad)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9.5" cy="11.5" r="1.4" fill="#34D399" />
      <circle cx="9.5" cy="16.5" r="1.4" fill="#38BDF8" />
      <circle cx="18.5" cy="11.5" r="1.4" fill="#38BDF8" />
      <circle cx="18.5" cy="16.5" r="1.4" fill="#34D399" />
      <defs>
        <linearGradient id="skillmap-grad" x1="5" y1="6" x2="23" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#34D399" />
          <stop offset="1" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const navItems = [
  { href: '/generate', label: 'Knowledge Graph', icon: Network },
  { href: '/documents', label: 'Documents', icon: FileText },
];

export function AppHeader({ children }: { children?: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'S';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#060913]/85 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
          >
            <SkillMapLogo />
            <span className="text-[18px] font-semibold tracking-tight font-headline">
              SkillMap
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href === '/generate' &&
                  (pathname === '/' || pathname.startsWith('/mindmap')));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] transition-all',
                    isActive
                      ? 'border border-cyan-400/35 bg-cyan-500/10 text-cyan-100 shadow-[0_0_20px_rgba(34,211,238,0.12)] font-medium'
                      : 'border border-transparent text-slate-400 hover:text-white hover:bg-white/5'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      isActive ? 'text-cyan-300' : 'text-slate-400'
                    )}
                    strokeWidth={1.7}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {children && (
          <div className="hidden lg:flex flex-1 justify-center">{children}</div>
        )}

        <div className="hidden md:flex items-center gap-3">
          {loading ? (
            <Skeleton className="h-9 w-28 rounded-full" />
          ) : user ? (
            <div className="flex items-center gap-2.5">
              <Button
                asChild
                size="sm"
                className="h-9 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 text-[13px] font-semibold text-slate-950 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_24px_rgba(52,211,153,0.28)]"
              >
                <Link href="/generate">
                  Open Studio
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" strokeWidth={2} />
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-9 w-9 rounded-full p-0 border border-white/15 bg-white/5"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-slate-800 text-xs font-medium text-white">
                        {getInitials(user.displayName)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {user.displayName}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push('/account')}>
                    <UserIcon className="mr-2 h-4 w-4" strokeWidth={1.5} />
                    <span>My Account</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" strokeWidth={1.5} />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-full border border-white/10 bg-white/[0.04] px-3.5 text-[13px] text-slate-300 transition-colors hover:border-white/20 hover:text-white"
              >
                <Sparkles className="mr-1.5 h-3.5 w-3.5 text-emerald-400" strokeWidth={1.7} />
                Log in
              </Link>
              <Button
                asChild
                size="sm"
                className="h-9 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 text-[13px] font-semibold text-slate-950 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_24px_rgba(52,211,153,0.3)]"
              >
                <Link href="/generate">
                  Open Studio
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" strokeWidth={2} />
                </Link>
              </Button>
            </div>
          )}
        </div>

        <div className="flex md:hidden items-center gap-2">
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 border-white/15 bg-white/5"
              >
                <Menu className="h-4 w-4" strokeWidth={1.5} />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] bg-[#080D1A]">
              <SheetHeader className="mb-6 text-left">
                <SheetTitle>
                  <Link
                    href="/"
                    className="flex items-center gap-2"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <SkillMapLogo />
                    <span className="text-base font-semibold font-headline">
                      SkillMap
                    </span>
                  </Link>
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-white/5"
                    >
                      <Icon className="h-4 w-4 text-cyan-400" strokeWidth={1.6} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                <div className="my-3 border-t border-white/10" />
                {user ? (
                  <>
                    <Link
                      href="/account"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-white/5"
                    >
                      <UserIcon className="h-4 w-4 text-slate-400" strokeWidth={1.5} />
                      <span>My Account</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        handleLogout();
                      }}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-foreground text-left"
                    >
                      <LogOut className="h-4 w-4" strokeWidth={1.5} />
                      <span>Log out</span>
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col gap-2 pt-1">
                    <Button
                      asChild
                      variant="outline"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <Link href="/login">Log in</Link>
                    </Button>
                    <Button
                      asChild
                      className="bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-semibold"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <Link href="/generate">Open Studio</Link>
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
