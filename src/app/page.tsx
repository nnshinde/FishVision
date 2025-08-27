import { Button } from "@/components/ui/button";
import { CheckCircle, Fish, MessageSquare } from "lucide-react";
import Link from "next/link";
import { FishkeepersClubLogo } from "@/components/logo";
import { FishSilhouette } from "@/components/fish-silhouette";

export default function Home() {
  const features = [
    "Identify your fish species",
    "Detect diseases instantly",
    "Ask AI anything in Hinglish or English",
  ];

  const trustPoints = [
    "95% Accuracy in Fish Identification",
    "Detects 20+ Common Diseases",
    "Supports Hinglish & Voice",
  ];

  return (
    <div className="flex flex-1 items-center justify-center aquatic-gradient text-white relative overflow-hidden">
      <FishSilhouette className="absolute top-[15%] left-[5%] w-32 h-auto opacity-10" />
      <FishSilhouette className="absolute top-[20%] right-[10%] w-24 h-auto opacity-10 scale-x-[-1]" />
      <FishSilhouette className="absolute bottom-[30%] right-[5%] w-48 h-auto opacity-5" />
      <FishSilhouette className="absolute bottom-[10%] left-[8%] w-20 h-auto opacity-10" />
      
      <div className="container mx-auto px-4 py-12 sm:py-20 z-10">
        <div className="max-w-3xl mx-auto text-center">

          <header className="flex flex-col items-center justify-center gap-4 mb-8">
            <FishkeepersClubLogo className="h-8 text-white" />
            <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white absolute top-6 right-6 hidden sm:flex">
              <MessageSquare className="mr-2 h-4 w-4" />
              Chat
            </Button>
          </header>

          <main className="flex flex-col items-center gap-8">
            <div className="flex flex-col gap-4">
              <h1 className="text-4xl sm:text-6xl font-bold tracking-tight">
                AI Fish Health Scanner
              </h1>

              <ul className="space-y-2 text-base sm:text-lg text-teal-100">
                {features.map((feature, i) => (
                  <li key={i} className="flex items-center justify-center gap-2">
                    {feature}
                    <Fish className="h-5 w-5 text-cyan-300" />
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm mx-auto sm:max-w-none sm:justify-center">
              <Link href="/scan" passHref className="w-full sm:w-auto">
                <Button 
                  size="lg" 
                  className="w-full h-14 text-lg bg-accent hover:bg-accent/90 text-accent-foreground font-semibold shadow-lg"
                >
                  Scan Fish
                </Button>
              </Link>
              <Link href="/history" passHref className="w-full sm:w-auto">
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="w-full h-14 text-lg bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
                >
                  Learn How It Works
                </Button>
              </Link>
            </div>

            <div className="hidden sm:flex flex-col sm:flex-row gap-x-8 gap-y-4 pt-8 text-teal-200">
              {trustPoints.map((point, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-cyan-300" />
                  {point}
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
