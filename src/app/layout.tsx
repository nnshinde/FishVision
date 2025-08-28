import type { Metadata } from 'next';
import './globals.css';
import { AppHeader } from '@/components/layout/header';
import { Toaster } from "@/components/ui/toaster"
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'FishkeepersClub AI',
  description: 'AI-powered fish species identification and disease detection from FishkeepersClub.com',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <div className="flex min-h-screen w-full flex-col page-background">
          <AppHeader />
          <main className="flex flex-1 flex-col">
            {children}
          </main>
          <footer className="py-4 px-4 md:px-6 border-t bg-card/80 backdrop-blur-sm">
            <div className="container mx-auto flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
              <p className="text-sm text-muted-foreground">
                Created by Nilesh S.
              </p>
              <div className="hidden sm:block h-4 w-px bg-border"></div>
              <a 
                href="https://fishkeepersclub.com" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5"
              >
                Learn More at FishkeepersClub.com
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </footer>
          <Toaster />
        </div>
      </body>
    </html>
  );
}
