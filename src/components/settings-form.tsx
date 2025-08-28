'use client';

import { useEffect, useState } from 'react';
import { getAppSettings, setAppSettings, getHistory, saveScanToHistory } from '@/lib/history';
import type { AppSettings } from '@/lib/history';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldCheck, Trash2, Languages } from 'lucide-react';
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

export function SettingsForm() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setSettings(getAppSettings());
    setIsMounted(true);
  }, []);

  const handleSettingChange = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings(prev => {
        const newSettings = { ...prev!, [key]: value };
        setAppSettings(newSettings);
        
        // This is a bit of a hack to force a re-render of the layout
        // to apply font changes immediately.
        if (key === 'font') {
            window.location.reload();
        }

        return newSettings;
    });
  };
  
  const handleClearHistory = () => {
    // An empty array effectively clears the history.
    saveScanToHistory(null as any); 
    toast({
        title: "History Cleared",
        description: "All your scan history has been removed.",
    });
    // We can force a re-render or update state if the button's disabled state needs to change instantly.
    setIsMounted(false);
    setTimeout(() => setIsMounted(true), 10);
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
                    Local-only Mode
                </Label>
                <p className="text-sm text-muted-foreground">
                    If enabled, your images will not be uploaded for analysis.
                </p>
            </div>
            <Switch
                id="local-only-mode"
                checked={settings.localOnly}
                onCheckedChange={(checked) => handleSettingChange('localOnly', checked)}
                aria-label="Toggle local-only mode"
            />
        </div>
        {settings.localOnly && (
            <Alert>
                <ShieldCheck className="h-4 w-4" />
                <AlertTitle>Privacy Mode is Active</AlertTitle>
                <AlertDescription>
                    AI analysis features are disabled. Your data will not leave your device.
                </AlertDescription>
            </Alert>
        )}

        <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
                <Label htmlFor="font-toggle" className="text-base font-medium flex items-center gap-2">
                    <Languages className="h-4 w-4" />
                    App Font
                </Label>
                <p className="text-sm text-muted-foreground">
                    Switch between English and Devanagari-friendly fonts.
                </p>
            </div>
            <div className="flex items-center gap-2">
                <span className={cn("text-sm", settings.font === 'english' ? 'text-primary font-semibold' : 'text-muted-foreground')}>English</span>
                <Switch
                    id="font-toggle"
                    checked={settings.font === 'devanagari'}
                    onCheckedChange={(checked) => handleSettingChange('font', checked ? 'devanagari' : 'english')}
                    aria-label="Toggle font"
                />
                 <span className={cn("text-sm", settings.font === 'devanagari' ? 'text-primary font-semibold' : 'text-muted-foreground')}>Devanagari</span>
            </div>
        </div>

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
                        <Button variant="destructive" disabled={getHistory().length === 0}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Clear History
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete all your scan data
                            from this device.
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
