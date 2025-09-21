
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { LoaderCircle, AlertCircle, Search, Fish, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { performBulkFishSearch } from '@/app/scan/actions';
import type { FishSearchResult } from '@/lib/types';
import { Skeleton } from './ui/skeleton';
import { Label } from './ui/label';

export function BulkSearchForm() {
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<FishSearchResult[]>([]);
  const { toast } = useToast();

  const handleSearch = async () => {
    if (!searchText.trim()) {
      setError('Please enter at least one fish name to search.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResults([]);

    const response = await performBulkFishSearch({ searchText });

    if (response.success && response.data) {
      setResults(response.data);
      const foundCount = response.data.filter(r => r.status === 'found').length;
      toast({
        title: 'Search Complete',
        description: `Found ${foundCount} of ${response.data.length} fish.`,
      });
    } else {
      setError(response.error || 'An unexpected error occurred.');
      toast({
        variant: 'destructive',
        title: 'Search Failed',
        description: response.error || 'Please try again.',
      });
    }

    setIsLoading(false);
  };
  
  const handleClear = () => {
    setSearchText('');
    setResults([]);
    setError(null);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="bulk-search-input" className="font-semibold">Paste your fish list here:</Label>
        <Textarea
          id="bulk-search-input"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="e.g., Neoon Tetra, guppie&#10;Angelfsih&#10;Zebra Dano"
          rows={4}
          className="text-base"
          disabled={isLoading}
        />
         <div className="flex flex-col sm:flex-row gap-2">
            <Button onClick={handleSearch} disabled={isLoading || !searchText.trim()} className="w-full sm:flex-1">
              {isLoading ? (
                <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Searching...</>
              ) : (
                <><Search className="mr-2 h-4 w-4" /> Search</>
              )}
            </Button>
            <Button onClick={handleClear} variant="outline" className="w-full sm:w-auto">
                <XCircle className="mr-2 h-4 w-4" /> Clear
            </Button>
         </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, index) => (
                <Card key={index} className="overflow-hidden">
                    <CardHeader className="p-0">
                        <Skeleton className="w-full aspect-square" />
                    </CardHeader>
                    <CardContent className="p-4 space-y-2">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                    </CardContent>
                </Card>
            ))}
        </div>
      )}

      {results.length > 0 && !isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {results.map((result, index) => (
            <Card key={index} className="overflow-hidden shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col">
              <CardHeader className="p-0">
                <div className="aspect-square relative w-full bg-muted">
                  {result.imageUrl !== 'placeholder.png' ? (
                     <Image
                        src={result.imageUrl}
                        alt={result.commonName}
                        fill
                        objectFit="cover"
                        data-ai-hint="fish underwater"
                      />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-4 text-center">
                        <Fish className="h-8 w-8 mb-2"/>
                        <p className="text-xs">Image not found for "{result.originalQuery}"</p>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-4 flex-grow flex flex-col justify-between">
                <div>
                    <CardTitle className="text-base font-semibold truncate" title={result.commonName}>
                        {result.commonName}
                    </CardTitle>
                    <CardDescription className="text-xs truncate italic" title={result.scientificName}>
                        {result.scientificName}
                    </CardDescription>
                </div>
                {result.status === 'not_found' && (
                     <p className="text-xs text-destructive mt-2">Original query: "{result.originalQuery}"</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
