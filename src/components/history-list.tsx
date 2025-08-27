'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { getHistory, setLatestScan } from '@/lib/history';
import type { ScanResult } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { History, Bug, CheckCircle, Search, Fish } from 'lucide-react';
import { Input } from './ui/input';

export function HistoryList() {
  const [allHistory, setAllHistory] = useState<ScanResult[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<ScanResult[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const historyData = getHistory();
    setAllHistory(historyData);
    setFilteredHistory(historyData);
    setLoading(false);
  }, []);

  useEffect(() => {
    const lowercasedFilter = searchTerm.toLowerCase();
    const filteredData = allHistory.filter(item => {
      if (!item.speciesGuesses || item.speciesGuesses.length === 0) return false;

      const speciesMatch = item.speciesGuesses.some(guess => guess.commonName.toLowerCase().includes(lowercasedFilter));
      const diseaseMatch = item.diseaseInfo?.name.toLowerCase().includes(lowercasedFilter) || false;

      return speciesMatch || diseaseMatch;
    });
    setFilteredHistory(filteredData);
  }, [searchTerm, allHistory]);
  
  const handleViewResult = (result: ScanResult) => {
    setLatestScan(result);
    router.push('/results');
  };

  if (loading) {
    return <div className="text-center text-muted-foreground">Loading history...</div>;
  }
  
  return (
    <div className='space-y-6'>
        <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
                placeholder="Search by species or disease..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
            />
        </div>

        {filteredHistory.length === 0 ? (
             <Card className="w-full text-center py-12 shadow-lg border-dashed">
                <CardHeader>
                    <History className="mx-auto h-12 w-12 text-muted-foreground" />
                    <CardTitle>{searchTerm ? 'No Matching Scans' : 'No History Found'}</CardTitle>
                    <CardContent className="mt-2 text-muted-foreground">
                        {searchTerm ? 'Try a different search term.' : 'Your past scans will appear here.'}
                    </CardContent>
                </CardHeader>
                {!searchTerm && (
                    <CardFooter className="justify-center">
                        <Button onClick={() => router.push('/scan')}>Start Your First Scan</Button>
                    </CardFooter>
                )}
            </Card>
        ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredHistory.map((item) => {
                const primaryGuess = item.speciesGuesses[0];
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
                    {item.speciesGuesses.length > 1 && (
                        <p className="text-sm text-muted-foreground">and {item.speciesGuesses.length - 1} other species</p>
                    )}
                    <p className="text-sm text-muted-foreground">{new Date(item.timestamp).toLocaleDateString()}</p>
                    <div className="mt-2 flex items-center gap-2">
                        {item.diseaseDetected ? (
                            <Badge variant="destructive"><Bug className="mr-1 h-3 w-3" />{item.diseaseInfo?.name || "Disease"}</Badge>
                        ) : item.diseaseDetected === false ? (
                            <Badge variant="secondary" className="bg-green-100 text-green-800"><CheckCircle className="mr-1 h-3 w-3" />Healthy</Badge>
                        ): (
                            <Badge variant="outline">Not Analyzed</Badge>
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
        )}
    </div>
  )
}
