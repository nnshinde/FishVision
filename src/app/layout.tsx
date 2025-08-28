
'use client';

import './globals.css';
import { AppHeader } from '@/components/layout/header';
import { Toaster } from "@/components/ui/toaster"
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getAppSettings } from '@/lib/history';
import { useEffect, useState } from 'react';

// Metadata cannot be dynamic in client components, so we move it to a static export.
// For this to work, you would need a layout.js (not .tsx) if you wanted to keep things separate.
// But for simplicity, we are keeping this a client component and forgoing static metadata.

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [font, setFont] = useState('font-body');

  useEffect(() => {
    const settings = getAppSettings();
    if (settings.font === 'devanagari') {
      setFont('font-hindi');
    } else {
      setFont('font-body');
    }
  }, []);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>FishkeepersClub AI</title>
        <meta name="description" content="AI-powered fish species identification and disease detection from FishkeepersClub.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased">
        <div className={cn("flex min-h-screen w-full flex-col page-background", font)}>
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
