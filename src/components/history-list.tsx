'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { getHistory, setLatestScan } from '@/lib/history';
import type { ScanResult } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { History, Bug, CheckCircle } from 'lucide-react';

export function HistoryList() {
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    setHistory(getHistory());
    setLoading(false);
  }, []);
  
  const handleViewResult = (result: ScanResult) => {
    setLatestScan(result);
    router.push('/results');
  };

  if (loading) {
    return <div className="text-center text-muted-foreground">Loading history...</div>;
  }

  if (history.length === 0) {
    return (
        <Card className="w-full text-center py-12 shadow-lg border-dashed">
            <CardHeader>
                <History className="mx-auto h-12 w-12 text-muted-foreground" />
                <CardTitle>No History Found</CardTitle>
                <CardContent className="mt-2 text-muted-foreground">Your past scans will appear here.</CardContent>
            </CardHeader>
            <CardFooter className="justify-center">
                 <Button onClick={() => router.push('/scan')}>Start Your First Scan</Button>
            </CardFooter>
        </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {history.map((item) => {
        const primaryGuess = item.speciesGuesses && item.speciesGuesses[0] ? item.speciesGuesses[0] : null;
        if (!primaryGuess) return null;

        return (
          <Card key={item.id} className="flex flex-col overflow-hidden shadow-md hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="p-0">
               <div className="aspect-video relative w-full">
                  <Image 
                      src={item.photoDataUri} 
                      alt={primaryGuess.commonName} 
                      layout="fill" 
                      objectFit="cover"
                      data-ai-hint="fish underwater" />
               </div>
            </CardHeader>
            <CardContent className="p-4 flex-grow">
              <CardTitle className="text-lg font-semibold truncate">{primaryGuess.commonName}</CardTitle>
              <p className="text-sm text-muted-foreground">{new Date(item.timestamp).toLocaleDateString()}</p>
              <div className="mt-2 flex items-center gap-2">
                  {item.diseaseDetected ? (
                      <Badge variant="destructive"><Bug className="mr-1 h-3 w-3" />Disease</Badge>
                  ) : (
                      <Badge variant="secondary" className="bg-accent/50"><CheckCircle className="mr-1 h-3 w-3" />Healthy</Badge>
                  )}
              </div>
            </CardContent>
            <CardFooter className="p-4 pt-0">
              <Button variant="outline" className="w-full" onClick={() => handleViewResult(item)}>
                View Details
              </Button>
            </CardFooter>
          </Card>
        )
      })}
    </div>
  );
}
