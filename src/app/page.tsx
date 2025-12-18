
'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScanLine, Users, Search, Ruler, ArrowLeft } from 'lucide-react';
import { ScanForm } from '@/components/scan-form';
import { CompatibilityChecker } from '@/components/compatibility-checker';
import { ManualSearch } from '@/components/manual-search';
import { TankCalculator } from '@/components/tank-calculator';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ActiveTool = 'scan' | 'search' | 'compatibility' | 'calculator' | null;

const toolInfo = {
  scan: {
    icon: ScanLine,
    title: 'Scan & Identify',
    description: 'Upload or snap a photo to identify fish and check for diseases.',
  },
  search: {
    icon: Search,
    title: 'Manual Search',
    description: 'Look up a fish species by name to get its profile and care info.',
  },
  compatibility: {
    icon: Users,
    title: 'Compatibility Checker',
    description: 'See if different fish species can live together peacefully.',
  },
  calculator: {
    icon: Ruler,
    title: 'Tank Calculator',
    description: 'Calculate your tank\'s stocking level or get a size suggestion.',
  },
};

export default function Home() {
  const [fishList, setFishList] = useState<string[]>([]);
  const [activeTool, setActiveTool] = useState<ActiveTool>(null);

  const handleScanComplete = (scannedFish: string[]) => {
    const newFishList = [...new Set([...fishList, ...scannedFish])];
    setFishList(newFishList);
  };

  const renderActiveTool = () => {
    if (!activeTool) return null;

    return (
      <div className="w-full max-w-4xl mx-auto animate-in fade-in-50">
        <Button variant="ghost" onClick={() => setActiveTool(null)} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to All Tools
        </Button>
        <Card className="shadow-xl">
          <CardContent className="p-4 sm:p-6">
            {activeTool === 'scan' && <ScanForm onScanComplete={handleScanComplete} />}
            {activeTool === 'search' && <ManualSearch />}
            {activeTool === 'compatibility' && <CompatibilityChecker fishList={fishList} setFishList={setFishList} />}
            {activeTool === 'calculator' && <TankCalculator fishList={fishList} setFishList={setFishList} />}
          </CardContent>
        </Card>
      </div>
    );
  };

  const renderToolSelection = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 animate-in fade-in-50">
      {Object.entries(toolInfo).map(([key, { icon: Icon, title, description }]) => (
        <Card
          key={key}
          onClick={() => setActiveTool(key as ActiveTool)}
          className="group cursor-pointer hover:border-primary hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
        >
          <CardHeader className="flex flex-row items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
                <Icon className="h-8 w-8 text-primary" />
            </div>
            <div>
              <CardTitle className="text-xl">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
          </CardHeader>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="flex-1 page-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col items-center text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-glass drop-shadow-lg">
            AI Aquarist Toolkit
          </h1>
          <p className="text-lg sm:text-xl text-teal-100/90 max-w-2xl mt-2">
            Identify fish, check compatibility, plan your tank, and get expert AI advice.
          </p>
        </div>
        
        {activeTool ? renderActiveTool() : renderToolSelection()}

      </div>
    </div>
  );
}
