
'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScanLine, Users, Search, Calculator } from 'lucide-react';
import { ScanForm } from '@/components/scan-form';
import { CompatibilityChecker } from '@/components/compatibility-checker';
import { ManualSearch } from '@/components/manual-search';
import { TankCalculator } from '@/components/tank-calculator';


export default function Home() {
  const [fishList, setFishList] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState('scan');

  // Callback function to add fish from ScanForm to the list
  const handleScanComplete = (scannedFish: string[]) => {
    const newFishList = [...fishList];
    scannedFish.forEach(fish => {
      if (!newFishList.includes(fish)) {
        newFishList.push(fish);
      }
    });
    setFishList(newFishList);
    // Optionally switch to the compatibility tab after a scan
    setActiveTab('compatibility');
  };

  return (
    <div className="flex-1 page-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col items-center text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-glass drop-shadow-lg">
            AI Aquarist Toolkit
          </h1>
          <p className="text-lg sm:text-xl text-teal-100/90 max-w-2xl mt-2">
            Identify fish, check compatibility, and plan your tank—all in one place.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full max-w-4xl mx-auto">
          <TabsList className="grid w-full grid-cols-4 h-14 sm:h-16">
            <TabsTrigger value="scan" className="h-full text-xs sm:text-base flex-col sm:flex-row gap-1">
              <ScanLine className="mr-0 sm:mr-2 h-5 w-5" /> Scan
            </TabsTrigger>
            <TabsTrigger value="search" className="h-full text-xs sm:text-base flex-col sm:flex-row gap-1">
              <Search className="mr-0 sm:mr-2 h-5 w-5" /> Search
            </TabsTrigger>
            <TabsTrigger value="compatibility" className="h-full text-xs sm:text-base flex-col sm:flex-row gap-1">
              <Users className="mr-0 sm:mr-2 h-5 w-5" /> Compatibility
            </TabsTrigger>
             <TabsTrigger value="calculator" className="h-full text-xs sm:text-base flex-col sm:flex-row gap-1">
              <Calculator className="mr-0 sm:mr-2 h-5 w-5" /> Calculator
            </TabsTrigger>
          </TabsList>
          
          <Card className="mt-4 shadow-lg">
            <CardContent className="p-4 sm:p-6">
              <TabsContent value="scan">
                <ScanForm onScanComplete={handleScanComplete} />
              </TabsContent>
               <TabsContent value="search">
                <ManualSearch />
              </TabsContent>
              <TabsContent value="compatibility">
                <CompatibilityChecker fishList={fishList} setFishList={setFishList} />
              </TabsContent>
              <TabsContent value="calculator">
                <TankCalculator fishList={fishList} setFishList={setFishList} />
              </TabsContent>
            </CardContent>
          </Card>
        </Tabs>
      </div>
    </div>
  );
}
