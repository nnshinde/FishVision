
'use client';

import * as React from 'react';
import { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { getLatestScan, saveScanToHistory, setLatestScan, deleteScanFromHistory, useHistory } from '@/lib/history';
import type { ScanResult, ChatMessage } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Thermometer, Bug, CheckCircle, HelpCircle, Save, Info, Send, LoaderCircle, Sparkles, ShieldAlert, BookOpen, Stethoscope, Mic, MicOff, Volume2, Waves, SaveIcon, ChevronLeft, ChevronRight, Tags, GraduationCap, Droplet, Ruler, Fish as FishIconLucide, Users, X, Images, ExternalLink, Search, ShieldX, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from './ui/input';
import { performChat, performTextToSpeech, performGetFishProfile, performHealthAnalysis } from '@/app/scan/actions';
import { cn } from '@/lib/utils';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import Link from 'next/link';
import { Separator } from './ui/separator';
import { useUser, useFirestore } from '@/firebase';
import type { AnalyzeFishHealthOutput } from '@/ai/flows/analyze-fish-health';

// Speech Recognition setup
const SpeechRecognition =
  (typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;

export function ResultsDisplay() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  
  const { user } = useUser();
  const firestore = useFirestore();
  const { data: history, isLoading: isHistoryLoading } = useHistory();
  const [isDeleting, setIsDeleting] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const [audioCache, setAudioCache] = useState<Record<string, string>>({});
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [isFetchingProfile, setIsFetchingProfile] = useState(false);
  const [isAnalyzingHealth, setIsAnalyzingHealth] = useState(false);
  
  const router = useRouter();
  const { toast } = useToast();
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chatHistoryRef = useRef<HTMLDivElement>(null);


   useEffect(() => {
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [result?.chatHistory, isChatting]);

  useEffect(() => {
    const data = getLatestScan();

    if (data) {
      setResult(data);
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
      if (result && history) {
          const saved = history.some(item => item.id === result.id);
          setIsSaved(saved);
      }
  }, [result, history]);

  const handleSaveToHistory = async () => {
    if (!user || !firestore) {
        toast({
            variant: 'destructive',
            title: "Sign In Required",
            description: "You must be signed in to save your history.",
        });
        return;
    }
    if (result) {
      await saveScanToHistory(user.uid, firestore, result);
      setIsSaved(true);
      toast({
        title: "Result Saved",
        description: "The result has been added to your history.",
      });
    }
  };

  const handleDeleteFromHistory = async () => {
      if (!user || !firestore || !result) return;
      setIsDeleting(true);
      await deleteScanFromHistory(user.uid, firestore, result.id);
      setIsDeleting(false);
      setIsSaved(false);
      toast({
        title: "Result Deleted",
        description: "The result has been removed from your history.",
      });
  }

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
      species: {
        commonName: activeFish.commonName,
        scientificName: activeFish.scientificName,
      },
      healthAnalysisJson: result.healthAnalysis ? JSON.stringify(result.healthAnalysis) : undefined,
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
  
    setIsChatting(false);
    setResult(finalResult);
    setLatestScan(finalResult);
    if (isSaved && user && firestore) {
      await saveScanToHistory(user.uid, firestore, finalResult);
    }
  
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
        if (!result || !result.speciesGuesses || isFetchingProfile || result.speciesGuesses.length === 0 || !user || !firestore) return;
        setIsFetchingProfile(true);
        const activeFish = result.speciesGuesses[result.activeSpeciesIndex];

        const profileResult = await performGetFishProfile({ speciesName: activeFish.commonName });
        
        if (profileResult.success && profileResult.profile) {
            const updatedResult = { ...result, fishProfile: profileResult.profile };
            setResult(updatedResult);
            setLatestScan(updatedResult);
            if (isSaved) {
                await saveScanToHistory(user.uid, firestore, updatedResult);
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

    const handleHealthAnalysis = async () => {
        if (!result || !result.photoDataUri || !activeFish || isAnalyzingHealth) return;
        
        setIsAnalyzingHealth(true);
        
        const analysisResult = await performHealthAnalysis({
            photoDataUri: result.photoDataUri,
            species: {
                common_name: activeFish.commonName,
                scientific_name: activeFish.scientificName,
            }
        });

        if (analysisResult.success && analysisResult.data) {
            const updatedResult = { ...result, healthAnalysis: analysisResult.data };
            setResult(updatedResult);
            setLatestScan(updatedResult);
            if (isSaved && user && firestore) {
                await saveScanToHistory(user.uid, firestore, updatedResult);
            }
            toast({ title: "Health analysis complete." });
        } else {
            toast({ variant: 'destructive', title: 'Health analysis failed', description: analysisResult.error });
        }
        setIsAnalyzingHealth(false);
    };
    
    const getHealthStatusVariant = (status: AnalyzeFishHealthOutput['overall_health']['status']) => {
        switch (status) {
            case "Healthy": return 'default';
            case "Mild concern": return 'default';
            case "Moderate concern": return 'destructive';
            case "Serious concern": return 'destructive';
            default: return 'default';
        }
    }

  if (loading || isHistoryLoading) {
    return (
       <Card className="w-full overflow-hidden shadow-lg">
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-4">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-5/6" />
              <Skeleton className="h-10 w-full" />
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
          <CardDescription>We couldn't find any search data. Please perform a search to see results.</CardDescription>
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
  
  return (
    <div className="space-y-6">
       <audio ref={audioRef} className="hidden" />
      <div className="w-full animate-in fade-in-50">
        
        {result.photoDataUri && (
          <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden shadow-lg border bg-muted mb-6">
            <Image src={result.photoDataUri} alt="Scanned fish" fill style={{ objectFit: 'cover' }} />
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-start justify-between gap-4 mb-4">
          <div>
            <CardTitle className="text-xl sm:text-3xl font-bold">{result.isSearchResult ? 'Search Result' : 'Scan Result'}</CardTitle>
            <CardDescription className="mt-1 sm:mt-2">{`Showing results for "${activeFish.commonName}"`}</CardDescription>
          </div>
          <div className="flex w-full sm:w-auto justify-start sm:justify-end gap-2">
              <Button onClick={() => router.push('/')} variant="outline" className="flex-1 sm:w-auto">
                  <Search className="mr-2 h-4 w-4" />
                  New Search
              </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-5 space-y-4">
             {user && (
                 isSaved ? (
                     <Button onClick={handleDeleteFromHistory} disabled={isDeleting} variant="destructive" className="w-full">
                         {isDeleting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                         Delete from History
                     </Button>
                 ) : (
                    <Button onClick={handleSaveToHistory} variant="outline" className="w-full">
                        <Save className="mr-2 h-4 w-4" />
                        Save to History
                    </Button>
                 )
            )}
             <a
              href={`https://www.google.com/search?q=${encodeURIComponent(activeFish.commonName)}&tbm=isch`}
              target="_blank"
              rel="noopener noreferrer"
              className='w-full'
            >
                <Button variant="outline" className='w-full'>
                    <Images className="mr-2 h-4 w-4" />
                    Search Google Images
                    <ExternalLink className="ml-auto h-4 w-4" />
                </Button>
            </a>

            <Accordion type="single" collapsible defaultValue="item-1" className="w-full">
              <AccordionItem value="item-1">
                <AccordionTrigger className='text-lg font-semibold'>
                  <span className='flex items-center gap-2'><FishIconLucide className="h-5 w-5" /> Identification</span>
                </AccordionTrigger>
                <AccordionContent>
                  <Card className="bg-transparent border-0 shadow-none -mt-4">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-2xl">{activeFish.commonName}</CardTitle>
                          <CardDescription className="italic">{activeFish.scientificName}</CardDescription>
                        </div>
                      </div>
                       <Badge variant={'default'} className="bg-primary/20 text-primary-foreground border border-primary/30 hover:bg-primary/30 w-fit">
                          Confidence: {`${(activeFish.confidenceLevel * 100).toFixed(0)}%`}
                       </Badge>
                    </CardHeader>
                    <CardContent className="space-y-4">
                       {activeFish.alternativeNames && activeFish.alternativeNames.length > 0 && (
                          <div>
                              <h4 className="font-semibold flex items-center gap-1.5 text-sm mb-1"><Tags className="h-4 w-4"/> Also Known As</h4>
                              <div className="flex flex-wrap gap-1">
                                  {activeFish.alternativeNames.map(name => (
                                      <Badge key={name} variant="outline" className="text-xs">{name}</Badge>
                                  ))}
                              </div>
                          </div>
                      )}

                      {activeFish.interestingFacts && activeFish.interestingFacts.length > 0 && (
                        <div>
                            <h4 className="font-semibold flex items-center gap-2"><Info className="h-4 w-4"/> Fun Facts</h4>
                            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground mt-2">
                                {activeFish.interestingFacts.map((fact, i) => (
                                    <li key={i}>{fact}</li>
                                ))}
                            </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="item-2">
                <AccordionTrigger className='text-lg font-semibold'>
                  <span className='flex items-center gap-2'><Stethoscope className="h-5 w-5" /> Health Analysis</span>
                </AccordionTrigger>
                <AccordionContent className="p-4 space-y-4">
                  {result.healthAnalysis ? (
                      <div className="space-y-4">
                          <Alert variant={getHealthStatusVariant(result.healthAnalysis.overall_health.status)}>
                            <ShieldAlert className="h-4 w-4" />
                            <AlertTitle>{result.healthAnalysis.overall_health.status}</AlertTitle>
                            <AlertDescription>{result.healthAnalysis.overall_health.reason_summary}</AlertDescription>
                          </Alert>

                          {result.healthAnalysis.suspected_conditions.length > 0 && (
                            <div>
                                <h4 className="font-semibold mb-2">Suspected Conditions</h4>
                                <div className="space-y-3">
                                    {result.healthAnalysis.suspected_conditions.map((condition, i) => (
                                        <Card key={i}>
                                            <CardHeader>
                                                <CardTitle className="text-base">{condition.name}</CardTitle>
                                                <CardDescription>Confidence: {condition.confidence}%</CardDescription>
                                            </CardHeader>
                                            <CardContent className="text-sm space-y-3">
                                                <div>
                                                    <h5 className="font-medium">Visible Signs</h5>
                                                    <ul className="list-disc list-inside text-muted-foreground">
                                                        {condition.visible_signs.map((sign, j) => <li key={j}>{sign}</li>)}
                                                    </ul>
                                                </div>
                                                <div>
                                                    <h5 className="font-medium">Recommended Actions</h5>
                                                     <ul className="list-disc list-inside text-muted-foreground">
                                                        {condition.recommended_actions.map((action, j) => <li key={j}>{action}</li>)}
                                                    </ul>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                          )}
                          
                           {result.healthAnalysis.preventive_tips.length > 0 && (
                               <div>
                                    <h4 className="font-semibold mb-2">Preventive Tips</h4>
                                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                                        {result.healthAnalysis.preventive_tips.map((tip, i) => <li key={i}>{tip}</li>)}
                                    </ul>
                                </div>
                            )}

                          <p className="text-xs text-muted-foreground italic">{result.healthAnalysis.disclaimer}</p>
                      </div>
                  ) : (
                      <div className="flex flex-col items-center justify-center text-center gap-2 p-4">
                          <Button onClick={handleHealthAnalysis} disabled={isAnalyzingHealth || !!result.isSearchResult} size="lg">
                              {isAnalyzingHealth ? (
                                  <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" />Analyzing...</>
                              ) : (
                                  <><Stethoscope className="mr-2 h-4 w-4" />Analyze Fish Health</>
                              )}
                          </Button>
                          {result.isSearchResult && <p className="text-xs text-muted-foreground mt-2">Health analysis requires an image from a scan, not a manual search.</p>}
                      </div>
                  )}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-3">
                <AccordionTrigger className='text-lg font-semibold'>
                  <span className='flex items-center gap-2'><BookOpen className="h-5 w-5" /> Care Profile</span>
                </AccordionTrigger>
                <AccordionContent className="p-4 space-y-4">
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
                          <Button onClick={handleGetProfile} disabled={isFetchingProfile} variant="default" size="lg" className="w-full">
                              {isFetchingProfile ? (
                                  <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" />Fetching Profile...</>
                              ) : (
                                  <><BookOpen className="mr-2 h-4 w-4" />Generate Full Profile for {activeFish.commonName}</>
                              )}
                          </Button>
                      </div>
                  )}
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="item-4">
                <AccordionTrigger className='text-lg font-semibold'>
                  <span className='flex items-center gap-2'><Sparkles className="h-5 w-5" /> AI Chat</span>
                </AccordionTrigger>
                <AccordionContent className="p-4 space-y-4">
                  <div ref={chatHistoryRef} className="space-y-4 h-full max-h-96 overflow-y-auto p-4 bg-muted/50 rounded-lg">
                      {(result.chatHistory || []).length > 0 && (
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
                      )}
                      {isChatting && (
                          <div className={cn('flex items-end gap-2', 'justify-start')}>
                              <div className={cn('max-w-[85%] p-2.5 rounded-lg flex items-center gap-2', 'bg-background/80')}>
                                  <LoaderCircle className="h-4 w-4 animate-spin" />
                                  <p className="text-sm text-muted-foreground italic">Thinking...</p>
                              </div>
                          </div>
                      )}
                      {!isChatting && (result.chatHistory || []).length === 0 && (
                          <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-center p-4">
                              <Sparkles className="h-8 w-8 mb-2" />
                              <p className="font-semibold">Ask about the {activeFish.commonName}</p>
                              <p className="text-sm">Try one of the suggestions below!</p>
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
                </AccordionContent>
              </AccordionItem>
            </Accordion>
             <CardFooter className="flex-col sm:flex-row items-center justify-center gap-4 p-0 pt-4">
                 <Link href="/disclaimer" className="text-xs text-muted-foreground hover:text-foreground underline">
                    Read Disclaimer
                 </Link>
            </CardFooter>
          </div>
        </div>
      </div>
    </div>
  );
}
