'use client';

import { useState, useRef, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getPrivacySettings, setLatestScan } from '@/lib/history';
import { performAnalysis } from '@/app/scan/actions';
import { useToast } from '@/hooks/use-toast';
import { UploadCloud, LoaderCircle, AlertCircle } from 'lucide-react';

export function ScanForm() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleScan = async () => {
    if (!file) {
      setError('Please select an image first.');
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

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      const photoDataUri = reader.result as string;
      const result = await performAnalysis(photoDataUri);

      setIsLoading(false);
      if (result.success && result.data) {
        setLatestScan(result.data);
        toast({
          title: "Analysis Complete",
          description: "View your scan results now.",
        });
        router.push('/results');
      } else {
        setError(result.error || 'An unexpected error occurred.');
        toast({
          variant: "destructive",
          title: "Analysis Failed",
          description: result.error || 'Please try again.',
        });
      }
    };
    reader.onerror = () => {
      setIsLoading(false);
      setError("Failed to read the file.");
      toast({
        variant: "destructive",
        title: "File Error",
        description: "Could not read the selected file.",
      });
    };
  };

  return (
    <div className="flex flex-col gap-6">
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
        {preview ? (
          <Image src={preview} alt="Fish preview" layout="fill" objectFit="contain" className="rounded-lg p-2" />
        ) : (
          <div className="text-center text-muted-foreground">
            <UploadCloud className="mx-auto h-12 w-12" />
            <p className="mt-2 font-semibold">Click to upload or drag and drop</p>
            <p className="text-xs">PNG, JPG, or WEBP</p>
          </div>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Button onClick={handleScan} disabled={!file || isLoading} className="w-full" size="lg">
        {isLoading ? (
          <>
            <LoaderCircle className="mr-2 h-5 w-5 animate-spin" />
            Analyzing...
          </>
        ) : (
          'Analyze Fish'
        )}
      </Button>
    </div>
  );
}
