
'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useHistory, setLatestScan } from '@/lib/history';
import type { ScanResult } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { History, Bug, CheckCircle, Search, Fish, LoaderCircle } from 'lucide-react';
import { useUser } from '@/firebase';
import { Skeleton } from './ui/skeleton';

export function HistoryList() {
  const { user, isUserLoading } = useUser();
  const { data: history, isLoading: isHistoryLoading, error } = useHistory();
  const router = useRouter();

  const handleViewResult = (result: ScanResult) => {
    setLatestScan(result);
    router.push('/results');
  };

  if (isUserLoading || isHistoryLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
           <Card key={i} className="flex flex-col overflow-hidden">
              <CardHeader className="p-0">
                  <Skeleton className="aspect-video w-full" />
              </CardHeader>
              <CardContent className="p-4 flex-grow space-y-2">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-5 w-20" />
              </CardContent>
              <CardFooter className="p-4 pt-0">
                  <Skeleton className="h-10 w-full" />
              </CardFooter>
            </Card>
        ))}
      </div>
    );
  }

  if (!user) {
     return (
       <Card className="w-full text-center py-12 shadow-lg border-dashed">
            <CardHeader>
                <History className="mx-auto h-12 w-12 text-muted-foreground" />
                <CardTitle>Sign In to View History</CardTitle>
                <CardContent className="mt-2 text-muted-foreground">
                    Your scan history is saved to your account. Please sign in to see your past scans.
                </CardContent>
            </CardHeader>
        </Card>
     )
  }

  if (history && history.length === 0) {
     return (
       <Card className="w-full text-center py-12 shadow-lg border-dashed">
            <CardHeader>
                <History className="mx-auto h-12 w-12 text-muted-foreground" />
                <CardTitle>No History Found</CardTitle>
                <CardContent className="mt-2 text-muted-foreground">
                    Your past scans will appear here once you save them.
                </CardContent>
            </CardHeader>
            <CardFooter className="justify-center">
                <Button onClick={() => router.push('/')}>Start Your First Scan</Button>
            </CardFooter>
        </Card>
     )
  }

  return (
    <div className='space-y-6'>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {history && history.map((item) => {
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
                 {item.timestamp && (
                    <p className="text-sm text-muted-foreground">
                        {new Date((item.timestamp as any).seconds * 1000).toLocaleDateString()}
                    </p>
                 )}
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
    </div>
  )
}
