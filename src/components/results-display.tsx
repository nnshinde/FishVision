

'use client';

import * as React from 'react';
import { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { getLatestScan, saveScanToHistory, getHistory, setLatestScan, getAppSettings } from '@/lib/history';
import type { ScanResult, ChatMessage, SpeciesGuess, FishProfile } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Thermometer, Bug, CheckCircle, HelpCircle, Save, Info, Send, LoaderCircle, Sparkles, ArrowLeft, ArrowRight, ShieldAlert, ListChecks, TestTube, Lightbulb, UserCheck, ScanLine, Stethoscope, Check, Mic, MicOff, Volume2, Waves, SaveIcon, ChevronLeft, ChevronRight, Tags, BookOpen, GraduationCap, Droplet, Ruler, Fish as FishIconLucide, Users, X, Images, ExternalLink, Search, ShieldX } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from './ui/input';
import { performChat, performHealthAnalysis, performTextToSpeech, performGetFishProfile, performGetExampleImages } from '@/app/scan/actions';
import { cn } from '@/lib/utils';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "@/components/ui/carousel"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from './ui/tooltip';
import Link from 'next/link';

// Speech Recognition setup
const SpeechRecognition =
  (typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;

export function ResultsDisplay() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [isAnalyzingHealth, setIsAnalyzingHealth] = useState(false);
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isListening, setIsListening] = useState(false);
  const [audioCache, setAudioCache] = useState<Record<string, string>>({});
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [isFetchingProfile, setIsFetchingProfile] = useState(false);
  const [isFetchingExamples, setIsFetchingExamples] = useState(false);
  

  const [carouselApi, setCarouselApi] = React.useState<CarouselApi>()
  const [currentSlide, setCurrentSlide] = React.useState(0)

  const router = useRouter();
  const { toast } = useToast();
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chatHistoryRef = useRef<HTMLDivElement>(null);


   useEffect(() => {
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [result?.chatHistory]);

  useEffect(() => {
    const data = getLatestScan();
    const historyData = getHistory();
    setHistory(historyData);

    if (data) {
      setResult(data);
      setCurrentSlide(data.activeSpeciesIndex || 0);
      const historyIndex = historyData.findIndex(item => item.id === data.id);
      setCurrentIndex(historyIndex);
      setIsSaved(historyIndex !== -1);
    }
    setLoading(false);

     if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-IN';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[event.results.length - 1][0].transcript.trim();
        setChatInput(transcript);
        stopListening();
      };
      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error !== 'no-speech') {
            toast({ variant: 'destructive', title: 'Voice Error', description: `Could not recognize speech: ${event.error}` });
        }
        stopListening();
      };
      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

  }, []);

  useEffect(() => {
    if (!carouselApi) return;
 
    setCurrentSlide(carouselApi.selectedScrollSnap())
    carouselApi.on("select", () => {
      handleFishChange(carouselApi.selectedScrollSnap());
      setCurrentSlide(carouselApi.selectedScrollSnap())
    })
  }, [carouselApi])

  const handleFishChange = (index: number) => {
      if (!result) return;
      const updatedResult = { ...result, activeSpeciesIndex: index, exampleImages: null, fishProfile: null, chatHistory: [], diseaseDetected: null, diseaseInfo: null };
      setResult(updatedResult);
      setLatestScan(updatedResult);
  }

  const handleSaveToHistory = () => {
    if (result && !result.isSearchResult) {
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
    if (!result || !result.speciesGuesses || isAnalyzingHealth || result.isSearchResult) return;
    setIsAnalyzingHealth(true);
    const activeFish = result.speciesGuesses[result.activeSpeciesIndex];

    const healthResult = await performHealthAnalysis({
      photoDataUri: result.photoDataUri,
      fishSpecies: activeFish.commonName,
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
  
    const handleIncorrectDisease = () => {
        if (!result) return;
        const updatedResult: ScanResult = {
            ...result,
            diseaseDetected: null,
            diseaseInfo: null,
            resetDisease: true, // Mark that user has reset this
        };
        setResult(updatedResult);
        setLatestScan(updatedResult);
        if (isSaved) {
            saveScanToHistory(updatedResult);
        }
        toast({
            title: 'Diagnosis Cleared',
            description: 'The AI diagnosis has been dismissed.',
        });
    };

    const handleIncorrectIdentification = (indexToRemove: number) => {
        if (!result) return;

        const updatedGuesses = result.speciesGuesses.filter((_, index) => index !== indexToRemove);

        if (updatedGuesses.length === 0) {
            setResult(null); 
            setLatestScan(null); 
            toast({
                title: 'Identification Cleared',
                description: 'All identifications have been dismissed. Please try a new scan or search.',
            });
            // Don't save an empty result to history, effectively removing it if it was there
            const newHistory = history.filter(item => item.id !== result.id);
            saveScanToHistory(newHistory.length > 0 ? newHistory[0] : null); // Bit of a hack to update history
            if (newHistory.length === 0) window.localStorage.removeItem('fishvision_history');

            return;
        }

        const newActiveIndex = Math.max(0, indexToRemove -1);
        
        const updatedResult: ScanResult = {
            ...result,
            speciesGuesses: updatedGuesses,
            activeSpeciesIndex: newActiveIndex,
            // Reset downstream data since the fish changed
            diseaseDetected: null,
            diseaseInfo: null,
            fishProfile: null,
            exampleImages: null,
            chatHistory: [],
        };
        
        setResult(updatedResult);
        setLatestScan(updatedResult);
        if (isSaved) {
            saveScanToHistory(updatedResult);
        }

        toast({
            title: 'Identification Dismissed',
            description: 'Showing next best guess.',
        });
        
        // Need to manually re-initialize the carousel
        if (carouselApi) {
          carouselApi.reInit();
          carouselApi.scrollTo(newActiveIndex, true);
        }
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
      router.push('/results?q=' + nextResult.id); // Force reload
    }
  };

  const submitQuestion = async (question: string) => {
    if (!question.trim() || !result || !result.speciesGuesses || result.speciesGuesses.length === 0) return;
  
    const activeFish = result.speciesGuesses[result.activeSpeciesIndex];
    setIsChatting(true);
  
    const userMessage: ChatMessage = { role: 'user', content: question };
  
    const updatedResultWithUserMessage = {
        ...result,
        chatHistory: [...(result.chatHistory || []), userMessage],
    };
    setResult(updatedResultWithUserMessage);
  
    const chatRequest = {
      speciesName: activeFish.commonName,
      diseaseDescription: result.diseaseInfo?.name || '',
      question: question,
      history: result.chatHistory || [],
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

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch(e) {
        console.error("Could not start recognition:", e);
        setIsListening(false);
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const toggleListen = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }

  const playAudio = (audioDataUri: string) => {
    if (audioRef.current) {
        audioRef.current.src = audioDataUri;
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
        audioRef.current.onended = () => {
            setPlayingAudio(null);
        };
    }
  }

  const handlePlayAudio = async (text: string, messageId: string) => {
    if (playingAudio === messageId) {
        if(audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
        setPlayingAudio(null);
        return;
    }

    setPlayingAudio(messageId); // Indicate loading for this specific message

    // Check cache first
    if (audioCache[messageId]) {
        playAudio(audioCache[messageId]);
        return;
    }

    // If not in cache, fetch from API
    const res = await performTextToSpeech({ text });
    if (res.success && res.audioDataUri) {
        setAudioCache(prev => ({ ...prev, [messageId]: res.audioDataUri! }));
        playAudio(res.audioDataUri);
    } else {
      toast({
        variant: 'destructive',
        title: 'Audio Failed',
        description: res.error || 'Could not generate audio.',
      });
      setPlayingAudio(null); // Stop loading indicator on failure
    }
  };

    const handleGetProfile = async () => {
        if (!result || !result.speciesGuesses || isFetchingProfile || result.speciesGuesses.length === 0) return;
        setIsFetchingProfile(true);
        const activeFish = result.speciesGuesses[result.activeSpeciesIndex];

        const profileResult = await performGetFishProfile({ speciesName: activeFish.commonName });
        
        if (profileResult.success && profileResult.profile) {
            const updatedResult = { ...result, fishProfile: profileResult.profile };
            setResult(updatedResult);
            setLatestScan(updatedResult);
            if (isSaved) {
                saveScanToHistory(updatedResult);
            }
        } else {
            toast({
                variant: 'destructive',
                title: 'Failed to get profile',
                description: profileResult.error || 'Could not fetch the detailed fish profile.',
            });
        }

        setIsFetchingProfile(false);
    };

    const handleGetExampleImages = async () => {
        if (!result || !result.speciesGuesses || isFetchingExamples || result.speciesGuesses.length === 0) return;
        setIsFetchingExamples(true);
        const activeFish = result.speciesGuesses[result.activeSpeciesIndex];

        const examplesResult = await performGetExampleImages({ speciesName: activeFish.commonName });

        if (examplesResult.success && examplesResult.imageUrls) {
            const updatedResult = { ...result, exampleImages: examplesResult.imageUrls };
            setResult(updatedResult);
            setLatestScan(updatedResult);
            if (isSaved) {
                saveScanToHistory(updatedResult);
            }
        } else {
            toast({
                variant: 'destructive',
                title: 'Failed to get examples',
                description: examplesResult.error || 'Could not fetch example images.',
            });
        }
        setIsFetchingExamples(false);
    }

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
          <CardDescription>We couldn't find any scan or search data. Please scan a fish to see the results.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => router.push('/')}>Back to Home</Button>
        </CardContent>
      </Card>
    );
  }

  const activeFish = result.speciesGuesses[result.activeSpeciesIndex];
  if (!activeFish) return null; // Should not happen

  const suggestions = [
    `Diet for ${activeFish.commonName}?`,
    `Tank size?`,
    `Habitat requirements?`,
    `Tankmates?`,
    
  ];
  
  if (result.diseaseDetected && result.diseaseInfo) {
      suggestions.push(`Treatment for ${result.diseaseInfo.name}?`);
  }

  const canNavigate = history.length > 1 && currentIndex !== -1 && !result.isSearchResult;
  const severityColor = result.diseaseInfo?.severity === 'Mild Concern' ? 'text-amber-600 dark:text-amber-400' : 'text-destructive-foreground';

  return (
    <div className="space-y-6">
       <audio ref={audioRef} className="hidden" />
      <Card className="w-full overflow-hidden shadow-lg animate-in fade-in-50 backdrop-blur-lg">
        <CardHeader className="flex flex-col sm:flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="text-xl sm:text-3xl font-bold">{result.isSearchResult ? 'Search Result' : 'Analysis Results'}</CardTitle>
            <CardDescription className="mt-1 sm:mt-2">{result.isSearchResult ? `Showing results for "${activeFish.commonName}"` : `Scan from ${new Date(result.timestamp).toLocaleString()}`}</CardDescription>
          </div>
          <div className="flex w-full sm:w-auto justify-start sm:justify-end gap-2">
              {canNavigate && (
                  <>
                      <Button variant="outline" size="icon" onClick={() => navigateHistory('prev')} aria-label="Previous Scan">
                          <ArrowLeft className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="icon" onClick={() => navigateHistory('next')} aria-label="Next Scan">
                          <ArrowRight className="h-4 w-4" />
                      </Button>
                  </>
              )}
              <Button onClick={() => router.push('/')} className="flex-1 sm:w-auto">
                  {result.isSearchResult ? <Search className="mr-2 h-4 w-4" /> : <ScanLine className="mr-2 h-4 w-4" />}
                  {result.isSearchResult ? 'New Search' : 'New Scan'}
              </Button>
          </div>
        </CardHeader>
        <CardContent className="grid lg:grid-cols-2 gap-x-6 gap-y-4">
          <div className="lg:col-span-1 space-y-4">
            {!result.isSearchResult && (
              <div className="aspect-video relative w-full rounded-lg overflow-hidden border">
                  <Image src={result.photoDataUri} alt={`Scanned fish: ${activeFish.commonName}`} layout="fill" objectFit="cover" data-ai-hint={'fish underwater'} />
              </div>
            )}

            {result.speciesGuesses.length > 1 && !result.isSearchResult && (
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">
                        Fish {currentSlide + 1} of {result.speciesGuesses.length}
                    </p>
                </div>
            )}
          </div>
          <div className={cn("lg:col-span-1 space-y-4", result.isSearchResult && "lg:col-span-2")}>
           <Carousel setApi={setCarouselApi} className="w-full" opts={{
             align: "start",
             startIndex: result.activeSpeciesIndex || 0,
           }}>
              <CarouselContent>
                  {result.speciesGuesses.map((guess, index) => (
                      <CarouselItem key={index} className="space-y-4">
                        <div className="space-y-1.5">
                           <div className="flex items-start justify-between gap-2">
                             <div>
                               <div className="flex items-center gap-2">
                                    <h2 className="text-2xl font-bold">{guess.commonName}</h2>
                               </div>
                               <p className="text-muted-foreground italic">{guess.scientificName}</p>
                             </div>
                             {!result.isSearchResult && (
                                <Button variant="link" size="sm" className="h-auto p-0 text-xs text-muted-foreground" onClick={() => handleIncorrectIdentification(index)}>
                                    <ShieldX className="mr-1 h-3 w-3"/> Not this fish?
                                </Button>
                             )}
                           </div>
                           {!result.isSearchResult && (
                            <Badge variant={'default'} className="bg-primary/20 text-primary-foreground border border-primary/30 hover:bg-primary/30">
                                Confidence: {`${(guess.confidenceLevel * 100).toFixed(0)}%`}
                            </Badge>
                           )}
                        </div>
                        
                        <div className="border-t border-b py-4 space-y-4">
                          <div id="health-analysis-section" className="space-y-2">
                            <h3 className="font-semibold flex items-center gap-2 text-lg"><Stethoscope className="h-5 w-5" /> Health Status</h3>
                             {result.diseaseDetected === null && (
                                <div className="pt-2 space-y-2">
                                     {result.healthCheckRecommended && !result.isSearchResult && !result.resetDisease && (
                                        <Alert variant="default" className="bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-200">
                                            <ShieldAlert className="h-4 w-4 !text-amber-600 dark:!text-amber-400" />
                                            <AlertTitle className="font-semibold text-amber-800 dark:text-amber-300">Health Check Recommended</AlertTitle>
                                            <AlertDescription>
                                                Our AI noticed potential signs of a health issue.
                                            </AlertDescription>
                                        </Alert>
                                    )}
                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <div className="inline-block">
                                            <Button onClick={handleHealthAnalysis} disabled={isAnalyzingHealth || result.isSearchResult} className={cn(result.healthCheckRecommended && 'bg-amber-600 hover:bg-amber-700')}>
                                                {isAnalyzingHealth ? (
                                                    <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" />Analyzing...</>
                                                ) : (
                                                    <><Stethoscope className="mr-2 h-4 w-4" />Analyze Health for this Fish</>
                                                )}
                                            </Button>
                                          </div>
                                        </TooltipTrigger>
                                        {result.isSearchResult && (
                                          <TooltipContent>
                                            <p>Health analysis requires an image. Please use the scan feature.</p>
                                          </TooltipContent>
                                        )}
                                      </Tooltip>
                                    </TooltipProvider>
                                </div>
                              )}
                              {result.diseaseDetected === true && result.diseaseInfo && (
                                <div>
                                  <div className="flex justify-between items-center mb-2">
                                     <p className="font-bold text-lg">{result.diseaseInfo.name}</p>
                                     <Badge variant={result.diseaseInfo.severity === 'Serious Issue' ? "destructive" : "secondary"} className={cn(result.diseaseInfo.severity === 'Mild Concern' && 'bg-amber-500 hover:bg-amber-600 text-white')}>
                                        {result.diseaseInfo.severity}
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
                                   <Button variant="link" size="sm" className="h-auto p-0 mt-3 text-xs" onClick={handleIncorrectDisease}>
                                        <ShieldX className="mr-1 h-3 w-3"/> Not correct?
                                   </Button>
                                </div>
                              )}
                              {result.diseaseDetected === false && (
                                <div className="flex items-center gap-2 text-green-700 font-medium">
                                  <CheckCircle className="h-5 w-5"/>
                                  <p>No visible diseases or abnormalities detected.</p>
                                </div>
                              )}
                          </div>
                        </div>

                        <div className="space-y-2">
                           {guess.alternativeNames && guess.alternativeNames.length > 0 && (
                                <div className="pt-2">
                                     <h4 className="font-semibold flex items-center gap-1.5 text-sm mb-1"><Tags className="h-4 w-4"/> Also Known As</h4>
                                    <div className="flex flex-wrap gap-1">
                                        {guess.alternativeNames.map(name => (
                                            <Badge key={name} variant="outline" className="text-xs">{name}</Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                          {guess.interestingFacts && guess.interestingFacts.length > 0 && (
                            <div className="pt-2">
                                <h4 className="font-semibold flex items-center gap-2"><Lightbulb className="h-5 w-5"/> Fun Facts</h4>
                                <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground mt-2">
                                    {guess.interestingFacts.map((fact, i) => (
                                        <li key={i}>{fact}</li>
                                    ))}
                                </ul>
                            </div>
                          )}
                        </div>

                      </CarouselItem>
                  ))}
              </CarouselContent>
              {result.speciesGuesses.length > 1 && !result.isSearchResult && (
                  <>
                      <CarouselPrevious className="absolute left-[-20px] top-1/2 -translate-y-1/2" />
                      <CarouselNext className="absolute right-[-20px] top-1/2 -translate-y-1/2" />
                  </>
              )}
           </Carousel>
          </div>
        </CardContent>
         <CardFooter className="flex-col sm:flex-row items-center justify-between gap-4 bg-muted/50 p-4">
             <Link href="/disclaimer" className="text-xs text-muted-foreground hover:text-foreground underline">
                Read Disclaimer
             </Link>
             {!result.isSearchResult && (
                <div className="flex gap-2">
                    <Button onClick={handleSaveToHistory} disabled={isSaved} variant="outline" className="w-full sm:w-auto">
                    <Save className="mr-2 h-4 w-4" />
                    {isSaved ? 'Saved' : 'Save Result'}
                    </Button>
                </div>
            )}
        </CardFooter>
      </Card>
      
      <Card className="w-full overflow-hidden shadow-lg animate-in fade-in-50 delay-100 backdrop-blur-lg">
        <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <Sparkles className="text-primary h-6 w-6"/>
                Ask about the {activeFish.commonName}
            </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="item-1">
                    <AccordionTrigger>
                        <span className='flex items-center gap-2 font-semibold'><BookOpen className="h-5 w-5"/> View {activeFish.commonName} Profile</span>
                    </AccordionTrigger>
                    <AccordionContent>
                        {result.fishProfile ? (
                            <div className="p-2 text-sm space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                                <div className="flex items-start gap-2"><GraduationCap className="h-4 w-4 mt-0.5 text-muted-foreground" /> <div><strong>Care Level:</strong> {result.fishProfile.careLevel}</div></div>
                                <div className="flex items-start gap-2"><FishIconLucide className="h-4 w-4 mt-0.5 text-muted-foreground" /> <div><strong>Temperament:</strong> {result.fishProfile.temperament}</div></div>
                                <div className="flex items-start gap-2"><Ruler className="h-4 w-4 mt-0.5 text-muted-foreground" /> <div><strong>Min. Tank Size:</strong> {result.fishProfile.minTankSize}</div></div>
                                <div className="flex items-start gap-2"><Thermometer className="h-4 w-4 mt-0.5 text-muted-foreground" /> <div><strong>Temperature:</strong> {result.fishProfile.temperatureRange}</div></div>
                                <div className="flex items-start gap-2"><Droplet className="h-4 w-4 mt-0.5 text-muted-foreground" /> <div><strong>pH Range:</strong> {result.fishProfile.phRange}</div></div>
                            </div>
                            <div>
                                <h4 className="font-semibold flex items-center gap-2 mb-1">Diet</h4>
                                <p className="text-muted-foreground">{result.fishProfile.diet}</p>
                            </div>
                            <div>
                                <h4 className="font-semibold flex items-center gap-2 mb-1">Summary</h4>
                                <p className="text-muted-foreground">{result.fishProfile.summary}</p>
                            </div>
                            {result.fishProfile.tankMates && result.fishProfile.tankMates.length > 0 && (
                                <div>
                                    <h4 className="font-semibold flex items-center gap-2 mb-1"><Users className="h-4 w-4" /> Suitable Tank Mates</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {result.fishProfile.tankMates.map((mate, i) => 
                                            <Badge key={i} variant="outline">{mate}</Badge>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                        ) : (
                            <div className="flex items-center justify-center p-4">
                                <Button onClick={handleGetProfile} disabled={isFetchingProfile} variant="outline" className="w-full">
                                    {isFetchingProfile ? (
                                        <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" />Fetching Profile...</>
                                    ) : (
                                        <><BookOpen className="mr-2 h-4 w-4" />Generate Full Profile for the {activeFish.commonName}</>
                                    )}
                                </Button>
                            </div>
                        )}
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
            
            <div ref={chatHistoryRef} className="space-y-4 h-full max-h-96 overflow-y-auto p-4 bg-muted/50 rounded-lg">
                {(result.chatHistory || []).length > 0 ? (
                    result.chatHistory?.map((msg, index) => {
                    const messageId = `${result.id}-chat-${index}`;
                    return (
                    <div key={index} className={cn('flex items-end gap-2', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                        {msg.role === 'assistant' && (
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 flex-shrink-0"
                                onClick={() => handlePlayAudio(msg.content, messageId)}
                                disabled={!msg.content || msg.content.startsWith('Error:')}
                            >
                                {playingAudio === messageId ? <Waves className="h-4 w-4 animate-pulse" /> : <Volume2 className="h-4 w-4" />}
                            </Button>
                        )}
                        <div className={cn('max-w-[85%] p-2.5 rounded-lg prose prose-sm dark:prose-invert', msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-background/80')}>
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                    </div>
                    )})
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-center p-4">
                        <Sparkles className="h-8 w-8 mb-2" />
                        <p className="font-semibold">Chat with an AI Expert</p>
                        <p className="text-sm">Ask a question or try one of the suggestions below!</p>
                    </div>
                )}
            </div>

             <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                    {suggestions.map((q, i) => (
                        <Button
                        key={i}
                        variant="outline"
                        size="sm"
                        onClick={() => handleSuggestionClick(q)}
                        disabled={isChatting}
                        className="text-xs h-auto py-1.5 px-2.5"
                        >
                        {q}
                        </Button>
                    ))}
                </div>
                <form onSubmit={handleChatSubmit} className="flex gap-2">
                {SpeechRecognition && (
                    <Button type="button" variant={isListening ? 'destructive' : 'outline'} size="icon" onClick={toggleListen} disabled={isChatting}>
                        {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                        <span className="sr-only">Toggle voice input</span>
                    </Button>
                )}
                <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={isListening ? "Listening..." : "Ask another question..."}
                    disabled={isChatting || isListening}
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


      {result.isSearchResult && (
        <Card className="w-full shadow-lg animate-in fade-in-50 delay-100 backdrop-blur-lg">
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Search /> Find Out More</CardTitle>
                <CardDescription>Use Google to find detailed care guides, videos, and articles about the {activeFish.commonName}.</CardDescription>
            </CardHeader>
            <CardContent>
                <a 
                  href={`https://www.google.com/search?q=${encodeURIComponent(activeFish.commonName)}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-block w-full"
                >
                    <Button className="w-full" size="lg">
                        <Search className="mr-2 h-4 w-4" />
                        Search for "{activeFish.commonName}" on Google
                        <ExternalLink className="ml-2 h-4 w-4" />
                    </Button>
                </a>
            </CardContent>
        </Card>
      )}

      {!result.isSearchResult && (isFetchingExamples ? (
          <Card className="w-full shadow-lg animate-in fade-in-50 delay-200 backdrop-blur-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Images /> Example Images</CardTitle>
              <CardDescription>AI-generated examples of a healthy {activeFish.commonName}.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Skeleton className="aspect-video w-full rounded-lg" />
              <Skeleton className="aspect-video w-full rounded-lg" />
              <Skeleton className="aspect-video w-full rounded-lg" />
            </CardContent>
          </Card>
      ) : result.exampleImages ? (
          <Card className="w-full shadow-lg animate-in fade-in-50 delay-200 backdrop-blur-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Images /> Example Images</CardTitle>
              <CardDescription>AI-generated examples of a healthy {activeFish.commonName}.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {result.exampleImages.map((imgSrc, i) => (
                <div key={i} className="aspect-video relative w-full rounded-lg overflow-hidden border">
                  <Image src={imgSrc} alt={`Example of ${activeFish.commonName} ${i+1}`} layout="fill" objectFit="cover" />
                </div>
              ))}
            </CardContent>
          </Card>
      ) : (
        <Card className="w-full shadow-lg animate-in fade-in-50 delay-200 backdrop-blur-lg">
          <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
             <div>
                <h3 className="font-semibold">Want to see more photos?</h3>
                <p className="text-sm text-muted-foreground">Generate AI images of a healthy {activeFish.commonName} for reference.</p>
             </div>
             <Button onClick={handleGetExampleImages} disabled={isFetchingExamples} variant="outline">
                {isFetchingExamples ? (
                    <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" />Generating...</>
                ) : (
                    <><Images className="mr-2 h-4 w-4" />See More Examples</>
                )}
             </Button>
          </CardContent>
        </Card>
      ))}

    </div>
  );
}
