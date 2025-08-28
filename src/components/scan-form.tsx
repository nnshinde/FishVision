
'use client';

import { useState, useRef, ChangeEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { getPrivacySettings, setLatestScan } from '@/lib/history';
import { performSpeciesIdentification, performIdentifyByDescription } from '@/app/scan/actions';
import { useToast } from '@/hooks/use-toast';
import { UploadCloud, LoaderCircle, AlertCircle, Camera, RefreshCcw, XCircle, Fish, Info, Copy, FileText, Sparkles, Mic, MicOff } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from './ui/progress';
import { Textarea } from './ui/textarea';
import type { IdentifiedByDescription } from '@/lib/types';
import { Card, CardContent, CardFooter } from './ui/card';

const MAX_IMAGE_DIMENSION = 1024; // Max width/height for the resized image

const SpeechRecognition =
  (typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;

const funFacts = [
  "A group of fish is called a school or a shoal.",
  "The oldest known fish, the coelacanth, has been around for over 400 million years.",
  "Fish can form friendships and recognize other individual fish.",
  "Some fish, like the clownfish, can change their sex.",
  "The pufferfish can inflate into a ball several times its normal size to protect itself from predators.",
  "An electric eel can produce a shock of up to 600 volts.",
  "Goldfish have a memory span of at least five months.",
  "The Greenland Shark can live for over 500 years, making it the longest-living vertebrate.",
  "Flying fish can glide for over 150 feet through the air."
];


export function ScanForm() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'upload' | 'camera' | 'describe'>('upload');
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [currentFact, setCurrentFact] = useState(funFacts[Math.floor(Math.random() * funFacts.length)]);
  const [progress, setProgress] = useState(0);
  const [description, setDescription] = useState('');
  const [descriptionResults, setDescriptionResults] = useState<IdentifiedByDescription[] | null>(null);
  const [isListening, setIsListening] = useState(false);
  
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recognitionRef = useRef<any>(null);


  useEffect(() => {
    if (mode === 'camera' && hasCameraPermission === null) {
      const getCameraPermission = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          setHasCameraPermission(true);
        } catch (error) {
          console.error('Error accessing environment camera:', error);
          // Fallback to any camera if environment fails
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoRef.current) {
              videoRef.current.srcObject = stream;
            }
            setHasCameraPermission(true);
          } catch (fallbackError) {
             console.error('Error accessing any camera:', fallbackError);
             setHasCameraPermission(false);
             setError("Could not access camera. Please ensure permissions are enabled in your browser settings.");
          }
        }
      };
      getCameraPermission();
    } else if (mode !== 'camera' && videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  }, [mode, hasCameraPermission]);

  useEffect(() => {
    let factInterval: NodeJS.Timeout;
    let progressInterval: NodeJS.Timeout;

    if (isLoading) {
      setProgress(0);
      
      progressInterval = setInterval(() => {
        setProgress(prev => {
            if (prev >= 95) {
                clearInterval(progressInterval);
                return 95;
            }
            return prev + 5;
        });
      }, 500);

      factInterval = setInterval(() => {
        setCurrentFact(prevFact => {
            let nextFact;
            do {
                nextFact = funFacts[Math.floor(Math.random() * funFacts.length)];
            } while (nextFact === prevFact);
            return nextFact;
        });
      }, 3000);
    }
    return () => {
        clearInterval(factInterval);
        clearInterval(progressInterval);
    }
  }, [isLoading]);

    const handlePaste = (event: ClipboardEvent) => {
        if (mode !== 'upload') return;

        const items = event.clipboardData?.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const blob = items[i].getAsFile();
                if (blob) {
                    // To use the file input, we need a File object
                    const imageFile = new File([blob], "pasted-image.png", { type: blob.type });
                    setFile(imageFile);
                    setPreview(URL.createObjectURL(imageFile));
                    setError(null);
                    setMode('upload'); // Switch to upload tab to show the preview
                    toast({ title: "Image Pasted", description: "Image from clipboard is ready to be analyzed."});
                }
                break; 
            }
        }
    };

  useEffect(() => {
    window.addEventListener('paste', handlePaste);

    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-IN'; // Can be adjusted for other languages

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[event.results.length - 1][0].transcript.trim();
        setDescription(transcript);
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

    return () => {
        window.removeEventListener('paste', handlePaste);
    };
  }, [toast]);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch(e) {
        console.error("Could not start recognition:", e);
        toast({ variant: 'destructive', title: 'Voice Error', description: 'Could not start voice recognition.' });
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

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setError(null);
    }
  };

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;
  
    // The video element has been scaled to 'cover' its container.
    // We need to find the scaled dimensions and position to capture
    // the same frame the user sees.
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    const containerWidth = video.clientWidth;
    const containerHeight = video.clientHeight;
  
    const videoAspectRatio = videoWidth / videoHeight;
    const containerAspectRatio = containerWidth / containerHeight;
  
    let sx, sy, sWidth, sHeight;
  
    if (videoAspectRatio > containerAspectRatio) {
      // Video is wider than the container, so it's cropped vertically
      sHeight = videoHeight;
      sWidth = videoHeight * containerAspectRatio;
      sx = (videoWidth - sWidth) / 2;
      sy = 0;
    } else {
      // Video is taller than the container, so it's cropped horizontally
      sWidth = videoWidth;
      sHeight = videoWidth / containerAspectRatio;
      sx = 0;
      sy = (videoHeight - sHeight) / 2;
    }
  
    // Set canvas to the desired output resolution, not the full video resolution
    canvas.width = containerWidth;
    canvas.height = containerHeight;
  
    // Draw the cropped/scaled image from the video onto the canvas
    context.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, containerWidth, containerHeight);
  
    const dataUri = canvas.toDataURL('image/jpeg');
    setPreview(dataUri);
  };
  
  const resetSelection = () => {
      setPreview(null);
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setDescriptionResults(null);
      setDescription('');
  }

  const resizeImage = (file: File | Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = document.createElement('img');
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;

          if (width > height) {
            if (width > MAX_IMAGE_DIMENSION) {
              height = Math.round((height * MAX_IMAGE_DIMENSION) / width);
              width = MAX_IMAGE_DIMENSION;
            }
          } else {
            if (height > MAX_IMAGE_DIMENSION) {
              width = Math.round((width * MAX_IMAGE_DIMENSION) / height);
              height = MAX_IMAGE_DIMENSION;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            return reject(new Error('Could not get canvas context'));
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.9)); // Get JPEG with 90% quality
        };
        img.onerror = (error) => reject(error);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const dataURLtoBlob = (dataurl: string): Blob | null => {
      const arr = dataurl.split(',');
      if (arr.length < 2) return null;
      const mimeMatch = arr[0].match(/:(.*?);/);
      if (!mimeMatch) return null;
      const mime = mimeMatch[1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
      }
      return new Blob([u8arr], { type: mime });
  }

  const handleScan = async () => {
    let imageDataSource: File | Blob | null = null;
    
    if (mode === 'describe') {
        handleIdentifyByDescription();
        return;
    }

    if (mode === 'upload') {
      if (!file && !preview) {
        setError('Please select an image first.');
        return;
      }
      imageDataSource = file;
       if (!imageDataSource && preview) {
        imageDataSource = dataURLtoBlob(preview);
      }

    } else { // camera mode
      if (!preview) {
        setError('Please capture a photo first.');
        return;
      }
      imageDataSource = dataURLtoBlob(preview);
      if (!imageDataSource) {
          setError('Could not process captured image.');
          return;
      }
    }
     if (!imageDataSource) {
      setError('Please select or capture an image first.');
      return;
    }

    const privacySettings = getPrivacySettings();
    if (privacySettings.localOnly) {
      setError('Scanning is disabled in "Local-only" mode. Please disable it in Settings to proceed.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setLatestScan(null);

    try {
      const resizedDataUri = await resizeImage(imageDataSource);
      runPhotoAnalysis(resizedDataUri);
    } catch (e) {
      setIsLoading(false);
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during image processing.';
      setError(`Failed to process image: ${errorMessage}`);
      toast({ variant: "destructive", title: "Image Error", description: "Could not process the selected image." });
    }
  };

  const runPhotoAnalysis = async (photoDataUri: string) => {
      const result = await performSpeciesIdentification(photoDataUri);
      
      setProgress(100);

      if (result.success && result.data) {
        setLatestScan(result.data);
        toast({ title: "Identification Complete", description: "View your scan results now." });
        router.push('/results');
      } else {
        setError(result.error || 'An unexpected error occurred.');
        toast({ variant: "destructive", title: "Analysis Failed", description: result.error || 'Please try again.' });
      }
      setIsLoading(false);
  }

  const handleIdentifyByDescription = async () => {
    if (!description.trim()) {
        setError('Please enter a description.');
        return;
    }
    setIsLoading(true);
    setError(null);
    setDescriptionResults(null);

    const result = await performIdentifyByDescription({ description });

    if (result.success && result.data) {
        setDescriptionResults(result.data);
        toast({ title: "Identification Complete", description: "Here are the fish that match your description." });
    } else {
        setError(result.error || 'An unexpected error occurred.');
        toast({ variant: "destructive", title: "Analysis Failed", description: result.error || 'Please try again.' });
    }
    setIsLoading(false);
  };
  
  const handleSelectDescribedFish = (photoDataUri: string) => {
    runPhotoAnalysis(photoDataUri);
  }

  const isScanDisabled = (mode === 'upload' && !file && !preview) || (mode === 'camera' && !preview) || (mode === 'describe' && !description.trim()) || isLoading;

  return (
    <div className="flex flex-col gap-6">
       {isLoading ? (
        <div className="flex flex-col items-center justify-center h-96 text-center">
            <LoaderCircle className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-xl font-semibold mb-2">Identifying...</p>
            <p className="text-muted-foreground max-w-xs">Our AI is analyzing your request. This may take a moment.</p>
            <div className='w-full max-w-sm mt-4'>
                <Progress value={progress} className="w-full" />
            </div>
            <div className="mt-8 p-4 bg-accent/30 rounded-lg max-w-sm w-full">
              <p className="text-sm font-semibold text-accent-foreground mb-1 flex items-center justify-center gap-2"><Fish className="h-4 w-4" /> Did you know?</p>
              <p className="text-sm text-muted-foreground transition-opacity duration-500 ease-in-out">{currentFact}</p>
            </div>
        </div>
      ) : (
      <>
        <Tabs value={mode} onValueChange={(v) => {
            setMode(v as 'upload' | 'camera' | 'describe');
            resetSelection();
            setError(null);
        }} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="upload" disabled={isLoading}>
                  <UploadCloud className="mr-2 h-4 w-4" /> Upload
              </TabsTrigger>
              <TabsTrigger value="camera" disabled={isLoading}>
                  <Camera className="mr-2 h-4 w-4" /> Camera
              </TabsTrigger>
               <TabsTrigger value="describe" disabled={isLoading}>
                  <FileText className="mr-2 h-4 w-4" /> Describe
              </TabsTrigger>
          </TabsList>
          <TabsContent value="upload" className="mt-4">
              <div className="space-y-4">
                <div
                    className="relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <Input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                    disabled={isLoading}
                    />
                    {preview && mode === 'upload' ? (
                    <Image src={preview} alt="Fish preview" layout="fill" objectFit="contain" className="rounded-lg p-2" data-ai-hint="fish underwater" />
                    ) : (
                    <div className="text-center text-muted-foreground p-4">
                        <UploadCloud className="mx-auto h-12 w-12 mb-2" />
                        <p className="font-semibold">Click to upload or drag & drop</p>
                        <p className="text-sm mt-1">Or press <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">Ctrl</kbd> + <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">V</kbd> to paste</p>
                        <p className="text-xs mt-2">PNG, JPG, or WEBP</p>
                    </div>
                    )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                    {preview && mode === 'upload' && (
                        <Button onClick={resetSelection} disabled={isLoading} className="w-full sm:w-auto" variant="secondary">
                            <XCircle className="mr-2 h-5 w-5" />
                            Clear Image
                        </Button>
                    )}
                     <Button onClick={handleScan} disabled={isScanDisabled} className="w-full flex-1 h-12 text-base bg-accent hover:bg-accent/90 text-accent-foreground font-semibold shadow-md hover:shadow-lg transition-all">
                        Analyze Photo
                    </Button>
                </div>
              </div>
          </TabsContent>
          <TabsContent value="camera" className="mt-4">
              <div className="relative w-full h-auto space-y-2">
                  <canvas ref={canvasRef} className="hidden" />
                  {preview && mode === 'camera' ? (
                      <div className="relative w-full aspect-video">
                          <Image src={preview} alt="Captured fish" layout="fill" objectFit="cover" className="rounded-lg border" data-ai-hint="fish underwater"/>
                      </div>
                  ) : (
                      <div className="relative w-full aspect-video bg-muted rounded-lg flex items-center justify-center overflow-hidden">
                          <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                           {hasCameraPermission && (
                             <div className='absolute bottom-2 left-2 right-2 bg-black/50 p-2 rounded-md text-white text-xs text-center flex items-center justify-center gap-2 z-10'>
                               <Info className="h-4 w-4 flex-shrink-0" />
                               <span>For best results, ensure the fish is centered and the aquarium is well-lit.</span>
                             </div>
                           )}
                          {hasCameraPermission === false && (
                              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-muted">
                                <AlertCircle className="h-8 w-8 text-destructive mb-2"/>
                                <p className="font-semibold text-destructive">Camera permission denied.</p>
                                <p className="text-xs text-muted-foreground">Please enable camera access in your browser settings to use this feature.</p>
                            </div>
                          )}
                          {hasCameraPermission === null && (
                              <div className="absolute inset-0 flex items-center justify-center">
                                  <LoaderCircle className="h-8 w-8 animate-spin text-muted-foreground" />
                              </div>
                          )}
                      </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2">
                      {mode === 'camera' && !preview && (
                          <Button onClick={handleCapture} disabled={isLoading || !hasCameraPermission} className="w-full col-span-2 h-12 text-base bg-accent hover:bg-accent/90 text-accent-foreground font-semibold shadow-md hover:shadow-lg transition-all">
                              <Camera className="mr-2 h-5 w-5" />
                              Capture Photo
                          </Button>
                      )}
                      {mode === 'camera' && preview && (
                          <>
                           <Button onClick={resetSelection} disabled={isLoading} className="w-full sm:w-auto" variant="secondary">
                              <RefreshCcw className="mr-2 h-5 w-5" />
                              Retake
                           </Button>
                            <Button onClick={handleScan} disabled={isScanDisabled} className="w-full flex-1 h-12 text-base bg-accent hover:bg-accent/90 text-accent-foreground font-semibold shadow-md hover:shadow-lg transition-all">
                                Analyze Photo
                            </Button>
                          </>
                      )}
                  </div>
              </div>
          </TabsContent>
           <TabsContent value="describe" className="mt-4">
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                    Describe the fish you're looking for. You can use Hindi, English, or a mix. For example: "A small, bright red fish with a flowing tail" or "एक छोटा लाल मछली".
                </p>
                <div className="relative">
                    <Textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={isListening ? "Listening..." : "Enter fish description..."}
                        className="min-h-[120px] pr-12"
                        disabled={isLoading || isListening}
                    />
                     {SpeechRecognition && (
                        <Button 
                            type="button" 
                            variant={isListening ? 'destructive' : 'outline'} 
                            size="icon" 
                            onClick={toggleListen} 
                            disabled={isLoading}
                            className="absolute right-2 top-2"
                        >
                            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                            <span className="sr-only">Toggle voice input</span>
                        </Button>
                    )}
                </div>
                <Button onClick={handleIdentifyByDescription} disabled={isScanDisabled} className="w-full h-12 text-base bg-accent hover:bg-accent/90 text-accent-foreground font-semibold shadow-md hover:shadow-lg transition-all">
                    <Sparkles className="mr-2 h-5 w-5" />
                    Identify by Description
                </Button>
              </div>
          </TabsContent>
        </Tabs>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {descriptionResults && (
            <div className="space-y-4 pt-4 border-t">
                 <h3 className="text-lg font-semibold">Matching Fish</h3>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {descriptionResults.map((fish) => (
                        <Card key={fish.commonName} className="overflow-hidden">
                             <CardContent className="p-0">
                                <Image 
                                    src={fish.imageUrl} 
                                    alt={fish.commonName} 
                                    width={400} 
                                    height={300} 
                                    className="aspect-video object-cover w-full"
                                    data-ai-hint="fish underwater" />
                             </CardContent>
                             <CardFooter className="p-3 flex-col items-start space-y-2">
                                <div>
                                    <p className="font-bold">{fish.commonName}</p>
                                    <p className="text-sm text-muted-foreground italic">{fish.scientificName}</p>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => handleSelectDescribedFish(fish.imageUrl)}
                                >
                                    Select & Analyze
                                </Button>
                             </CardFooter>
                        </Card>
                    ))}
                 </div>
            </div>
        )}
        
      </>
    )}
    </div>
  );
}

    