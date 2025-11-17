
'use client';

import { useState } from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { X, LoaderCircle, Check, AlertTriangle, Users, GitCompareArrows } from 'lucide-react';
import { performCompatibilityCheck } from '@/app/scan/actions';
import type { CompatibilityResult, CompatibilitySummary } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { FishSearch } from './fish-search';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

interface CompatibilityCheckerProps {
  fishList: string[];
  setFishList: React.Dispatch<React.SetStateAction<string[]>>;
}

export function CompatibilityChecker({ fishList, setFishList }: CompatibilityCheckerProps) {
  const [result, setResult] = useState<CompatibilitySummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddFish = (fish: string) => {
    if (fish && !fishList.includes(fish)) {
      setFishList([...fishList, fish]);
    }
  };

  const handleRemoveFish = (fishToRemove: string) => {
    setFishList(fishList.filter(fish => fish !== fishToRemove));
    setResult(null);
  };

  const handleCheckCompatibility = async () => {
    setError(null);
    if (fishList.length < 2) {
      setError('Please add at least two fish to check compatibility.');
      return;
    }
    setIsLoading(true);
    setResult(null);
    const res = await performCompatibilityCheck({ species: fishList });
    if (res.success && res.data) {
      setResult(res.data);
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

  const getCompatibilityRowClass = (level: CompatibilityResult['compatibility']) => {
    switch (level) {
      case 'Compatible':
        return 'bg-green-500/10';
      case 'Caution':
        return 'bg-yellow-500/10';
      case 'Incompatible':
        return 'bg-red-500/10';
      default:
        return '';
    }
  }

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

      {result && (
        <div className="space-y-4 pt-4 animate-in fade-in-50">
            <h3 className="text-xl font-semibold text-center">Compatibility Results</h3>
            {result.overallCompatibilitySummary && (
                <Alert>
                    <AlertTitle>Overall Summary</AlertTitle>
                    <AlertDescription>{result.overallCompatibilitySummary}</AlertDescription>
                </Alert>
            )}
            <Card>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Pair</TableHead>
                            <TableHead>Compatibility</TableHead>
                            <TableHead className='hidden md:table-cell'>Reason</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                    {result.compatibilityResults.map((res, index) => (
                        <TableRow key={index} className={getCompatibilityRowClass(res.compatibility)}>
                            <TableCell className="font-medium">{res.fish1} & {res.fish2}</TableCell>
                            <TableCell>
                                <div className='flex items-center gap-2'>
                                    {getCompatibilityIcon(res.compatibility)}
                                    <span className="font-semibold">{res.compatibility}</span>
                                </div>
                                <p className='text-sm text-muted-foreground md:hidden mt-1'>{res.reason}</p>
                            </TableCell>
                            <TableCell className='hidden md:table-cell'>{res.reason}</TableCell>
                        </TableRow>
                    ))}
                    </TableBody>
                </Table>
            </Card>
        </div>
      )}
    </div>
  );
}
