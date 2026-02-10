'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { performApiKeyTest } from '@/app/scan/actions';
import { LoaderCircle, CheckCircle, XCircle, KeyRound } from 'lucide-react';
import Link from 'next/link';

export default function TestApiKeyPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleTest = async () => {
    setIsLoading(true);
    setResult(null);
    const res = await performApiKeyTest();
    setResult(res);
    setIsLoading(false);
  };

  return (
    <div className="container mx-auto max-w-2xl py-8 px-4">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <KeyRound className="h-8 w-8 text-primary" />
            <div>
              <CardTitle className="text-2xl">API Key Test</CardTitle>
              <CardDescription>
                Click the button to verify if your Gemini API key is configured correctly and working.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleTest} disabled={isLoading} className="w-full">
            {isLoading ? (
              <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Testing...</>
            ) : (
              'Run API Key Test'
            )}
          </Button>

          {result && (
            <Alert variant={result.success ? 'default' : 'destructive'} className={result.success ? 'bg-green-50 border-green-200 dark:bg-green-950/50 dark:border-green-800' : ''}>
              {result.success ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              <AlertTitle>{result.success ? 'Success!' : 'Test Failed'}</AlertTitle>
              <AlertDescription>{result.message}</AlertDescription>
            </Alert>
          )}

          {result && !result.success && (
             <div className="text-sm text-muted-foreground space-y-2">
                 <p>
                    <strong>Troubleshooting Tips:</strong>
                 </p>
                 <ul className="list-disc list-inside space-y-1">
                     <li>
                         Ensure you have copied the entire API key from{' '}
                         <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">Google AI Studio</a>.
                     </li>
                     <li>
                        Your key should be in the <code>.env</code> file like this: <code>GEMINI_API_KEY=YOUR_API_KEY_HERE</code>
                     </li>
                     <li>
                        Make sure the "Generative Language API" is enabled in your Google Cloud project associated with the key.
                     </li>
                 </ul>
             </div>
          )}
        </CardContent>
      </Card>
      <div className="mt-4 text-center">
        <Link href="/" className="text-sm text-muted-foreground hover:underline">
          &larr; Back to Home
        </Link>
      </div>
    </div>
  );
}
