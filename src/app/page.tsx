
import { Button } from "@/components/ui/button";
import { CheckCircle, Fish, Sparkles, Stethoscope, User } from "lucide-react";
import Link from "next/link";
import { FishkeepersClubLogo } from "@/components/logo";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";

export default function Home() {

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
            <div className="relative w-[350px] h-[700px] bg-slate-900 rounded-3xl border-4 border-gray-800 shadow-2xl overflow-hidden">
              {/* This is the recreated app screen */}
              <div className="absolute inset-0 bg-slate-800 text-white flex flex-col">
                {/* App Header */}
                <div className="bg-slate-700/50 p-3">
                  <h3 className="text-lg font-bold text-center text-teal-200">Analysis Results</h3>
                </div>

                {/* App Content */}
                <div className="flex-grow p-3 space-y-3 overflow-y-auto">
                  {/* Fish Image */}
                  <div className="relative aspect-video rounded-lg overflow-hidden">
                    <Image 
                      src="https://storage.googleapis.com/stately-temp-images/2024-08-01/Xnip2024-08-01_13-05-32.jpg" 
                      layout="fill"
                      objectFit="cover"
                      alt="A colorful betta fish"
                      data-ai-hint="betta fish"
                    />
                  </div>

                  {/* Fish Info */}
                  <div className="p-3 bg-slate-700/50 rounded-lg space-y-2">
                    <div className="flex justify-between items-center">
                      <h4 className="text-xl font-bold">Betta Fish</h4>
                      <Badge className="bg-teal-500/30 text-teal-100 border-teal-500">Confidence: 98%</Badge>
                    </div>
                    <p className="text-sm text-slate-300 italic">Betta splendens</p>
                  </div>
                  
                  {/* Health Status */}
                  <div className="p-3 bg-slate-700/50 rounded-lg space-y-2">
                    <h5 className="font-semibold flex items-center gap-2"><Stethoscope className="h-5 w-5 text-teal-400" /> Health Status</h5>
                    <div className="flex items-center gap-2 text-green-400 font-medium">
                      <CheckCircle className="h-5 w-5"/>
                      <p>No visible diseases detected.</p>
                    </div>
                  </div>

                  {/* Chat Section */}
                  <div className="space-y-3">
                    <h5 className="font-semibold flex items-center gap-2"><Sparkles className="h-5 w-5 text-teal-400" /> Ask More Questions</h5>
                    
                    {/* User message */}
                    <div className="flex justify-end">
                      <div className="bg-accent text-accent-foreground p-2 rounded-lg max-w-[80%]">
                        <p className="text-sm">What are some good tank mates?</p>
                      </div>
                    </div>

                    {/* AI message */}
                    <div className="flex justify-start">
                       <div className="bg-slate-600 p-2 rounded-lg max-w-[80%]">
                        <p className="text-sm">Bettas are best kept with peaceful, non-fin-nipping fish like Corydoras Catfish, Neon Tetras, or Harlequin Rasboras.</p>
                      </div>
                    </div>

                  </div>
                </div>
                 {/* Bottom bar */}
                 <div className="p-2 bg-slate-900 border-t border-slate-700">
                    <div className="flex justify-around items-center">
                        <Button variant="ghost" size="sm" className="text-slate-300"><Fish className="h-5 w-5"/></Button>
                        <Button variant="ghost" size="sm" className="text-slate-300"><User className="h-5 w-5"/></Button>
                    </div>
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
