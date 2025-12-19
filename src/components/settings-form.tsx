
'use client';

import { useEffect, useState } from 'react';
import { getAppSettings, setAppSettings } from '@/lib/history';
import type { AppSettings } from '@/lib/history';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useUser, useFirestore } from '@/firebase';
import { collection, getDocs, writeBatch } from 'firebase/firestore';

export function SettingsForm() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();

  useEffect(() => {
    setSettings(getAppSettings());
    setIsMounted(true);
  }, []);

  const handleSettingChange = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings(prev => {
        const newSettings = { ...prev!, [key]: value };
        setAppSettings(newSettings);
        return newSettings;
    });
  };
  
  const handleClearHistory = async () => {
    if (!user || !firestore) {
        toast({
            title: "Error",
            description: "You must be signed in to clear your history.",
            variant: "destructive"
        });
        return;
    }

    const historyCollectionRef = collection(firestore, 'users', user.uid, 'scanHistory');
    try {
        const querySnapshot = await getDocs(historyCollectionRef);
        const batch = writeBatch(firestore);
        querySnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });
        await batch.commit();
        toast({
            title: "History Cleared",
            description: "All your scan history has been removed from the cloud.",
        });
    } catch(e) {
        console.error("Error clearing history:", e);
        toast({
            title: "Error",
            description: "Could not clear your history. Please try again.",
            variant: "destructive"
        });
    }
  }

  // Avoid hydration mismatch by rendering only on the client
  if (!isMounted || !settings) {
    return null;
  }

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
                <Label htmlFor="local-only-mode" className="text-base font-medium">
                    Local-only Mode (Not Implemented)
                </Label>
                <p className="text-sm text-muted-foreground">
                    This feature is disabled when signed in.
                </p>
            </div>
            <Switch
                id="local-only-mode"
                checked={settings.localOnly}
                onCheckedChange={(checked) => handleSettingChange('localOnly', checked)}
                aria-label="Toggle local-only mode"
                disabled={!!user}
            />
        </div>
        {settings.localOnly && !user && (
            <Alert>
                <ShieldCheck className="h-4 w-4" />
                <AlertTitle>Privacy Mode is Active</AlertTitle>
                <AlertDescription>
                    AI analysis features are disabled. Your data will not leave your device.
                </AlertDescription>
            </Alert>
        )}

        <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between">
                 <div className="space-y-0.5">
                    <Label className="text-base font-medium">
                        Manage Data
                    </Label>
                    <p className="text-sm text-muted-foreground">
                        Permanently delete all of your scan history.
                    </p>
                </div>
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={!user}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Clear History
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete all your scan data
                            from your account.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleClearHistory}>
                            Yes, delete history
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
    </div>
  );
}
