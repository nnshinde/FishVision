
'use client';

import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { X, LoaderCircle, Ruler, Plus, Minus, Calculator, Droplet, Fish } from 'lucide-react';
import { performStockingCalculation } from '@/app/scan/actions';
import type { TankStockingResult } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { FishSearch } from './fish-search';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from './ui/tooltip';
import { Separator } from './ui/separator';

interface FishStock {
  species: string;
  quantity: number;
}

interface TankCalculatorProps {
  fishList: string[];
  setFishList: React.Dispatch<React.SetStateAction<string[]>>;
}

export function TankCalculator({ fishList, setFishList }: TankCalculatorProps) {
  const [mode, setMode] = useState<'calculateStocking' | 'suggestTankSize'>('calculateStocking');
  const [tankDimensions, setTankDimensions] = useState({ length: '', width: '', height: '' });
  const [unit, setUnit] = useState<'inches' | 'cm'>('inches');
  const [fishQuantities, setFishQuantities] = useState<Record<string, number>>(() => {
    const initialQuantities: Record<string, number> = {};
    fishList.forEach(fish => {
      initialQuantities[fish] = 1;
    });
    return initialQuantities;
  });
  const [result, setResult] = useState<TankStockingResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCalculationDisabled = (mode === 'calculateStocking' && (!tankDimensions.length || !tankDimensions.width || !tankDimensions.height)) || (mode === 'suggestTankSize' && fishList.length === 0) || isLoading;

  const handleAddFish = (fish: string) => {
    if (fish && !fishList.includes(fish)) {
      setFishList(prevList => [...prevList, fish]);
      setFishQuantities(prev => ({ ...prev, [fish]: 1 }));
      setResult(null);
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
       setResult(null);
  };

  const handleDimensionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const sanitizedValue = value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
    setTankDimensions(prev => ({ ...prev, [name]: sanitizedValue }));
    setResult(null);
  };

   const handleUnitChange = (value: 'inches' | 'cm') => {
    if (value) {
      setUnit(value);
      setResult(null);
    }
  };

  const handleModeChange = (value: 'calculateStocking' | 'suggestTankSize') => {
    if (value) {
      setMode(value);
      setResult(null);
      setError(null);
    }
  };

  const handleCalculate = async () => {
    setError(null);
    if (mode === 'calculateStocking') {
      const { length, width, height } = tankDimensions;
      if (!length || !width || !height || parseFloat(length) <= 0 || parseFloat(width) <= 0 || parseFloat(height) <= 0) {
        setError('Please enter valid, positive numbers for all tank dimensions.');
        return;
      }
    } else {
      if (fishList.length === 0) {
        setError('Please add at least one fish to suggest a tank size.');
        return;
      }
    }
    
    setIsLoading(true);
    setResult(null);

    const fishData = fishList.map(species => ({
        species,
        quantity: fishQuantities[species] || 1,
    }));

    const res = await performStockingCalculation({
      calculationMode: mode,
      tankDetails: {
        length: Number(tankDimensions.length) || 0,
        width: Number(tankDimensions.width) || 0,
        height: Number(tankDimensions.height) || 0,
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
  
  const getStockingColorClass = (level: number) => {
      if (level > 120) return 'bg-red-500';
      if (level > 100) return 'bg-yellow-500';
      return 'bg-primary';
  }
  
  return (
    <div className="space-y-6">
      <div className="text-center">
        <Calculator className="mx-auto h-10 w-10 text-muted-foreground" />
        <h2 className="text-2xl font-bold mt-2">Tank Calculator</h2>
        <p className="text-muted-foreground">Plan your aquarium setup with precision.</p>
      </div>

      <ToggleGroup type="single" value={mode} onValueChange={handleModeChange} className="w-full grid grid-cols-2">
        <ToggleGroupItem value="calculateStocking" className="h-auto py-2 flex-col gap-1 text-xs sm:text-sm">
          <Ruler className="h-5 w-5 mb-1" />
          <span>Calculate Stocking Level</span>
        </ToggleGroupItem>
        <ToggleGroupItem value="suggestTankSize" className="h-auto py-2 flex-col gap-1 text-xs sm:text-sm">
          <Fish className="h-5 w-5 mb-1" />
          <span>Suggest a Tank Size</span>
        </ToggleGroupItem>
      </ToggleGroup>
      
      <div className="space-y-6 rounded-lg border p-4 sm:p-6">
        {/* Step 1 */}
        <div className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2"><span className="flex items-center justify-center h-6 w-6 rounded-full bg-primary text-primary-foreground text-sm font-bold">1</span> {mode === 'calculateStocking' ? 'Define Your Tank' : 'Choose Your Fish'}</h3>
            {mode === 'calculateStocking' ? (
                <div className="space-y-4 pl-8 border-l-2 border-primary/20 ml-3">
                    <div className='flex justify-end items-center'>
                        <ToggleGroup type="single" value={unit} onValueChange={handleUnitChange} aria-label="Units">
                            <ToggleGroupItem value="inches" aria-label="Inches">in</ToggleGroupItem>
                            <ToggleGroupItem value="cm" aria-label="Centimeters">cm</ToggleGroupItem>
                        </ToggleGroup>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <Label htmlFor="length">Length</Label>
                            <Input id="length" name="length" type="text" inputMode='decimal' placeholder="e.g., 36" value={tankDimensions.length} onChange={handleDimensionChange} />
                        </div>
                        <div>
                            <Label htmlFor="width">Width</Label>
                            <Input id="width" name="width" type="text" inputMode='decimal' placeholder="e.g., 12" value={tankDimensions.width} onChange={handleDimensionChange} />
                        </div>
                        <div>
                            <Label htmlFor="height">Height</Label>
                            <Input id="height" name="height" type="text" inputMode='decimal' placeholder="e.g., 16" value={tankDimensions.height} onChange={handleDimensionChange} />
                        </div>
                    </div>
                </div>
            ) : (
                <div className="pl-8 border-l-2 border-primary/20 ml-3">
                    <FishSearch onAddFish={handleAddFish} />
                </div>
            )}
        </div>
        
        <Separator />

        {/* Step 2 */}
        <div className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2"><span className="flex items-center justify-center h-6 w-6 rounded-full bg-primary text-primary-foreground text-sm font-bold">2</span> {mode === 'calculateStocking' ? 'Add Your Fish' : 'Set Quantities'}</h3>
            <div className="pl-8 border-l-2 border-primary/20 ml-3 space-y-4">
                {mode === 'calculateStocking' && <FishSearch onAddFish={handleAddFish} />}

                <div className="p-2 sm:p-4 bg-muted/50 rounded-lg min-h-[120px] space-y-3 max-h-64 overflow-y-auto">
                    {fishList.length > 0 ? (
                    fishList.map(fish => (
                        <div key={fish} className="flex justify-between items-center bg-background p-2 rounded-md shadow-sm">
                        <span className="font-medium flex-1 truncate pr-2">{fish}</span>
                        <div className="flex items-center gap-1 sm:gap-2">
                            <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => handleQuantityChange(fish, -1)}>
                            <Minus className="h-4 w-4" />
                            </Button>
                            <span className="w-8 text-center font-bold">{fishQuantities[fish] || 1}</span>
                            <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => handleQuantityChange(fish, 1)}>
                            <Plus className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleRemoveFish(fish)}>
                            <X className="h-4 w-4" />
                            </Button>
                        </div>
                        </div>
                    ))
                    ) : (
                    <div className="flex items-center justify-center h-full py-8">
                        <p className="text-center text-muted-foreground text-sm">Your selected fish will appear here.</p>
                    </div>
                    )}
                </div>
            </div>
        </div>
      </div>
      
      <Button onClick={handleCalculate} disabled={isCalculationDisabled} className="w-full h-10 sm:h-12 text-base">
        {isLoading ? <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Calculating...</> : <><Calculator className="mr-2 h-4 w-4" /> Calculate</>}
      </Button>

      {error && <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}

      {result && (
        <Card className="shadow-sm animate-in fade-in-50">
            <CardHeader>
                <CardTitle className="text-center text-xl">Calculation Results</CardTitle>
            </CardHeader>
            <CardContent className="p-6 pt-0 space-y-4">
                <div className="text-center space-y-2">
                    {mode === 'calculateStocking' ? (
                      <>
                        <p className="flex items-center justify-center gap-2 text-muted-foreground">
                            <Droplet className="h-4 w-4"/>
                            <span>Tank Volume: ~{result.totalVolume.toFixed(1)} gallons</span>
                        </p>
                        {fishList.length > 0 && (
                            <>
                                <p className="text-muted-foreground">Estimated Stocking Level</p>
                                <p className="text-4xl font-bold">{result.stockingLevelPercent}%</p>
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                        <Progress value={result.stockingLevelPercent > 150 ? 150 : result.stockingLevelPercent} className="h-4" indicatorClassName={getStockingColorClass(result.stockingLevelPercent)} />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                        <p>{result.stockingLevel}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            </>
                        )}
                      </>
                    ) : (
                      <>
                         <p className="text-muted-foreground">Recommended Minimum Tank Size</p>
                         <p className="text-4xl font-bold">~{result.totalVolume.toFixed(0)} Gallons</p>
                         <p className="text-sm text-muted-foreground">This is an estimate. Larger is often better.</p>
                      </>
                    )}
                </div>

                <Alert>
                    <AlertTitle className="font-bold">{result.summary}</AlertTitle>
                    {result.recommendations && result.recommendations.length > 0 && (
                        <AlertDescription>
                            <ul className="list-disc list-outside pl-5 mt-2 space-y-1">
                                {result.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
                            </ul>
                        </AlertDescription>
                    )}
                </Alert>
            </CardContent>
        </Card>
      )}
    </div>
  );
}

    