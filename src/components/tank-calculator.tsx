
'use client';

import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { X, LoaderCircle, Ruler, Plus, Minus, Calculator, Droplet } from 'lucide-react';
import { performStockingCalculation } from '@/app/scan/actions';
import type { TankStockingResult } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { FishSearch } from './fish-search';
import { Card, CardContent } from './ui/card';
import { Progress } from './ui/progress';
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

interface FishStock {
  species: string;
  quantity: number;
}

interface TankCalculatorProps {
  fishList: string[];
  setFishList: React.Dispatch<React.SetStateAction<string[]>>;
}

export function TankCalculator({ fishList, setFishList }: TankCalculatorProps) {
  const [tankDimensions, setTankDimensions] = useState({ length: '', width: '', height: '' });
  const [unit, setUnit] = useState<'inches' | 'cm'>('inches');
  const [fishQuantities, setFishQuantities] = useState<Record<string, number>>({});
  const [result, setResult] = useState<TankStockingResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddFish = (fish: string) => {
    if (fish && !fishList.includes(fish)) {
      setFishList([...fishList, fish]);
      setFishQuantities(prev => ({ ...prev, [fish]: 1 }));
    }
  };

  const handleRemoveFish = (fishToRemove: string) => {
    setFishList(fishList.filter(fish => fish !== fishToRemove));
    setFishQuantities(prev => {
      const newQuantities = { ...prev };
      delete newQuantities[fishToRemove];
      return newQuantities;
    });
    setResult(null);
  };
  
  const handleQuantityChange = (species: string, change: number) => {
      setFishQuantities(prev => ({
          ...prev,
          [species]: Math.max(1, (prev[species] || 1) + change)
      }));
  };

  const handleDimensionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setTankDimensions(prev => ({ ...prev, [name]: value }));
  };

  const handleCalculate = async () => {
    setError(null);
    const { length, width, height } = tankDimensions;
    if (!length || !width || !height) {
      setError('Please enter all tank dimensions.');
      return;
    }
    if (fishList.length === 0) {
      setError('Please add at least one fish.');
      return;
    }
    
    setIsLoading(true);
    setResult(null);

    const fishData = fishList.map(species => ({
        species,
        quantity: fishQuantities[species] || 1,
    }));

    const res = await performStockingCalculation({
      tankDetails: {
        length: Number(length),
        width: Number(width),
        height: Number(height),
        unit: unit,
      },
      fish: fishData,
    });

    if (res.success && res.data) {
      setResult(res.data);
    } else {
      setError(res.error || 'An unknown error occurred.');
    }
    setIsLoading(false);
  };
  
  const getStockingColor = (level: number) => {
      if (level > 120) return 'bg-red-500';
      if (level > 100) return 'bg-yellow-500';
      return 'bg-primary';
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Ruler className="mx-auto h-10 w-10 text-muted-foreground" />
        <h2 className="text-2xl font-bold mt-2">Tank Stocking Calculator</h2>
        <p className="text-muted-foreground">Estimate if your tank is the right size for your fish.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
            <div className='flex justify-between items-center'>
                <h3 className="font-semibold text-lg">1. Enter Tank Dimensions</h3>
                <ToggleGroup type="single" value={unit} onValueChange={(value: 'inches' | 'cm') => value && setUnit(value)} aria-label="Units">
                    <ToggleGroupItem value="inches" aria-label="Inches">in</ToggleGroupItem>
                    <ToggleGroupItem value="cm" aria-label="Centimeters">cm</ToggleGroupItem>
                </ToggleGroup>
            </div>
            <div className="grid grid-cols-3 gap-2">
                <div>
                <Label htmlFor="length">Length</Label>
                <Input id="length" name="length" type="number" placeholder="L" value={tankDimensions.length} onChange={handleDimensionChange} />
                </div>
                <div>
                <Label htmlFor="width">Width</Label>
                <Input id="width" name="width" type="number" placeholder="W" value={tankDimensions.width} onChange={handleDimensionChange} />
                </div>
                <div>
                <Label htmlFor="height">Height</Label>
                <Input id="height" name="height" type="number" placeholder="H" value={tankDimensions.height} onChange={handleDimensionChange} />
                </div>
            </div>
        </div>

        <div className="space-y-4">
            <h3 className="font-semibold text-lg">2. Add Your Fish</h3>
            <FishSearch onAddFish={handleAddFish} />
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-lg mb-2">Your Fish List</h3>
        <div className="p-4 bg-muted/50 rounded-lg min-h-[100px] space-y-3">
          {fishList.length > 0 ? (
            fishList.map(fish => (
              <div key={fish} className="flex justify-between items-center bg-background p-2 rounded-md">
                <span className="font-medium">{fish}</span>
                <div className="flex items-center gap-2">
                  <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => handleQuantityChange(fish, -1)}>
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-6 text-center">{fishQuantities[fish] || 1}</span>
                   <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => handleQuantityChange(fish, 1)}>
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleRemoveFish(fish)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-muted-foreground text-sm py-4">Add fish to calculate your tank's stocking level.</p>
          )}
        </div>
      </div>
      
      <Button onClick={handleCalculate} disabled={isLoading || fishList.length === 0} className="w-full h-12 text-base">
        {isLoading ? (
          <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Calculating...</>
        ) : (
          <><Calculator className="mr-2 h-4 w-4" /> Calculate Volume & Stocking</>
        )}
      </Button>

      {error && <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}

      {result && (
        <Card className="shadow-sm animate-in fade-in-50">
            <CardContent className="p-6 space-y-4">
                <div className="text-center space-y-2">
                    <p className="text-muted-foreground">Estimated Stocking Level</p>
                    <p className="text-4xl font-bold">{result.stockingLevelPercent}%</p>
                    <Progress value={result.stockingLevelPercent} className="h-4 [&>div]:bg-primary" indicatorClassName={getStockingColor(result.stockingLevelPercent)} />
                    <p className="font-semibold">{result.stockingLevel}</p>
                </div>

                <div className="text-center">
                  <p className="flex items-center justify-center gap-2 text-muted-foreground">
                    <Droplet className="h-4 w-4"/>
                    <span>Tank Volume: ~{result.totalVolume.toFixed(1)} gallons</span>
                  </p>
                </div>

                <Alert>
                    <AlertTitle className="font-bold">Summary</AlertTitle>
                    <AlertDescription>{result.summary}</AlertDescription>
                </Alert>

                {result.recommendations && result.recommendations.length > 0 && (
                    <div>
                        <h4 className="font-semibold mb-2">Recommendations:</h4>
                        <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                            {result.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
                        </ul>
                    </div>
                )}
            </CardContent>
        </Card>
      )}
    </div>
  );
}
