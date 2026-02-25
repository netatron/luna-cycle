import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import { useJournalEntries } from '@/hooks/useJournal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { INTENTIONS, EMOTIONS } from '@/lib/cycle-utils';
import { cn } from '@/lib/utils';
import { Moon, Sun, LogOut, User, Calendar, Sparkles, Save, Mail, ChevronRight, Bell, ChevronLeft, TrendingUp, Leaf } from 'lucide-react';
import { PatternBackground } from '@/components/ui/PatternBackground';
import { supabase } from '@/integrations/supabase/client';
import { DataManagement } from '@/components/gdpr/DataManagement';

export default function Profile() {
  const { user, signOut } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const { data: entries = [] } = useJournalEntries();
  const updateProfile = useUpdateProfile();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [cycleStart, setCycleStart] = useState('');
  const [cycleLength, setCycleLength] = useState(28);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [notificationStyle, setNotificationStyle] = useState<'poetic' | 'practical'>('poetic');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [notificationFrequency, setNotificationFrequency] = useState<'off' | 'low' | 'normal'>('normal');
  const [hasChanges, setHasChanges] = useState(false);
  const [isGeneratingLetter, setIsGeneratingLetter] = useState(false);
  const [monthlyLetter, setMonthlyLetter] = useState<string | null>(null);
  const [showLetter, setShowLetter] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name || '');
      setCycleStart(profile.current_cycle_start || '');
      setCycleLength(profile.cycle_length || 28);
      setTheme((profile.theme as 'light' | 'dark') || 'light');
      setNotificationStyle((profile.notification_style as 'poetic' | 'practical') || 'poetic');
      setNotificationsEnabled((profile as any).notifications_enabled !== false); // Default true
      setNotificationFrequency(((profile as any).notification_frequency as 'off' | 'low' | 'normal') || 'normal');
    }
  }, [profile]);

  // Theme changes are saved to profile and applied globally via useTheme hook in App.tsx
  // We update the document class immediately for instant feedback
  const handleThemeChange = (newTheme: 'light' | 'dark') => {
    setTheme(newTheme);
    // Apply immediately for instant visual feedback
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    markChanged();
  };

  const handleSave = async () => {
    try {
      // Prepare update object - only include fields that exist in the schema
      // Note: notifications_enabled and notification_frequency will be added after migration is run
      const updates: any = {
        display_name: displayName,
        current_cycle_start: cycleStart && cycleStart.trim() !== '' ? cycleStart : null,
        cycle_length: cycleLength,
        theme,
        notification_style: notificationStyle,
      };

      // TODO: Uncomment after running migration 20250103000000_add_notification_preferences.sql
      // Only add notification fields after migration is applied to the database
      // if (notificationsEnabled !== undefined) {
      //   updates.notifications_enabled = notificationsEnabled;
      // }
      // if (notificationFrequency) {
      //   updates.notification_frequency = notificationFrequency;
      // }

      await updateProfile.mutateAsync(updates);
      
      setHasChanges(false);
      toast({
        title: 'Zapisano ✨',
        description: 'Twoje ustawienia zostały zaktualizowane.',
      });
    } catch (error: any) {
      console.error('Error saving profile:', error);
      toast({
        title: 'Błąd',
        description: error?.message || 'Nie udało się zapisać ustawień.',
        variant: 'destructive',
      });
    }
  };

  const handleGenerateLetter = async () => {
    if (entries.length < 5) {
      toast({
        title: 'Za mało danych',
        description: 'Potrzeba kilku check-inów, żeby napisać list.',
      });
      return;
    }

    setIsGeneratingLetter(true);
    try {
      // Calculate cycle stats
      const energyValues = entries.filter(e => e.energy_level).map(e => e.energy_level!);
      const avgEnergy = energyValues.length > 0 
        ? Math.round(energyValues.reduce((a, b) => a + b, 0) / energyValues.length * 10) / 10 
        : null;

      const emotionCounts: Record<string, number> = {};
      entries.forEach(e => {
        e.emotions?.forEach(emotion => {
          emotionCounts[emotion] = (emotionCounts[emotion] || 0) + 1;
        });
      });
      const dominantEmotions = Object.entries(emotionCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([id]) => EMOTIONS.find(e => e.id === id)?.name || id);

      const lowestEntry = entries.reduce((min, e) => 
        (e.energy_level && (!min.energy_level || e.energy_level < min.energy_level)) ? e : min
      , entries[0]);
      const highestEntry = entries.reduce((max, e) => 
        (e.energy_level && (!max.energy_level || e.energy_level > max.energy_level)) ? e : max
      , entries[0]);

      const cycleData = {
        entries: entries.length,
        energyPattern: {
          average: avgEnergy,
          lowestDay: lowestEntry?.cycle_day,
          highestDay: highestEntry?.cycle_day,
        },
        dominantEmotions,
        phaseStats: {
          lowestPhase: lowestEntry?.phase,
          highestPhase: highestEntry?.phase,
        },
      };

      const { data, error } = await supabase.functions.invoke('monthly-letter', {
        body: { cycleData, userName: displayName },
      });

      if (error) throw error;
      
      setMonthlyLetter(data.letter);
      setShowLetter(true);
    } catch (error) {
      console.error('Error generating letter:', error);
      toast({
        title: 'Błąd',
        description: 'Nie udało się wygenerować listu.',
        variant: 'destructive',
      });
    } finally {
      setIsGeneratingLetter(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const markChanged = () => setHasChanges(true);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 rounded-full bg-gradient-sacred animate-breathe" />
      </div>
    );
  }

  // Full-screen letter view
  if (showLetter && monthlyLetter) {
    return (
      <div className="min-h-screen bg-background p-6 flex flex-col">
        <button 
          onClick={() => setShowLetter(false)}
          className="text-sm text-muted-foreground mb-6 self-start"
        >
          ← Wróć
        </button>
        
        <div className="flex-1 flex flex-col justify-center max-w-md mx-auto">
          <p className="text-xs uppercase tracking-widest text-muted-foreground font-body mb-4 text-center">
            List od Luny
          </p>
          
          <div className="space-y-4">
            {monthlyLetter.split('\n\n').map((paragraph, idx) => (
              <p 
                key={idx} 
                className="font-body text-base leading-relaxed text-foreground/90"
              >
                {paragraph}
              </p>
            ))}
          </div>
          
          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground font-display italic">
              — Cycle Seasons
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Parse multiple intentions from comma-separated string
  const currentIntentions = profile?.intention 
    ? profile.intention.split(',').map(id => INTENTIONS.find(i => i.id === id.trim())).filter(Boolean)
    : [];
  const hasEnoughDataForLetter = entries.length >= 5;

  return (
    <div className="min-h-screen relative">
      <PatternBackground phase="integration" />
      
      <div className="relative z-10 p-4 md:p-6 space-y-5 pb-24">
        {/* Header */}
        <header className="flex items-center gap-3 pt-2">
          <Link 
            to="/home"
            className="w-10 h-10 rounded-full bg-card/80 border border-border/50 flex items-center justify-center hover:bg-card transition-colors active:scale-95"
          >
            <ChevronLeft className="w-5 h-5 text-muted-foreground" />
          </Link>
          <div className="flex-1">
            <p className="text-xs text-muted-foreground font-body flex items-center gap-1">
              <Leaf className="w-3 h-3 text-accent" />
              {user?.email}
            </p>
            <h1 className="text-xl font-display font-semibold">
              {displayName || 'Twój Profil'}
            </h1>
          </div>
          <div className="w-14 h-14 rounded-full bg-gradient-ritual flex items-center justify-center shadow-ritual">
            <User className="w-7 h-7 text-primary-foreground" />
          </div>
        </header>

      {/* Monthly Letter */}
      <Card 
        className={cn(
          "border-0 overflow-hidden transition-all",
          hasEnoughDataForLetter 
            ? "bg-gradient-to-br from-card to-primary/5 shadow-sm cursor-pointer hover:shadow-md" 
            : "bg-muted/30"
        )}
        onClick={hasEnoughDataForLetter ? handleGenerateLetter : undefined}
      >
        <CardContent className="p-4 flex items-center gap-4">
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center",
            hasEnoughDataForLetter ? "bg-primary/10" : "bg-muted"
          )}>
            <Mail className={cn(
              "w-5 h-5",
              hasEnoughDataForLetter ? "text-primary" : "text-muted-foreground"
            )} />
          </div>
          <div className="flex-1">
            <p className="font-body font-medium text-sm">
              {isGeneratingLetter ? 'Piszę list...' : 'List od Luny'}
            </p>
            <p className="text-xs text-muted-foreground">
              {hasEnoughDataForLetter 
                ? 'Podsumowanie Twojego cyklu' 
                : `Potrzeba jeszcze ${5 - entries.length} check-inów`
              }
            </p>
          </div>
          {hasEnoughDataForLetter && !isGeneratingLetter && (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
          {isGeneratingLetter && (
            <div className="w-4 h-4 rounded-full bg-gradient-sacred animate-breathe" />
          )}
        </CardContent>
      </Card>

      {/* Wzorce - Link to Insights */}
      <Link to="/insights">
        <Card className="bg-card/50 border-muted hover:bg-muted/30 transition-colors cursor-pointer">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-body font-medium text-sm">Twoje wzorce</p>
              <p className="text-xs text-muted-foreground">
                Zobacz swoje trendy energii i emocji
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>
      </Link>

      {/* Intentions */}
      {currentIntentions.length > 0 && (
        <Card className="bg-card/50 border-muted">
          <CardContent className="p-4">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-body mb-3">
              Intencje
            </p>
            <div className="flex flex-wrap gap-2">
              {currentIntentions.map((intention) => intention && (
                <div key={intention.id} className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10">
                  <span className="text-lg">{intention.emoji}</span>
                  <span className="font-body text-sm">{intention.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Profile Settings */}
      <Card className="bg-card/50 backdrop-blur-sm border-muted">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
            <User className="w-4 h-4" />
            Dane
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="displayName" className="font-body text-xs text-muted-foreground">
              Imię
            </Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => { setDisplayName(e.target.value); markChanged(); }}
              placeholder="Jak mamy Cię nazywać?"
              className="bg-background/50 h-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Cycle Settings */}
      <Card className="bg-card/50 backdrop-blur-sm border-muted">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Cykl
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="cycleStart" className="font-body text-xs text-muted-foreground">
              Początek cyklu
            </Label>
            <Input
              id="cycleStart"
              type="date"
              value={cycleStart}
              onChange={(e) => { setCycleStart(e.target.value); markChanged(); }}
              className="bg-background/50 h-10"
            />
          </div>
          
          <div className="space-y-1.5">
            <Label htmlFor="cycleLength" className="font-body text-xs text-muted-foreground">
              Długość (dni)
            </Label>
            <Input
              id="cycleLength"
              type="number"
              min={21}
              max={40}
              value={cycleLength}
              onChange={(e) => { setCycleLength(parseInt(e.target.value) || 28); markChanged(); }}
              className="bg-background/50 h-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card className="bg-card/50 backdrop-blur-sm border-muted">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Wygląd
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-accent" />
              ) : (
                <Sun className="w-4 h-4 text-accent" />
              )}
              <span className="font-body text-sm">Tryb ciemny</span>
            </div>
            <Switch
              checked={theme === 'dark'}
              onCheckedChange={(checked) => handleThemeChange(checked ? 'dark' : 'light')}
            />
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card className="bg-card/50 backdrop-blur-sm border-muted">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
            <Mail className="w-4 h-4" />
            Powiadomienia
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <span className="font-body text-sm block">Powiadomienia od Luny</span>
              <p className="text-xs text-muted-foreground mt-0.5">
                Ciepłe, nieintruzujące przypomnienia
              </p>
            </div>
            <Switch
              checked={notificationsEnabled}
              onCheckedChange={(checked) => {
                setNotificationsEnabled(checked);
                if (!checked) {
                  setNotificationFrequency('off');
                } else if (notificationFrequency === 'off') {
                  setNotificationFrequency('normal');
                }
                markChanged();
              }}
            />
          </div>
          
          {notificationsEnabled && (
            <div className="space-y-2 pt-2 border-t border-muted/50">
              <Label className="font-body text-xs text-muted-foreground">Częstotliwość</Label>
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => {
                    setNotificationFrequency('normal');
                    markChanged();
                  }}
                  className={cn(
                    'px-3 py-2 rounded-lg text-sm font-body text-left transition-colors',
                    notificationFrequency === 'normal'
                      ? 'bg-primary/10 text-primary border border-primary/20'
                      : 'bg-muted/30 text-foreground border border-transparent'
                  )}
                >
                  <div className="font-medium">Normalna</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    1-2 powiadomienia tygodniowo
                  </div>
                </button>
                <button
                  onClick={() => {
                    setNotificationFrequency('low');
                    markChanged();
                  }}
                  className={cn(
                    'px-3 py-2 rounded-lg text-sm font-body text-left transition-colors',
                    notificationFrequency === 'low'
                      ? 'bg-primary/10 text-primary border border-primary/20'
                      : 'bg-muted/30 text-foreground border border-transparent'
                  )}
                >
                  <div className="font-medium">Niska</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Rzadziej, tylko w ważnych momentach
                  </div>
                </button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* GDPR Data Management */}
      <DataManagement />

      {/* Save Button */}
      {hasChanges && (
        <Button
          onClick={handleSave}
          disabled={updateProfile.isPending}
          className="w-full bg-gradient-sacred hover:opacity-90 py-5 font-body rounded-xl"
        >
          <Save className="w-4 h-4 mr-2" />
          Zapisz zmiany
        </Button>
      )}

      {/* Sign Out */}
      <Button
        variant="outline"
        onClick={handleSignOut}
        className="w-full border-muted text-muted-foreground hover:text-destructive hover:border-destructive/30 py-5 font-body rounded-xl"
      >
        <LogOut className="w-4 h-4 mr-2" />
        Wyloguj się
      </Button>

      <p className="text-center text-[10px] text-muted-foreground/60 font-body pb-4">
        Cycle Seasons v1.0
      </p>
      </div>
    </div>
  );
}
