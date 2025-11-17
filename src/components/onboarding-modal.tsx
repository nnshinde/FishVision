
'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel';
import { Button } from '@/components/ui/button';
import { FishkeepersClubLogo } from './logo';
import { ScanLine, Users, Ruler, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const onboardingSlides = [
  {
    icon: FishkeepersClubLogo,
    title: 'Welcome to the FishkeepersClub AI Toolkit!',
    description: "Your all-in-one assistant for a thriving aquarium. Let's take a quick tour of the features.",
  },
  {
    icon: ScanLine,
    title: 'Identify Any Fish with a Photo',
    description: 'Use your camera or upload an image. Our AI will identify the species and even check for common diseases.',
  },
  {
    icon: Users,
    title: 'Check Tank Compatibility',
    description: 'Before you bring a new fish home, check if it will get along with your existing tank mates.',
  },
  {
    icon: Ruler,
    title: 'Plan Your Perfect Aquarium',
    description: 'Use the tank calculator to determine if your aquarium is the right size for your fish and avoid overstocking.',
  },
];

export function OnboardingModal() {
  const [open, setOpen] = useState(false);
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding');
    if (hasSeenOnboarding !== 'true') {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!api) {
      return;
    }
    setCurrent(api.selectedScrollSnap());
    api.on('select', () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);

  const handleClose = () => {
    localStorage.setItem('hasSeenOnboarding', 'true');
    setOpen(false);
  };

  const handleNext = () => {
    if (current === onboardingSlides.length - 1) {
      handleClose();
    } else {
      api?.scrollNext();
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden" onEscapeKeyDown={handleClose}>
        <Carousel setApi={setApi} className="w-full">
          <CarouselContent>
            {onboardingSlides.map((slide, index) => {
              const Icon = slide.icon;
              return (
                <CarouselItem key={index}>
                  <div className="flex flex-col items-center justify-center text-center p-8 min-h-[350px]">
                    <div className="mb-6 text-primary">
                        <Icon className="h-20 w-20" />
                    </div>
                    <DialogHeader>
                      <DialogTitle className="text-xl font-bold">{slide.title}</DialogTitle>
                      <DialogDescription className="mt-2 text-muted-foreground">
                        {slide.description}
                      </DialogDescription>
                    </DialogHeader>
                  </div>
                </CarouselItem>
              );
            })}
          </CarouselContent>
          <div className="absolute top-4 right-4">
            <DialogClose asChild>
                <Button variant="ghost" size="icon" onClick={handleClose}>
                    <X className="h-4 w-4" />
                    <span className="sr-only">Close</span>
                </Button>
            </DialogClose>
          </div>

          <div className="p-6 bg-muted/50 flex items-center justify-between">
            <Button variant="ghost" onClick={handleClose}>
              Skip
            </Button>
            <div className="flex items-center gap-2">
                {onboardingSlides.map((_, index) => (
                    <div
                        key={index}
                        className={cn('h-2 w-2 rounded-full transition-colors',
                            index === current ? 'bg-primary' : 'bg-muted-foreground/30'
                        )}
                    />
                ))}
            </div>
            <Button onClick={handleNext}>
              {current === onboardingSlides.length - 1 ? 'Get Started' : 'Next'}
            </Button>
          </div>
        </Carousel>
      </DialogContent>
    </Dialog>
  );
}
