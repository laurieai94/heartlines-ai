import React from 'react';
import { Switch } from '@/components/ui/switch';
import { BarChart3 } from 'lucide-react';
import { useAnalyticsConsent } from '@/hooks/useAnalyticsConsent';
import { toast } from 'sonner';

export const PrivacySettings = () => {
  const analytics = useAnalyticsConsent();

  const handleAnalyticsChange = (checked: boolean) => {
    analytics.set(checked);
    toast.success("Privacy settings updated", {
      description: checked ? "Analytics cookies are on." : "Analytics cookies are off.",
    });
  };

  return (
    <div className="space-y-4">
      {/* Header - standardized to match AccountLayout */}
      <div className="text-center mb-4">
        <h1 className="text-lg font-bold text-white mb-1">Privacy & Security</h1>
        <p className="text-white/70 text-xs">Choose whether analytics cookies are used on this device.</p>
      </div>

      {/* Analytics */}
      <div className="questionnaire-card p-4 shadow-lg">
        <div className="mb-4">
          <div className="flex items-center gap-2 text-white font-semibold mb-2">
            <BarChart3 className="h-5 w-5" />
            Analytics
          </div>
          <p className="text-white/70 text-sm mb-4">
            We always count visits without identifying you
          </p>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="text-sm font-medium text-white">Analytics cookies</div>
            <div className="text-xs text-white/60">
              when on, analytics cookies also measure clicks and other actions
            </div>
          </div>
          <Switch
            checked={analytics.enabled}
            disabled={analytics.locked}
            aria-label="Analytics cookies"
            onCheckedChange={handleAnalyticsChange}
            className="data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-coral-400 data-[state=checked]:to-pink-500"
          />
        </div>
      </div>

    </div>
  );
};