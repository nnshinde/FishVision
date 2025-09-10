
'use client';

import { Button } from "@/components/ui/button";
import { FishkeepersClubLogo } from "@/components/logo";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

export default function Home() {
  const [isNavigatingToScan, setIsNavigatingToScan] = useState(false);
  const router = useRouter();

  const handleScanClick = () => {
    setIsNavigatingToScan(true);
    // The navigation will start, and the component will unmount,
    // so we don't need to worry about turning the loader off.
    router.push('/scan');
  };

  return (
    <div className="flex flex-1 items-center justify-center aquatic-gradient text-white relative overflow-hidden">
      <div className="container mx-auto px-4 py-12 sm:py-20 z-10">
        <div className="flex flex-col items-center max-w-3xl mx-auto text-center">
          
          <header className="flex flex-col items-center justify-center gap-4 mb-8">
            <FishkeepersClubLogo className="h-8 text-white" />
          </header>

          <main className="flex flex-col items-center gap-8">
            <div className="flex flex-col gap-4">
              <h1 className="text-4xl sm:text-6xl font-bold tracking-tight">
                AI Fish Health Scanner
              </h1>
              <p className="text-lg sm:text-xl text-teal-100 max-w-2xl">
                Your expert aquarist, right in your pocket. Snap a photo to identify species, detect diseases, and get care advice.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm mx-auto">
              <Button 
                size="lg" 
                className="w-full h-14 text-lg bg-accent hover:bg-accent/90 text-accent-foreground font-semibold shadow-lg"
                onClick={handleScanClick}
                disabled={isNavigatingToScan}
              >
                {isNavigatingToScan ? (
                  <LoaderCircle className="h-6 w-6 animate-spin" />
                ) : (
                  'Scan Your First Fish'
                )}
              </Button>
              <Link href="/history" passHref className="w-full sm:w-auto">
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="w-full h-14 text-lg bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
                  disabled={isNavigatingToScan}
                >
                  View History
                </Button>
              </Link>
            </div>
          </main>
          
        </div>
      </div>
    </div>
  );
}
