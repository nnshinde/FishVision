'use client';

import { useEffect, useState } from 'react';
import { getPrivacySettings, setPrivacySettings } from '@/lib/history';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldCheck } from 'lucide-react';

export function SettingsForm() {
  const [localOnly, setLocalOnly] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const settings = getPrivacySettings();
    setLocalOnly(settings.localOnly);
    setIsMounted(true);
  }, []);

  const handleToggle = (checked: boolean) => {
    setLocalOnly(checked);
    setPrivacySettings({ localOnly: checked });
  };
  
  // Avoid hydration mismatch by rendering the switch only on the client
  if (!isMounted) {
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
                checked={localOnly}
                onCheckedChange={handleToggle}
                aria-label="Toggle local-only mode"
            />
        </div>
        {localOnly && (
            <Alert>
                <ShieldCheck className="h-4 w-4" />
                <AlertTitle>Privacy Mode is Active</AlertTitle>
                <AlertDescription>
                    AI analysis features are disabled. Your data will not leave your device.
                </AlertDescription>
            </Alert>
        )}
    </div>
  );
}
