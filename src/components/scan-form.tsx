
'use client';

import { useState, useRef, ChangeEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { getAppSettings, setLatestScan } from '@/lib/history';
import { performSpeciesIdentification, searchFishByName } from '@/app/scan/actions';
import { useToast } from '@/hooks/use-toast';
import { UploadCloud, LoaderCircle, AlertCircle, Camera, RefreshCcw, XCircle, Fish, Info, Video, Search } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from './ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { FishMascot } from './fish-mascot';

const MAX_IMAGE_DIMENSION = 1024; // Max width/height for the resized image

const funFacts = [
  "A group of fish is called a school or a shoal.",
  "The oldest known fish, the coelacanth, has been around for over 400 million years.",
  "Fish can form friendships and recognize other individual fish.",
  "Some fish, like the clownfish, can change their sex.",
  "The pufferfish can inflate into a ball several times its normal size to protect itself from predators.",
  "An electric eel can produce a shock of up to 600 volts.",
  "Goldfish have a memory span of at least five months.",
  "The Greenland Shark can live for over 500 years, making it the longest-living vertebrate.",
  "Flying fish can glide for over 150 feet through the air.",
  "Some fish can be found in water more than 8,000 meters (26,000 feet) deep.",
  "The fish in the photo may be in an aquarium, out of water (e.g., at a market, after being caught), or in a natural habitat. The fish could be alive, or it could be dead."
];


export function ScanForm() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'upload' | 'camera' | 'search'>('upload');
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [currentFact, setCurrentFact] = useState(funFacts[Math.floor(Math.random() * funFacts.length)]);
  const [progress, setProgress] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();


  useEffect(() => {
    let stream: MediaStream | null = null;
    let isCancelled = false;
  
    const getCameraPermission = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!isCancelled && videoRef.current) {
          videoRef.current.srcObject = stream;
          setHasCameraPermission(true);
        }
      } catch (error) {
        console.error('Error accessing environment camera:', error);
        // Fallback to any camera if environment fails
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (!isCancelled && videoRef.current) {
            videoRef.current.srcObject = stream;
            setHasCameraPermission(true);
          }
        } catch (fallbackError) {
           console.error('Error accessing any camera:', fallbackError);
           if (!isCancelled) {
             setHasCameraPermission(false);
             setError("Could not access camera. Please ensure permissions are enabled in your browser settings.");
           }
        }
      }
    };
  
    if (mode === 'camera' && !preview) {
      getCameraPermission();
    }
  
    return () => {
      isCancelled = true;
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [mode, preview]);


  useEffect(() => {
    if (isLoading) {
      let start: number | null = null;
      let lastFactChange = 0;
      
      const step = (timestamp: number) => {
        if (!start) {
          start = timestamp;
          lastFactChange = timestamp;
        }

        const elapsed = timestamp - start;
        
        // Update progress (reaches 95% in about 10 seconds)
        const newProgress = Math.min(95, (elapsed / 10000) * 95);
        setProgress(newProgress);
        
        // Update fun fact every 3 seconds
        if (timestamp - lastFactChange > 3000) {
          setCurrentFact(prevFact => {
            let nextFact;
            do {
              nextFact = funFacts[Math.floor(Math.random() * funFacts.length)];
            } while (nextFact === prevFact);
            return nextFact;
          });
          lastFactChange = timestamp;
        }

        if (newProgress < 95) {
          animationFrameRef.current = requestAnimationFrame(step);
        }
      };

      animationFrameRef.current = requestAnimationFrame(step);
    } else {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      setProgress(0);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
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
    return () => {
        window.removeEventListener('paste', handlePaste);
    };
  }, [toast, mode]);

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

    const handleSearch = async () => {
        if (!searchTerm) {
            setError('Please enter a fish name to search.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setLatestScan(null);

        try {
            const result = await searchFishByName(searchTerm);
            
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            setProgress(100);

            if (result.success && result.data) {
                setLatestScan(result.data);
                toast({ title: "Search Complete", description: `Found results for ${searchTerm}.` });
                router.push('/results');
            } else {
                setError(result.error || 'An unexpected error occurred.');
                toast({ variant: "destructive", title: "Search Failed", description: result.error || 'Please try again.' });
            }
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during search.';
            setError(`Failed to search: ${errorMessage}`);
            toast({ variant: "destructive", title: "Search Error", description: "Could not perform the search." });
        } finally {
            setIsLoading(false);
        }
    };


  const handleScan = async () => {
    let imageDataSource: File | Blob | null = null;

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

    const appSettings = getAppSettings();
    if (appSettings.localOnly) {
      setError('Scanning is disabled in "Local-only" mode. Please disable it in Settings to proceed.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setLatestScan(null);

    try {
      const resizedDataUri = await resizeImage(imageDataSource);
      const result = await performSpeciesIdentification(resizedDataUri);
      
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      setProgress(100);

      if (result.success && result.data) {
        setLatestScan(result.data);
        toast({ title: "Identification Complete", description: "View your scan results now." });
        router.push('/results');
      } else {
        setError(result.error || 'An unexpected error occurred.');
        toast({ variant: "destructive", title: "Analysis Failed", description: result.error || 'Please try again.' });
      }
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during image processing.';
      setError(`Failed to process image: ${errorMessage}`);
      toast({ variant: "destructive", title: "Image Error", description: "Could not process the selected image." });
    } finally {
      setIsLoading(false);
    }
  };

  const isScanDisabled = (mode === 'upload' && !file && !preview) || (mode === 'camera' && !preview) || isLoading;
  const isSearchDisabled = mode === 'search' && !searchTerm || isLoading;

  return (
    <div className="flex flex-col gap-6">
       {isLoading ? (
        <div className="flex flex-col items-center justify-center h-96 text-center">
            {mode === 'search' ? (
              <LoaderCircle className="h-12 w-12 animate-spin text-primary mb-4" />
            ) : (
              <FishMascot className="h-24 w-24 text-primary mb-4" />
            )}
            <p className="text-xl font-semibold mb-2">{mode === 'search' ? 'Searching...' : 'Identifying...'}</p>
            <p className="text-muted-foreground max-w-xs">{mode === 'search' ? `Our AI is looking for "${searchTerm}".` : 'Our AI is analyzing your photo. This may take a moment.'}</p>
            <div className='w-full max-w-sm mt-4'>
                <Progress value={progress} className="w-full" />
            </div>
            <div className="mt-8 p-4 bg-accent/30 rounded-lg max-w-sm w-full flex flex-col items-center justify-center text-center min-h-[6rem]">
              <p className="text-sm font-semibold text-accent-foreground mb-1 flex items-center justify-center gap-2"><Fish className="h-4 w-4" /> Did you know?</p>
              <p className="text-sm text-muted-foreground transition-opacity duration-500 ease-in-out">{currentFact}</p>
            </div>
        </div>
      ) : (
      <>
        <Tabs value={mode} onValueChange={(v) => {
            setMode(v as 'upload' | 'camera' | 'search');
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
              <TabsTrigger value="search" disabled={isLoading}>
                <Search className="mr-2 h-4 w-4" /> Search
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
              </div>
          </TabsContent>
          <TabsContent value="search" className="mt-4">
             <div className="space-y-4 text-center">
                <Search className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
                <p className="font-semibold">Find a Fish by Name</p>
                <p className="text-sm text-muted-foreground">
                    Enter the common name of a fish to look up its profile and care information.
                </p>
                 <Input 
                    type="search"
                    placeholder="e.g., Neon Tetra, Betta, Guppy..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    disabled={isLoading}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            handleSearch();
                        }
                    }}
                 />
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

        <div className="flex flex-col sm:flex-row gap-2 mt-4">
             {preview && (mode === 'upload' || mode === 'camera') && (
                 <Button onClick={resetSelection} disabled={isLoading} className="w-full sm:w-auto" variant="secondary">
                     <XCircle className="mr-2 h-5 w-5" />
                     {mode === 'camera' ? 'Retake' : 'Clear Image'}
                 </Button>
             )}
             {mode === 'camera' && !preview && (
                 <Button onClick={handleCapture} disabled={isLoading || !hasCameraPermission} className="w-full flex-1 h-12 text-base bg-accent hover:bg-accent/90 text-accent-foreground font-semibold shadow-md hover:shadow-lg transition-all">
                     <Camera className="mr-2 h-5 w-5" />
                     Capture Photo
                 </Button>
             )}
             {(mode === 'upload' || (mode ==='camera' && preview)) && (
                <Button onClick={handleScan} disabled={isScanDisabled} className="w-full flex-1 h-12 text-base bg-accent hover:bg-accent/90 text-accent-foreground font-semibold shadow-md hover:shadow-lg transition-all">
                    Analyze Photo
                </Button>
             )}
            {mode === 'search' && (
                <Button onClick={handleSearch} disabled={isSearchDisabled} className="w-full flex-1 h-12 text-base bg-accent hover:bg-accent/90 text-accent-foreground font-semibold shadow-md hover:shadow-lg transition-all">
                    <Search className="mr-2 h-5 w-5" />
                    Search
                </Button>
            )}
        </div>
      </>
    )}
    </div>
  );
}

    

    
