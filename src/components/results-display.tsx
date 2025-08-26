
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getLatestScan, saveScanToHistory, getHistory, setLatestScan } from '@/lib/history';
import type { ScanResult, ChatMessage, SpeciesGuess } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Thermometer, Bug, CheckCircle, HelpCircle, Save, Info, Send, LoaderCircle, Sparkles, ArrowLeft, ArrowRight, ShieldAlert, ListChecks, TestTube, Lightbulb, UserCheck, ScanLine, Stethoscope, Check, Edit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from './ui/input';
import { performChat, performHealthAnalysis } from '@/app/scan/actions';
import { cn } from '@/lib/utils';

export function ResultsDisplay() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [isAnalyzingHealth, setIsAnalyzingHealth] = useState(false);
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualSpeciesName, setManualSpeciesName] = useState('');
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const data = getLatestScan();
    const historyData = getHistory();
    setHistory(historyData);
    if (data) {
      setResult(data);
      const historyIndex = historyData.findIndex(item => item.id === data.id);
      setCurrentIndex(historyIndex);
      setIsSaved(historyIndex !== -1);
    }
    setLoading(false);
  }, []);

  const handleSaveToHistory = () => {
    if (result) {
      saveScanToHistory(result);
      setIsSaved(true);
      const updatedHistory = getHistory();
      setHistory(updatedHistory);
      setCurrentIndex(updatedHistory.findIndex(item => item.id === result.id));
      toast({
        title: "Scan Saved",
        description: "The result has been added to your history.",
      });
    }
  };

  const handleHealthAnalysis = async () => {
    if (!result) return;
    setIsAnalyzingHealth(true);
    const primaryGuess = result.speciesGuesses[0];

    const healthResult = await performHealthAnalysis({
      photoDataUri: result.photoDataUri,
      fishSpecies: primaryGuess.commonName,
    });
    
    if (healthResult.success) {
      const updatedResult = {
        ...result,
        diseaseDetected: healthResult.diseaseDetected!,
        diseaseInfo: healthResult.diseaseInfo!,
      };
      setResult(updatedResult);
      setLatestScan(updatedResult);
       if (isSaved) {
        saveScanToHistory(updatedResult);
      }
    } else {
        toast({
            variant: 'destructive',
            title: 'Health Analysis Failed',
            description: healthResult.error || 'Could not complete the health check.',
        });
    }

    setIsAnalyzingHealth(false);
  };

  const navigateHistory = (direction: 'next' | 'prev') => {
    if (history.length === 0 || currentIndex === -1) return;

    let nextIndex;
    if (direction === 'next') {
      nextIndex = (currentIndex + 1) % history.length;
    } else {
      nextIndex = (currentIndex - 1 + history.length) % history.length;
    }

    const nextResult = history[nextIndex];
    if (nextResult) {
      setLatestScan(nextResult);
      setResult(nextResult);
      setCurrentIndex(nextIndex);
      setIsSaved(true);
      setChatInput('');
    }
  };

  const submitQuestion = async (question: string) => {
    if (!question.trim() || !result || !result.speciesGuesses[0]) return;
  
    setIsChatting(true);
  
    const userMessage: ChatMessage = { role: 'user', content: question };
  
    const updatedResultWithUserMessage = {
        ...result,
        chatHistory: [...(result.chatHistory || []), userMessage],
    };
    setResult(updatedResultWithUserMessage);
  
    const chatRequest = {
      speciesName: result.speciesGuesses[0].commonName,
      diseaseDescription: result.diseaseInfo?.name || '',
      question: question,
    };
  
    const res = await performChat(chatRequest);
  
    let finalResult;
  
    if (res.success && res.answer) {
      const assistantMessage: ChatMessage = { role: 'assistant', content: res.answer };
      finalResult = {
        ...updatedResultWithUserMessage,
        chatHistory: [...updatedResultWithUserMessage.chatHistory, assistantMessage],
      };
    } else {
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: `Error: ${res.error || 'Could not get an answer.'}`,
      };
      finalResult = {
        ...updatedResultWithUserMessage,
        chatHistory: [...updatedResultWithUserMessage.chatHistory, errorMessage],
      };
    }
  
    setResult(finalResult);
    setLatestScan(finalResult);
    if (isSaved) {
      saveScanToHistory(finalResult);
    }
  
    setIsChatting(false);
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(chatInput);
    setChatInput('');
  };

  const handleSuggestionClick = (suggestion: string) => {
    submitQuestion(suggestion);
  };
  
  const handleSelectSpecies = (selectedIndex: number) => {
    if (!result || selectedIndex === 0) return;

    const newGuesses = [...result.speciesGuesses];
    const selectedGuess = newGuesses.splice(selectedIndex, 1)[0];
    newGuesses.unshift(selectedGuess);

    const updatedResult: ScanResult = {
      ...result,
      speciesGuesses: newGuesses,
      // Reset health analysis when species changes
      diseaseDetected: null, 
      diseaseInfo: null,
    };
    
    setResult(updatedResult);
    setLatestScan(updatedResult);
    if(isSaved) {
        saveScanToHistory(updatedResult);
    }
  };

  const handleManualSpeciesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualSpeciesName.trim() || !result) return;
    
    const manualGuess: SpeciesGuess = {
      commonName: manualSpeciesName.trim(),
      scientificName: 'Manually Specified',
      confidenceLevel: 1, // Treat as 100% confident since user provided it
    };

    const updatedResult: ScanResult = {
      ...result,
      speciesGuesses: [manualGuess, ...result.speciesGuesses.filter(g => g.scientificName !== 'Manually Specified')],
      diseaseDetected: null, 
      diseaseInfo: null,
    };

    setResult(updatedResult);
    setLatestScan(updatedResult);
    if (isSaved) {
      saveScanToHistory(updatedResult);
    }

    setManualSpeciesName('');
    setShowManualInput(false);
    toast({ title: "Species Updated", description: `Analysis will now use "${manualGuess.commonName}".` });
  };


  if (loading) {
    return (
       <Card className="w-full overflow-hidden shadow-lg">
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-6">
            <Skeleton className="w-full h-64 rounded-lg" />
            <div className="space-y-4">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-5/6" />
              <Skeleton className="h-10 w-full" />
            </div>
          </CardContent>
          <CardFooter className="flex-col sm:flex-row gap-2">
            <Skeleton className="h-10 w-full sm:w-32" />
            <Skeleton className="h-10 w-full sm:w-36" />
          </CardFooter>
        </Card>
    );
  }

  if (!result || !result.speciesGuesses || result.speciesGuesses.length === 0) {
    return (
      <Card className="w-full text-center py-12 shadow-lg">
         <CardHeader>
          <HelpCircle className="mx-auto h-12 w-12 text-muted-foreground" />
          <CardTitle>No Result Found</CardTitle>
          <CardDescription>We couldn't find any scan data. Please scan a fish to see the results.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => router.push('/scan')}>Scan a Fish</Button>
        </CardContent>
      </Card>
    );
  }

  const primaryGuess = result.speciesGuesses[0];
  const suggestions = [
    `What does a ${primaryGuess.commonName} eat?`,
    `What is the typical habitat for a ${primaryGuess.commonName}?`,
    `How big can a ${primaryGuess.commonName} get?`,
    `Is ${primaryGuess.commonName} good for aquariums?`
  ];
  
  if (result.diseaseDetected && result.diseaseInfo) {
      suggestions.push(`Tell me more about treating ${result.diseaseInfo.name}.`);
  }

  const canNavigate = history.length > 1 && currentIndex !== -1;
  const severityColor = result.diseaseInfo?.severity === 'Serious Issue' ? 'text-destructive' : result.diseaseInfo?.severity === 'Mild Concern' ? 'text-amber-600' : 'text-muted-foreground';

  return (
    <div className="space-y-8">
      <Card className="w-full overflow-hidden shadow-lg animate-in fade-in-50">
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="text-3xl font-bold">{primaryGuess.commonName}</CardTitle>
            <p className="text-muted-foreground italic">{primaryGuess.scientificName}</p>
            <CardDescription>Analysis from {new Date(result.timestamp).toLocaleString()}</CardDescription>
          </div>
          {canNavigate && (
              <div className="flex gap-2">
                  <Button variant="outline" size="icon" onClick={() => navigateHistory('prev')} aria-label="Previous Scan">
                      <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => navigateHistory('next')} aria-label="Next Scan">
                      <ArrowRight className="h-4 w-4" />
                  </Button>
              </div>
          )}
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-6">
          <div className="md:col-span-1">
            <div className="aspect-video relative w-full rounded-lg overflow-hidden border">
              <Image src={result.photoDataUri} alt={`Scanned fish: ${primaryGuess.commonName}`} layout="fill" objectFit="cover" data-ai-hint="fish underwater" />
            </div>
          </div>
          <div className="md:col-span-1 space-y-4">
            <Card>
              <CardHeader className="p-4">
                  <CardTitle className="text-lg flex items-center gap-2"><Thermometer className="h-5 w-5"/> Species Identification</CardTitle>
                  <CardDescription className="text-xs">Select the most likely match below, or enter one manually.</CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-2">
                {result.speciesGuesses.map((guess, index) => (
                    <button 
                        key={index} 
                        className={cn(
                            "w-full text-left p-3 rounded-md border transition-all flex items-center justify-between",
                            index === 0 ? "bg-accent/30 border-accent shadow" : "hover:bg-muted/50"
                        )}
                        onClick={() => handleSelectSpecies(index)}
                        disabled={index === 0}
                    >
                        <div>
                            <p className={cn("font-semibold", index === 0 && "text-accent-foreground")}>{guess.commonName}</p>
                            <p className="text-xs text-muted-foreground italic">{guess.scientificName}</p>
                        </div>
                        <div className='flex items-center gap-2'>
                             <Badge variant={guess.scientificName === 'Manually Specified' ? 'default' : (index === 0 ? 'default' : 'secondary')} className={cn(index === 0 && "bg-accent text-accent-foreground")}>
                                {guess.scientificName === 'Manually Specified' ? 'Manual' : `${(guess.confidenceLevel * 100).toFixed(0)}%`}
                            </Badge>
                            {index === 0 && <Check className="h-5 w-5 text-primary" />}
                        </div>
                    </button>
                ))}
                <div className="pt-2">
                  {showManualInput ? (
                    <form onSubmit={handleManualSpeciesSubmit} className="flex gap-2">
                      <Input
                        value={manualSpeciesName}
                        onChange={(e) => setManualSpeciesName(e.target.value)}
                        placeholder="Enter fish name..."
                        className="h-9"
                        autoFocus
                      />
                      <Button type="submit" size="sm">Save</Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setShowManualInput(false)}>Cancel</Button>
                    </form>
                  ) : (
                    <Button variant="link" size="sm" className="text-muted-foreground p-0 h-auto" onClick={() => setShowManualInput(true)}>
                      <Edit className="mr-1 h-3 w-3" />
                      Incorrect? Enter species manually
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className={result.diseaseDetected === false ? "bg-accent/30" : ""}>
               <CardHeader className="p-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {result.diseaseDetected === null && <Stethoscope className="h-5 w-5" />}
                    {result.diseaseDetected === true && <Bug className="h-5 w-5 text-destructive"/>}
                    {result.diseaseDetected === false && <CheckCircle className="h-5 w-5"/>}
                    Health Analysis
                  </CardTitle>
               </CardHeader>
               <CardContent className="p-4 pt-0 space-y-4">
                  {result.diseaseDetected === null && (
                    <div className="flex flex-col items-start gap-4">
                        <p className="text-muted-foreground">The species has been identified. Would you like to check this fish for common diseases?</p>
                        <Button onClick={handleHealthAnalysis} disabled={isAnalyzingHealth}>
                            {isAnalyzingHealth ? (
                                <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" />Analyzing...</>
                            ) : (
                                <><Stethoscope className="mr-2 h-4 w-4" />Analyze Fish Health</>
                            )}
                        </Button>
                    </div>
                  )}

                  {result.diseaseDetected === true && result.diseaseInfo && (
                    <div>
                      <div className="flex justify-between items-center mb-4">
                         <p className="font-bold text-lg">{result.diseaseInfo.name}</p>
                         <Badge variant={result.diseaseInfo.severity === 'Serious Issue' ? "destructive" : "secondary"}>
                            <span className={severityColor}>{result.diseaseInfo.severity}</span>
                         </Badge>
                      </div>
                      <div className="space-y-3 text-sm">
                          <div>
                            <h4 className="font-semibold flex items-center gap-1.5"><Lightbulb className="h-4 w-4" /> Likely Causes</h4>
                            <ul className="list-disc list-inside pl-2 text-muted-foreground">
                              {result.diseaseInfo.causes.map((cause, i) => <li key={i}>{cause}</li>)}
                            </ul>
                          </div>
                          <div>
                            <h4 className="font-semibold flex items-center gap-1.5"><TestTube className="h-4 w-4" /> Recommendations</h4>
                             <ul className="list-disc list-inside pl-2 text-muted-foreground">
                              {result.diseaseInfo.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
                            </ul>
                          </div>
                      </div>
                    </div>
                  )}
                  {result.diseaseDetected === false && (
                    <p className="text-muted-foreground">No visible diseases or abnormalities detected.</p>
                  )}
               </CardContent>
            </Card>
          </div>
        </CardContent>
         <CardFooter className="flex-col gap-4 bg-muted/50 p-4">
            <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle className="font-semibold">Disclaimer</AlertTitle>
                <AlertDescription>
                    This AI analysis is for informational purposes only. Always consult a qualified aquatics expert or veterinarian for a definitive diagnosis and before starting any treatment.
                </AlertDescription>
            </Alert>
            <div className="flex flex-col sm:flex-row gap-2 w-full">
                <Button onClick={() => router.push('/scan')} className="w-full sm:w-auto">
                    <ScanLine className="mr-2 h-4 w-4" />
                    Scan New Fish
                </Button>
                <Button onClick={handleSaveToHistory} disabled={isSaved} variant="outline" className="w-full sm:w-auto">
                  <Save className="mr-2 h-4 w-4" />
                  {isSaved ? 'Saved' : 'Save'}
                </Button>
                <Link 
                  href={`https://www.google.com/search?q=${encodeURIComponent(primaryGuess.commonName + (result.diseaseDetected && result.diseaseInfo ? ' ' + result.diseaseInfo.name : ''))}`} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="w-full sm:w-auto"
                >
                  <Button variant="outline" className="w-full">
                    <Info className="mr-2 h-4 w-4" />
                    Learn More
                  </Button>
                </Link>
            </div>
        </CardFooter>
      </Card>
      
      <Card className="w-full shadow-lg animate-in fade-in-50 delay-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Sparkles /> Ask More Questions</CardTitle>
          <CardDescription>Have more questions about the {primaryGuess.commonName || 'fish'}? Ask away!</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2 h-64 overflow-y-auto p-4 border rounded-md bg-muted/20">
              {(result.chatHistory || []).length > 0 ? (
                result.chatHistory?.map((msg, index) => (
                  <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-3 rounded-lg ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                      <p className="text-sm">{msg.content}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <Sparkles className="h-8 w-8 mb-2" />
                  <p>Ask a question or try a suggestion!</p>
                </div>
              )}
            </div>
             {(result.chatHistory || []).length === 0 && (
                <div className="flex flex-wrap gap-2">
                    {suggestions.map((q, i) => (
                        <Button
                          key={i}
                          variant="outline"
                          size="sm"
                          onClick={() => handleSuggestionClick(q)}
                          disabled={isChatting}
                          className="text-xs h-auto py-1 px-2"
                        >
                          {q}
                        </Button>
                    ))}
                </div>
            )}
            <form onSubmit={handleChatSubmit} className="flex gap-2">
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask another question..."
                disabled={isChatting}
              />
              <Button type="submit" disabled={isChatting || !chatInput.trim()}>
                {isChatting ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span className="sr-only">Send</span>
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
