"use client";

import Link from "next/link";
import {
  BrainCircuit,
  LogOut,
  User as UserIcon,
  Menu,
  ArrowRight,
} from "lucide-react";
import { Button } from "./ui/button";
import { useAuth } from "@/context/auth-context"; // local AuthProvider
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { useRouter } from "next/navigation";
import { Skeleton } from "./ui/skeleton";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function AppHeader({ children }: { children?: React.ReactNode }) {
  const { user, loading, logout, login } = useAuth(); // use local auth
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // ✅ Replace Firebase logout with local logout
  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  const NavLinks = ({ className }: { className?: string }) => (
    <nav className={cn("flex items-center gap-4 lg:gap-6", className)}>
      {/* Add future navigation links here */}
    </nav>
  );

  const AuthButtons = ({ onLinkClick }: { onLinkClick?: () => void }) => {
    const handleLinkClick = (href: string) => {
      if (onLinkClick) onLinkClick();
      router.push(href);
    };

    return (
      <div className="flex items-center gap-2">
        {loading ? (
          <Skeleton className="h-10 w-24" />
        ) : user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10 border-2 border-primary/50">
                  <AvatarImage
                    src={user.photoURL ?? ""}
                    alt={user.displayName ?? "User"}
                  />
                  <AvatarFallback className="font-bold bg-muted">
                    {getInitials(user.displayName)}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.displayName}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleLinkClick("/account")}>
                <UserIcon className="mr-2 h-4 w-4" />
                <span>My Account</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={() => login("Local User", "user@example.com")}
            >
              Login
            </Button>
            <Button onClick={() => handleLinkClick("/generate")}>
              Get Started <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-sm">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 mr-4">
          <BrainCircuit className="h-6 w-6 text-primary" />
          <span className="text-lg font-semibold font-headline">SkillMap</span>
        </Link>

        <div className="flex-1 hidden md:flex justify-center">{children}</div>

        <div className="hidden md:flex items-center justify-end gap-4">
          <NavLinks />
          <AuthButtons />
        </div>

        <div className="flex md:hidden items-center">
          <div className="flex-1">{children}</div>
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <SheetHeader className="mb-8">
                <SheetTitle>
                  <Link
                    href="/"
                    className="flex items-center gap-2"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <BrainCircuit className="h-6 w-6 text-primary" />
                    <span className="text-lg font-semibold font-headline">
                      SkillMap
                    </span>
                  </Link>
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-6">
                <NavLinks className="flex-col items-start text-lg gap-4" />
                <div className="border-t pt-6">
                  <AuthButtons onLinkClick={() => setIsMobileMenuOpen(false)} />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
