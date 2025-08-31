import { Button } from "@/components/ui/button";
import { CheckCircle, Fish } from "lucide-react";
import Link from "next/link";
import { FishkeepersClubLogo } from "@/components/logo";
import Image from "next/image";

export default function Home() {
  const features = [
    "Identify your fish species instantly",
    "Detect 20+ common diseases",
    "Get expert advice in Hinglish or English",
  ];

  return (
    <div className="flex flex-1 items-center justify-center aquatic-gradient text-white relative overflow-hidden">
      <div className="container mx-auto px-4 py-12 sm:py-20 z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center max-w-6xl mx-auto">
          
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <header className="flex flex-col items-center md:items-start justify-center gap-4 mb-8">
              <FishkeepersClubLogo className="h-8 text-white" />
            </header>

            <main className="flex flex-col items-center md:items-start gap-8">
              <div className="flex flex-col gap-4">
                <h1 className="text-4xl sm:text-6xl font-bold tracking-tight">
                  AI Fish Health Scanner
                </h1>
                <p className="text-lg sm:text-xl text-teal-100 max-w-md">
                  Your expert aquarist, right in your pocket. Snap a photo to identify species, detect diseases, and get care advice.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm mx-auto sm:max-w-none md:justify-start">
                <Link href="/scan" passHref className="w-full sm:w-auto">
                  <Button 
                    size="lg" 
                    className="w-full h-14 text-lg bg-accent hover:bg-accent/90 text-accent-foreground font-semibold shadow-lg"
                  >
                    Scan Your First Fish
                  </Button>
                </Link>
                <Link href="/history" passHref className="w-full sm:w-auto">
                  <Button 
                    variant="outline" 
                    size="lg" 
                    className="w-full h-14 text-lg bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
                  >
                    View History
                  </Button>
                </Link>
              </div>
            </main>
          </div>

          <div className="relative flex items-center justify-center p-8">
            <div className="relative w-full max-w-sm h-auto">
                <Image 
                    src="https://picsum.photos/350/700"
                    width={350}
                    height={700}
                    alt="Phone mockup showing the FishkeepersClub AI app results screen"
                    className="rounded-3xl border-4 border-gray-800 shadow-2xl"
                    data-ai-hint="app screenshot phone"
                />
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
