
'use client';

import * as React from 'react';
import { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { getLatestScan, saveScanToHistory, getHistory, setLatestScan } from '@/lib/history';
import type { ScanResult, ChatMessage, SpeciesGuess, FishProfile } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Thermometer, Bug, CheckCircle, HelpCircle, Save, Info, Send, LoaderCircle, Sparkles, ArrowLeft, ArrowRight, ShieldAlert, ListChecks, TestTube, Lightbulb, UserCheck, ScanLine, Stethoscope, Check, Edit, Mic, MicOff, Volume2, Waves, SaveIcon, ChevronLeft, ChevronRight, Tags, BookOpen, GraduationCap, Droplet, Ruler, Fish as FishIconLucide, Users, X, Image as ImageIcon, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from './ui/input';
import { performChat, performHealthAnalysis, performTextToSpeech, performGetFishProfile, performGenerateFishImage } from '@/app/scan/actions';
import { cn } from '@/lib/utils';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "@/components/ui/carousel"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose, DialogDescription } from '@/components/ui/dialog';

// Speech Recognition setup
const SpeechRecognition =
  (typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;

function FishProfileCard({ profile }: { profile: FishProfile; }) {
    if (!profile) return null;
    return (
        <div className="space-y-4 pt-2">
            <div className="p-1 text-sm space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                    <div className="flex items-start gap-2"><GraduationCap className="h-4 w-4 mt-0.5 text-muted-foreground" /> <div><strong>Care Level:</strong> {profile.careLevel}</div></div>
                    <div className="flex items-start gap-2"><FishIconLucide className="h-4 w-4 mt-0.5 text-muted-foreground" /> <div><strong>Temperament:</strong> {profile.temperament}</div></div>
                    <div className="flex items-start gap-2"><Ruler className="h-4 w-4 mt-0.5 text-muted-foreground" /> <div><strong>Min. Tank Size:</strong> {profile.minTankSize}</div></div>
                    <div className="flex items-start gap-2"><Thermometer className="h-4 w-4 mt-0.5 text-muted-foreground" /> <div><strong>Temperature:</strong> {profile.temperatureRange}</div></div>
                    <div className="flex items-start gap-2"><Droplet className="h-4 w-4 mt-0.5 text-muted-foreground" /> <div><strong>pH Range:</strong> {profile.phRange}</div></div>
                </div>
                <div>
                    <h4 className="font-semibold flex items-center gap-2 mb-1">Diet</h4>
                    <p className="text-muted-foreground">{profile.diet}</p>
                </div>
                <div>
                    <h4 className="font-semibold flex items-center gap-2 mb-1">Summary</h4>
                    <p className="text-muted-foreground">{profile.summary}</p>
                </div>
                {profile.tankMates && profile.tankMates.length > 0 && (
                    <div>
                        <h4 className="font-semibold flex items-center gap-2 mb-1"><Users className="h-4 w-4" /> Tank Mates</h4>
                        <ul className="list-disc list-inside pl-2 text-muted-foreground">
                            {profile.tankMates.map((mate, i) => <li key={i}>{mate}</li>)}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
}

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
  const [isEditingSpecies, setIsEditingSpecies] = useState(false);
  const [editedCommonName, setEditedCommonName] = useState('');
  const [editedScientificName, setEditedScientificName] = useState('');
  const [isFetchingProfile, setIsFetchingProfile] = useState(false);
  const [isGeneratingAvatar, setIsGeneratingAvatar] = useState(false);
  
  const [modalFishProfile, setModalFishProfile] = useState<FishProfile | null>(null);
  const [isModalProfileLoading, setIsModalProfileLoading] = useState(false);
  const [selectedTankMate, setSelectedTankMate] = useState<string | null>(null);


  const [carouselApi, setCarouselApi] = React.useState<CarouselApi>()
  const [currentSlide, setCurrentSlide] = React.useState(0)

  const router = useRouter();
  const { toast } = useToast();
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
      if (data.speciesGuesses && data.speciesGuesses.length > 0) {
        const activeFish = data.speciesGuesses[data.activeSpeciesIndex || 0];
        setEditedCommonName(activeFish?.commonName || '');
        setEditedScientificName(activeFish?.scientificName || '');
      }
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
      const updatedResult = { ...result, activeSpeciesIndex: index };
      setResult(updatedResult);
      setLatestScan(updatedResult);
      const activeFish = updatedResult.speciesGuesses[index];
      setEditedCommonName(activeFish.commonName);
      setEditedScientificName(activeFish.scientificName);
  }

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
    if (!result || !result.speciesGuesses || isAnalyzingHealth) return;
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
    if (!question.trim() || !result || !result.speciesGuesses) return;
  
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

  const handleSaveSpecies = () => {
    if (!result) return;

    const newSpeciesGuesses = [...result.speciesGuesses];
    newSpeciesGuesses[result.activeSpeciesIndex] = {
        ...newSpeciesGuesses[result.activeSpeciesIndex],
        commonName: editedCommonName,
        scientificName: editedScientificName,
        confidenceLevel: 1.0, // User confirmed
    };

    const updatedResult: ScanResult = {
        ...result,
        speciesGuesses: newSpeciesGuesses,
        // Reset health analysis as the species has changed
        diseaseDetected: null, 
        diseaseInfo: null,
        fishProfile: null,
    };
    setResult(updatedResult);
    setLatestScan(updatedResult);
    if(isSaved) {
        saveScanToHistory(updatedResult);
    }
    setIsEditingSpecies(false);
    toast({
        title: "Species Updated",
        description: `Now analyzing based on ${editedCommonName}.`,
    });
  };

    const handleGetProfile = async () => {
        if (!result || !result.speciesGuesses || isFetchingProfile) return;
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

    const handleTankMateClick = async (speciesName: string) => {
        setSelectedTankMate(speciesName);
        setIsModalProfileLoading(true);
        setModalFishProfile(null);
       
        const profileResult = await performGetFishProfile({ speciesName });
        
        if (profileResult.success && profileResult.profile) {
            setModalFishProfile(profileResult.profile);
        } else {
            toast({
                variant: 'destructive',
                title: `Failed to get profile for ${speciesName}`,
                description: profileResult.error || 'Could not fetch the detailed fish profile.',
            });
             setSelectedTankMate(null); // Close modal on critical error
        }
        setIsModalProfileLoading(false);
    }
    
    const handleGenerateAvatar = async () => {
        if (!result || !result.speciesGuesses[result.activeSpeciesIndex]) return;
        setIsGeneratingAvatar(true);
        const activeFish = result.speciesGuesses[result.activeSpeciesIndex];

        const imageResult = await performGenerateFishImage({ speciesName: activeFish.commonName });

        if (imageResult.success && imageResult.imageUrl) {
            const updatedResult = { ...result, generatedAvatarUrl: imageResult.imageUrl };
            setResult(updatedResult);
            setLatestScan(updatedResult);
            if (isSaved) {
                saveScanToHistory(updatedResult);
            }
             toast({
                title: "Avatar Generated!",
                description: "Your unique fish avatar is ready.",
            });
        } else {
            toast({
                variant: 'destructive',
                title: 'Avatar Generation Failed',
                description: imageResult.error || 'Could not create the avatar. Please try again.',
            });
        }
        setIsGeneratingAvatar(false);
    };

     const handleDownloadAvatar = () => {
        if (result?.generatedAvatarUrl) {
            const link = document.createElement('a');
            link.href = result.generatedAvatarUrl;
            link.download = `${result.speciesGuesses[result.activeSpeciesIndex].commonName}-avatar.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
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

  const activeFish = result.speciesGuesses[result.activeSpeciesIndex];
  if (!activeFish) return null; // Should not happen

  const suggestions = [
    `Diet for ${activeFish.commonName}?`,
    `Tank size?`,
    `Habitat requirements?`,
  ];
  
  if (result.diseaseDetected && result.diseaseInfo) {
      suggestions.push(`Treatment for ${result.diseaseInfo.name}?`);
  }

  const canNavigate = history.length > 1 && currentIndex !== -1;
  const severityColor = result.diseaseInfo?.severity === 'Serious Issue' ? 'text-destructive' : result.diseaseInfo?.severity === 'Mild Concern' ? 'text-amber-600' : 'text-muted-foreground';

  return (
    <div className="space-y-8">
       <audio ref={audioRef} className="hidden" />
      <Card className="w-full overflow-hidden shadow-lg animate-in fade-in-50 backdrop-blur-lg">
        <CardHeader className="flex flex-col sm:flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="text-3xl font-bold">Analysis Results</CardTitle>
            <CardDescription className="mt-2">Scan from {new Date(result.timestamp).toLocaleString()}</CardDescription>
          </div>
          <div className="flex w-full sm:w-auto justify-end gap-2">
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
              <Button onClick={() => router.push('/scan')} className="w-full sm:w-auto">
                  <ScanLine className="mr-2 h-4 w-4" />
                  Scan New
              </Button>
          </div>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-6">
          <div className="md:col-span-1 space-y-4">
             <div className="aspect-video relative w-full rounded-lg overflow-hidden border">
                {isGeneratingAvatar && (
                    <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center z-10">
                        <LoaderCircle className="h-10 w-10 text-white animate-spin" />
                        <p className="text-white mt-2">Generating your avatar...</p>
                    </div>
                )}
                {result.generatedAvatarUrl && !isGeneratingAvatar ? (
                    <Image src={result.generatedAvatarUrl} alt={`AI generated avatar of ${activeFish.commonName}`} layout="fill" objectFit="cover" data-ai-hint="fish avatar" />
                ) : (
                    <Image src={result.photoDataUri} alt={`Scanned fish: ${activeFish.commonName}`} layout="fill" objectFit="cover" data-ai-hint="fish underwater" />
                )}
            </div>

            <div className="flex gap-2">
                <Button onClick={handleGenerateAvatar} disabled={isGeneratingAvatar} className="w-full">
                    {isGeneratingAvatar ? (
                        <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <ImageIcon className="mr-2 h-4 w-4" />
                    )}
                    {result.generatedAvatarUrl ? 'Regenerate Avatar' : 'Generate Avatar'}
                </Button>
                {result.generatedAvatarUrl && (
                    <Button onClick={handleDownloadAvatar} variant="outline">
                        <Download className="mr-2 h-4 w-4" />
                        Save
                    </Button>
                )}
            </div>

            {result.speciesGuesses.length > 1 && (
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">
                        Fish {currentSlide + 1} of {result.speciesGuesses.length}
                    </p>
                </div>
            )}
          </div>
          <div className="md:col-span-1">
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
                                {!isEditingSpecies || result.activeSpeciesIndex !== index ? (
                                    <h2 className="text-2xl font-bold">{guess.commonName}</h2>
                                ) : (
                                    <Input 
                                        value={editedCommonName}
                                        onChange={(e) => setEditedCommonName(e.target.value)}
                                        className="text-2xl font-bold h-auto p-0 border-0 shadow-none focus-visible:ring-0"
                                        placeholder="Common Name"
                                    />
                                )}
                               </div>
                               {!isEditingSpecies || result.activeSpeciesIndex !== index ? (
                                   <p className="text-muted-foreground italic">{guess.scientificName}</p>
                               ) : (
                                   <Input 
                                       value={editedScientificName}
                                       onChange={(e) => setEditedScientificName(e.target.value)}
                                       className="text-sm h-auto p-0 border-0 shadow-none focus-visible:ring-0 italic"
                                       placeholder="Scientific Name"
                                   />
                               )}
                             </div>
                              <div>
                                {!isEditingSpecies || result.activeSpeciesIndex !== index ? (
                                    <Button variant="outline" size="sm" onClick={() => setIsEditingSpecies(true)}>
                                        <Edit className="mr-2 h-4 w-4" /> Edit
                                    </Button>
                                ) : (
                                    <Button size="sm" onClick={handleSaveSpecies}>
                                        <SaveIcon className="mr-2 h-4 w-4" /> Save
                                    </Button>
                                )}
                              </div>
                           </div>
                           
                           <Badge variant={'default'} className="bg-primary/20 text-primary-foreground border border-primary/30 hover:bg-primary/30">
                              Confidence: {`${(guess.confidenceLevel * 100).toFixed(0)}%`}
                          </Badge>
                        </div>
                        
                        <div className="border-t border-b py-4 space-y-4">
                          <div id="health-analysis-section" className="space-y-2">
                            <h3 className="font-semibold flex items-center gap-2 text-lg"><Stethoscope className="h-5 w-5" /> Health Status</h3>
                             {result.diseaseDetected === null && (
                                <div className="pt-2 space-y-2">
                                     {result.healthCheckRecommended && (
                                        <Alert variant="default" className="bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-200">
                                            <ShieldAlert className="h-4 w-4 !text-amber-600 dark:!text-amber-400" />
                                            <AlertTitle className="font-semibold text-amber-800 dark:text-amber-300">Health Check Recommended</AlertTitle>
                                            <AlertDescription>
                                                Our AI noticed potential signs of a health issue.
                                            </AlertDescription>
                                        </Alert>
                                    )}
                                    <Button onClick={handleHealthAnalysis} disabled={isAnalyzingHealth} className={cn(result.healthCheckRecommended && 'bg-amber-600 hover:bg-amber-700')}>
                                        {isAnalyzingHealth ? (
                                            <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" />Analyzing...</>
                                        ) : (
                                            <><Stethoscope className="mr-2 h-4 w-4" />Analyze Health for this Fish</>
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
              {result.speciesGuesses.length > 1 && (
                  <>
                      <CarouselPrevious className="absolute left-[-20px] top-1/2 -translate-y-1/2" />
                      <CarouselNext className="absolute right-[-20px] top-1/2 -translate-y-1/2" />
                  </>
              )}
           </Carousel>
          </div>
        </CardContent>
         <CardFooter className="flex-col items-start gap-4 bg-muted/50 p-4">
             <Alert variant="default" className="bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-200">
                <ShieldAlert className="h-4 w-4 !text-amber-600 dark:!text-amber-400" />
                <AlertTitle className="font-semibold text-amber-800 dark:text-amber-300">Disclaimer</AlertTitle>
                <AlertDescription>
                    This AI analysis is for informational purposes only. Always consult a qualified aquatics expert or veterinarian for a definitive diagnosis and before starting any treatment.
                </AlertDescription>
            </Alert>
            <div className="flex flex-col sm:flex-row gap-2 w-full">
                <Button onClick={handleSaveToHistory} disabled={isSaved} variant="outline" className="w-full sm:w-auto">
                  <Save className="mr-2 h-4 w-4" />
                  {isSaved ? 'Saved' : 'Save Result'}
                </Button>
            </div>
        </CardFooter>
      </Card>
      
      <Card className="w-full shadow-lg animate-in fade-in-50 delay-200 backdrop-blur-lg">
        <CardHeader>
            <div>
                <CardTitle className="flex items-center gap-2"><Sparkles /> Ask More Questions</CardTitle>
                <CardDescription>Have more questions about the {activeFish.commonName || 'fish'}? Ask away!</CardDescription>
            </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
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
                                        <Button key={i} size="sm" variant="outline" onClick={() => handleTankMateClick(mate)} className="text-xs h-auto py-1 px-2">
                                            {mate}
                                        </Button>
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

            <div className="space-y-2 h-64 overflow-y-auto p-4 border rounded-md bg-muted/20">
              {(result.chatHistory || []).length > 0 ? (
                result.chatHistory?.map((msg, index) => {
                  const messageId = `${result.id}-chat-${index}`;
                  return (
                  <div key={index} className={cn('flex items-end gap-2', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                     {msg.role === 'assistant' && (
                        <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => handlePlayAudio(msg.content, messageId)}
                            disabled={!msg.content || msg.content.startsWith('Error:')}
                        >
                            {playingAudio === messageId ? <Waves className="h-4 w-4 animate-pulse" /> : <Volume2 className="h-4 w-4" />}
                        </Button>
                     )}
                    <div className={cn('max-w-[80%] p-3 rounded-lg', msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                )})
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <Sparkles className="h-8 w-8 mb-2" />
                  <p>Ask a question, try a suggestion, or generate a profile!</p>
                </div>
              )}
            </div>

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
      <Dialog open={!!selectedTankMate} onOpenChange={(isOpen) => !isOpen && setSelectedTankMate(null)}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{selectedTankMate}</DialogTitle>
                    <DialogDescription>
                        AI-generated profile for this species.
                    </DialogDescription>
                </DialogHeader>
                {(isModalProfileLoading || !modalFishProfile) ? (
                    <div className="space-y-4 py-4">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-2/3" />
                    </div>
                ) : modalFishProfile ? (
                    <FishProfileCard 
                        profile={modalFishProfile} 
                    />
                ) : (
                   <p className="text-muted-foreground py-4">Could not load profile. Please try again.</p>
                )}
            </DialogContent>
      </Dialog>
    </div>
  );
}
