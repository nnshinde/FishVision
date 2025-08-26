'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getLatestScan, saveScanToHistory, getHistory, setLatestScan } from '@/lib/history';
import type { ScanResult, ChatMessage } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Thermometer, Bug, CheckCircle, HelpCircle, Save, Info, Send, LoaderCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from './ui/input';
import { performChat } from '@/app/scan/actions';

export function ResultsDisplay() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const data = getLatestScan();
    if (data) {
      setResult(data);
      const history = getHistory();
      setIsSaved(history.some(item => item.id === data.id));
    }
    setLoading(false);
  }, []);
  
  const handleSaveToHistory = () => {
    if (result) {
      saveScanToHistory(result);
      setIsSaved(true);
      toast({
        title: "Scan Saved",
        description: "The result has been added to your history.",
      });
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !result) return;
  
    setIsChatting(true);
  
    const userMessage: ChatMessage = { role: 'user', content: chatInput };
  
    // Optimistically update UI
    const updatedResultWithUserMessage = {
        ...result,
        chatHistory: [...(result.chatHistory || []), userMessage],
    };
    setResult(updatedResultWithUserMessage);
  
    const chatRequest = {
      speciesName: result.speciesName,
      diseaseDescription: result.diseaseDescription,
      question: chatInput,
    };
  
    setChatInput('');
  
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
    setLatestScan(finalResult); // Update localStorage
    if (isSaved) {
      saveScanToHistory(finalResult);
    }
  
    setIsChatting(false);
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

  if (!result) {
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

  const confidencePercentage = (result.confidenceLevel * 100).toFixed(0);

  return (
    <div className="space-y-8">
      <Card className="w-full overflow-hidden shadow-lg animate-in fade-in-50">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">{result.speciesName || "Unknown Species"}</CardTitle>
          <CardDescription>Analysis results from your scan on {new Date(result.timestamp).toLocaleString()}</CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-5 gap-6">
          <div className="md:col-span-2">
            <div className="aspect-square relative w-full rounded-lg overflow-hidden border">
              <Image src={result.photoDataUri} alt={`Scanned fish: ${result.speciesName}`} layout="fill" objectFit="cover" data-ai-hint="fish underwater" />
            </div>
          </div>
          <div className="md:col-span-3 space-y-4">
            <Alert>
              <Thermometer className="h-4 w-4" />
              <AlertTitle>Species Identification</AlertTitle>
              <AlertDescription className="flex items-center justify-between">
                <span>Confidence Level:</span>
                <Badge variant={result.confidenceLevel > 0.7 ? "default" : "secondary"} className="bg-accent text-accent-foreground">{confidencePercentage}%</Badge>
              </AlertDescription>
            </Alert>

            <Alert variant={result.diseaseDetected ? "destructive" : "default"} className={!result.diseaseDetected ? "bg-accent/30" : ""}>
               {result.diseaseDetected ? <Bug className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
              <AlertTitle>Disease Detection</AlertTitle>
              <AlertDescription>
                {result.diseaseDetected ? result.diseaseDescription : "No visible diseases or abnormalities detected."}
              </AlertDescription>
            </Alert>
          </div>
        </CardContent>
        <CardFooter className="flex-col sm:flex-row gap-2 bg-muted/50 p-4">
          <Button onClick={handleSaveToHistory} disabled={isSaved}>
            <Save className="mr-2 h-4 w-4" />
            {isSaved ? 'Saved to History' : 'Save to History'}
          </Button>
          <Link 
            href={`https://www.google.com/search?q=${encodeURIComponent(result.speciesName + (result.diseaseDetected ? ' ' + result.diseaseDescription : ''))}`} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="w-full sm:w-auto"
          >
            <Button variant="outline" className="w-full">
              <Info className="mr-2 h-4 w-4" />
              Learn More
            </Button>
          </Link>
        </CardFooter>
      </Card>
      
      <Card className="w-full shadow-lg animate-in fade-in-50 delay-200">
        <CardHeader>
          <CardTitle>Ask More Questions</CardTitle>
          <CardDescription>Have more questions about the {result.speciesName || 'fish'}? Ask away!</CardDescription>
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
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <p>Chat history will appear here.</p>
                </div>
              )}
            </div>
            <form onSubmit={handleChatSubmit} className="flex gap-2">
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`e.g., What does a ${result.speciesName} eat?`}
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
