
"use client";

import Link from "next/link";
import { Fish, History, Settings, Home, HelpCircle, KeyRound } from "lucide-react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { AuthButton } from "../auth/auth-button";

const navLinks = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/history", icon: History, label: "History" },
  { href: "/help", icon: HelpCircle, label: "Help" },
  { href: "/test-api", icon: KeyRound, label: "API Test" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

export function AppHeader() {
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-card/80 backdrop-blur-lg">
      <div className="container flex h-16 items-center px-4 md:px-6">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <Fish className="h-6 w-6 text-primary" />
          <div className="flex flex-col">
            <span className="font-bold sm:inline-block text-lg text-glass leading-tight">
              FishkeepersClub
            </span>
            <span className="text-xs text-glass/80 leading-tight hidden sm:inline-block">
              - by Nilesh S.
            </span>
          </div>
        </Link>
        <nav className="flex flex-1 items-center justify-end space-x-2">
          {navLinks.map(({ href, icon: Icon, label }) => {
            // Special case for home to avoid matching sub-routes
            const isActive = href === "/" ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href} passHref>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "flex items-center gap-2",
                    isMounted && isActive ? "bg-accent text-accent-foreground" : ""
                  )}
                  aria-label={label}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{label}</span>
                </Button>
              </Link>
            )
          })}
           <div className="w-px h-6 bg-border mx-2" />
          <AuthButton />
        </nav>
      </div>
    </header>
  );
}
