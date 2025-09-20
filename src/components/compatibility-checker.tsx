
'use client';

import { useState } from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { X, LoaderCircle, Check, AlertTriangle, Users, GitCompareArrows } from 'lucide-react';
import { performCompatibilityCheck } from '@/app/scan/actions';
import type { CompatibilityResult } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { FishSearch } from './fish-search';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

interface CompatibilityCheckerProps {
  fishList: string[];
  setFishList: React.Dispatch<React.SetStateAction<string[]>>;
}

export function CompatibilityChecker({ fishList, setFishList }: CompatibilityCheckerProps) {
  const [results, setResults] = useState<CompatibilityResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddFish = (fish: string) => {
    if (fish && !fishList.includes(fish)) {
      setFishList([...fishList, fish]);
    }
  };

  const handleRemoveFish = (fishToRemove: string) => {
    setFishList(fishList.filter(fish => fish !== fishToRemove));
    setResults([]);
  };

  const handleCheckCompatibility = async () => {
    setError(null);
    if (fishList.length < 2) {
      setError('Please add at least two fish to check compatibility.');
      return;
    }
    setIsLoading(true);
    setResults([]);
    const res = await performCompatibilityCheck({ species: fishList });
    if (res.success && res.data) {
      setResults(res.data);
    } else {
      setError(res.error || 'An unknown error occurred.');
    }
    setIsLoading(false);
  };

  const getCompatibilityIcon = (level: CompatibilityResult['compatibility']) => {
    switch (level) {
      case 'Compatible':
        return <Check className="h-5 w-5 text-green-500" />;
      case 'Caution':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'Incompatible':
        return <X className="h-5 w-5 text-red-500" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Users className="mx-auto h-10 w-10 text-muted-foreground" />
        <h2 className="text-2xl font-bold mt-2">Fish Compatibility Checker</h2>
        <p className="text-muted-foreground">Add fish to see if they can live together peacefully.</p>
      </div>

      <div className="space-y-4">
        <FishSearch onAddFish={handleAddFish} />
        
        <div className="p-4 bg-muted/50 rounded-lg min-h-[80px]">
          {fishList.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {fishList.map(fish => (
                <Badge key={fish} variant="secondary" className="text-base py-1 pl-3 pr-1">
                  {fish}
                  <button onClick={() => handleRemoveFish(fish)} className="ml-2 rounded-full hover:bg-background/50 p-0.5">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground text-sm py-4">Your selected fish will appear here.</p>
          )}
        </div>
      </div>
      
      <Button onClick={handleCheckCompatibility} disabled={isLoading || fishList.length < 2} className="w-full h-10 sm:h-12 text-base">
        {isLoading ? (
          <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Checking...</>
        ) : (
          <><GitCompareArrows className="mr-2 h-4 w-4" /> Check Compatibility</>
        )}
      </Button>

      {error && <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}

      {results.length > 0 && (
        <div className="space-y-4 pt-4">
            <h3 className="text-xl font-semibold text-center">Compatibility Results</h3>
            <div className="space-y-3">
            {results.map((result, index) => (
                <Card key={index} className="shadow-sm">
                    <CardContent className="p-4 flex items-start gap-4">
                        <div className="pt-1">{getCompatibilityIcon(result.compatibility)}</div>
                        <div className="flex-grow">
                            <p className="font-bold">{result.fish1} & {result.fish2}</p>
                            <p className="text-sm"><strong className="capitalize">{result.compatibility}:</strong> {result.reason}</p>
                        </div>
                    </CardContent>
                </Card>
            ))}
            </div>
        </div>
      )}
    </div>
  );
}
