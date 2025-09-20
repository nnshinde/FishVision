
'use client';

import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Plus } from 'lucide-react';

interface FishSearchProps {
  onAddFish: (fish: string) => void;
}

export function FishSearch({ onAddFish }: FishSearchProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const handleAdd = () => {
    if (searchTerm.trim()) {
      onAddFish(searchTerm.trim());
      setSearchTerm('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div className="flex gap-2">
      <Input
        type="search"
        placeholder="e.g., Neon Tetra, Guppy..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        onKeyDown={handleKeyDown}
        className="text-base md:text-sm"
      />
      <Button onClick={handleAdd} aria-label="Add fish" disabled={!searchTerm.trim()}>
        <Plus className="h-4 w-4 sm:mr-2" />
        <span className="hidden sm:inline">Add</span>
      </Button>
    </div>
  );
}
