"use client";

import Link from "next/link";
import { Fish, History, Settings, ExternalLink } from "lucide-react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

const navLinks = [
  { href: "/history", icon: History, label: "History" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

export function AppHeader() {
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-card/80 backdrop-blur-sm">
      <div className="container flex h-16 items-center px-4 md:px-6">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <Fish className="h-6 w-6 text-primary" />
          <span className="font-bold sm:inline-block text-lg">
            FishkeepersClub
          </span>
        </Link>
        <nav className="flex flex-1 items-center justify-end space-x-2">
          <a href="https://fishkeepersclub.com" target="_blank" rel="noopener noreferrer">
              <Button
                variant="ghost"
                size="sm"
                className="flex items-center gap-2"
                aria-label="FishkeepersClub.com"
              >
                <ExternalLink className="h-4 w-4" />
                <span className="hidden sm:inline">FishkeepersClub.com</span>
              </Button>
          </a>
          {navLinks.map(({ href, icon: Icon, label }) => (
            <Link key={href} href={href} passHref>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "flex items-center gap-2",
                  isMounted && pathname === href ? "bg-accent text-accent-foreground" : ""
                )}
                aria-label={label}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Button>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
