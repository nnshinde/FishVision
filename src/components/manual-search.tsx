
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { searchFishByName } from '@/app/scan/actions';
import { setLatestScan } from '@/lib/history';
import { useToast } from '@/hooks/use-toast';
import { LoaderCircle, AlertCircle, Search } from 'lucide-react';

export function ManualSearch() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      setError('Please enter a fish name to search.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setLatestScan(null);

    const result = await searchFishByName(searchTerm.trim());

    if (result.success && result.data) {
      setLatestScan(result.data);
      router.push('/results');
    } else {
      setError(result.error || 'An unexpected error occurred during the search.');
      toast({ variant: 'destructive', title: 'Search Failed', description: result.error || 'Please try again.' });
    }

    setIsLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Search className="mx-auto h-10 w-10 text-muted-foreground" />
        <h2 className="text-2xl font-bold mt-2">Search for a Fish</h2>
        <p className="text-muted-foreground">Look up any fish species to get a detailed profile and ask our AI expert.</p>
      </div>

      <div className="flex gap-2">
        <Input
          type="search"
          placeholder="e.g., Neon Tetra, Betta, Guppy..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          className="text-base md:text-sm flex-grow"
        />
        <Button onClick={handleSearch} disabled={isLoading || !searchTerm.trim()}>
          {isLoading ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          <span className="hidden sm:inline ml-2">Search</span>
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
