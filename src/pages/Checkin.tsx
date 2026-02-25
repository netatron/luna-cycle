import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useProfile } from '@/hooks/useProfile';
import { useTodayEntry, useCreateJournalEntry, useUpdateJournalEntry } from '@/hooks/useJournal';
import { useCycleDetection } from '@/hooks/useCycleDetection';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { 
  getCurrentCycleDay, 
  getPhaseForDay, 
  isTransitionDay,
  EMOTIONS, 
  BLEEDING_OPTIONS, 
  MUCUS_OPTIONS, 
  PHYSICAL_SYMPTOMS,
  Phase
} from '@/lib/cycle-utils';
import { Check, Sparkles, ArrowLeft, Leaf } from 'lucide-react';
import { cn } from '@/lib/utils';

// Phase feeling options for subjective cycle tracking
const PHASE_FEELING_OPTIONS = [
  { id: 'approaching_winter', label: 'Zbliża się Zima', emoji: '❄️', phase: 'rest' as Phase },
  { id: 'approaching_spring', label: 'Zbliża się Wiosna', emoji: '🌱', phase: 'bloom' as Phase },
  { id: 'approaching_summer', label: 'Zbliża się Lato', emoji: '☀️', phase: 'abundance' as Phase },
  { id: 'approaching_autumn', label: 'Zbliża się Jesień', emoji: '🍂', phase: 'integration' as Phase },
] as const;

export default function Checkin() {
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const { data: todayEntry, isLoading } = useTodayEntry();
  const createEntry = useCreateJournalEntry();
  const updateEntry = useUpdateJournalEntry();
  const { detectNewCycle, recordPhaseFeelingHint } = useCycleDetection();
  const { toast } = useToast();

  const cycleDay = useMemo(() => {
    if (!profile?.current_cycle_start) return 1;
    return getCurrentCycleDay(profile.current_cycle_start, profile.cycle_length || 28);
  }, [profile?.current_cycle_start, profile?.cycle_length]);

  const currentPhase = getPhaseForDay(cycleDay, profile?.cycle_length || 28);
  const isTransition = isTransitionDay(cycleDay, profile?.cycle_length || 28);

  // Form state
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>([]);
  const [energyLevel, setEnergyLevel] = useState<number>(5);
  const [bleeding, setBleeding] = useState<string>('none');
  const [cervicalMucus, setCervicalMucus] = useState<string>('dry');
  const [physicalSymptoms, setPhysicalSymptoms] = useState<string[]>([]);
  const [phaseFeeling, setPhaseFeeling] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Load existing entry
  useEffect(() => {
    if (todayEntry) {
      setSelectedEmotions(todayEntry.emotions || []);
      setEnergyLevel(todayEntry.energy_level || 5);
      setBleeding(todayEntry.bleeding || 'none');
      setCervicalMucus(todayEntry.cervical_mucus || 'dry');
      setPhysicalSymptoms(todayEntry.physical_symptoms || []);
      setNotes(todayEntry.notes || '');
    }
  }, [todayEntry]);

  const toggleEmotion = (emotionId: string) => {
    setSelectedEmotions(prev => 
      prev.includes(emotionId) 
        ? prev.filter(e => e !== emotionId)
        : [...prev, emotionId]
    );
  };

  const toggleSymptom = (symptomId: string) => {
    setPhysicalSymptoms(prev => 
      prev.includes(symptomId) 
        ? prev.filter(s => s !== symptomId)
        : [...prev, symptomId]
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Check for new cycle detection based on bleeding
      if (bleeding && bleeding !== 'none' && bleeding !== 'spotting') {
        const result = await detectNewCycle(bleeding, today);
        if (result.isNewCycle && result.message) {
          toast({
            title: '🌙 Nowy cykl',
            description: result.message,
          });
        }
      }

      // Record phase feeling hint if selected
      if (phaseFeeling) {
        await recordPhaseFeelingHint(
          phaseFeeling as 'approaching_winter' | 'approaching_spring' | 'approaching_summer' | 'approaching_autumn',
          today
        );
      }

      const entryData = {
        cycle_day: cycleDay,
        phase: currentPhase.id,
        emotions: selectedEmotions,
        energy_level: energyLevel,
        bleeding,
        cervical_mucus: cervicalMucus,
        physical_symptoms: physicalSymptoms,
        notes: notes || null,
        entry_date: today,
      };

      if (todayEntry) {
        await updateEntry.mutateAsync({ id: todayEntry.id, ...entryData });
      } else {
        await createEntry.mutateAsync(entryData);
      }

      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        navigate(-1);
      }, 1500);
      
      toast({
        title: 'Zapisano ✨',
        description: 'Twój check-in na dziś jest gotowy.',
      });
    } catch (error) {
      console.error('Error saving entry:', error);
      toast({
        title: 'Błąd',
        description: 'Nie udało się zapisać.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-gradient-sacred animate-breathe" />
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-screen p-4 space-y-5 pb-24",
      isTransition && "bg-gradient-to-b from-background to-muted/30"
    )}>
      {/* Header */}
      <header className="flex items-center gap-3 pt-2">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors active:scale-95"
        >
          <ArrowLeft className="w-5 h-5 text-muted-foreground" />
        </button>
        <div className="flex-1">
          <p className="text-xs text-muted-foreground font-body uppercase tracking-wider">
            Dzień {cycleDay} · {currentPhase.namePl}
          </p>
          <h1 className="text-xl font-display font-semibold">
            Jak się dziś czujesz?
          </h1>
          {isTransition && (
            <p className="text-xs text-accent font-body flex items-center gap-1 mt-0.5">
              <Sparkles className="w-3 h-3" />
              Dzień przejścia
            </p>
          )}
        </div>
      </header>

      {/* Emotions - Chips */}
      <section className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground">
          Emocje
        </label>
        <div className="flex flex-wrap gap-2">
          {EMOTIONS.map((emotion) => (
            <button
              key={emotion.id}
              onClick={() => toggleEmotion(emotion.id)}
              className={cn(
                'px-3 py-2 rounded-full text-sm font-body transition-all duration-200 flex items-center gap-1.5',
                selectedEmotions.includes(emotion.id)
                  ? 'bg-primary text-primary-foreground shadow-sm scale-105'
                  : 'bg-muted/60 hover:bg-muted text-muted-foreground'
              )}
            >
              <span>{emotion.emoji}</span>
              <span>{emotion.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Energy - Slider */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-muted-foreground">
            Energia
          </label>
          <span className="text-2xl">
            {energyLevel <= 3 ? '🌙' : energyLevel <= 6 ? '☀️' : '🔥'}
          </span>
        </div>
        <Slider
          value={[energyLevel]}
          onValueChange={(value) => setEnergyLevel(value[0])}
          min={1}
          max={10}
          step={1}
          className="py-2"
        />
        <div className="flex justify-between text-xs text-muted-foreground/60">
          <span>Wyczerpana</span>
          <span className="font-medium text-foreground">{energyLevel}</span>
          <span>Pełna mocy</span>
        </div>
      </section>

      {/* Body - Bleeding */}
      <section className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground">
          Krwawienie
        </label>
        <div className="flex gap-2">
          {BLEEDING_OPTIONS.map((option) => (
            <button
              key={option.id}
              onClick={() => setBleeding(option.id)}
              className={cn(
                'flex-1 py-2.5 px-2 rounded-xl text-xs font-body transition-all duration-200 flex flex-col items-center gap-1',
                bleeding === option.id
                  ? 'bg-phase-rest/20 text-phase-rest border-2 border-phase-rest'
                  : 'bg-muted/40 text-muted-foreground border-2 border-transparent'
              )}
            >
              <span className="text-base">{option.emoji}</span>
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Body - Mucus */}
      <section className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground">
          Śluz
        </label>
        <div className="flex gap-2">
          {MUCUS_OPTIONS.map((option) => (
            <button
              key={option.id}
              onClick={() => setCervicalMucus(option.id)}
              className={cn(
                'flex-1 py-2.5 px-2 rounded-xl text-xs font-body transition-all duration-200 flex flex-col items-center gap-1',
                cervicalMucus === option.id
                  ? 'bg-phase-bloom/20 text-phase-bloom border-2 border-phase-bloom'
                  : 'bg-muted/40 text-muted-foreground border-2 border-transparent'
              )}
            >
              <span className="text-base">{option.emoji}</span>
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Body - Symptoms */}
      <section className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground">
          Objawy
        </label>
        <div className="flex flex-wrap gap-2">
          {PHYSICAL_SYMPTOMS.map((symptom) => (
            <button
              key={symptom.id}
              onClick={() => toggleSymptom(symptom.id)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-body transition-all duration-200 flex items-center gap-1',
                physicalSymptoms.includes(symptom.id)
                  ? 'bg-muted-foreground/20 text-foreground'
                  : 'bg-muted/40 text-muted-foreground'
              )}
            >
              <span>{symptom.emoji}</span>
              <span>{symptom.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Phase Feeling - Subjective cycle tracking */}
      <section className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Leaf className="w-4 h-4" />
          Czuję zbliżającą się fazę... (opcjonalnie)
        </label>
        <div className="flex flex-wrap gap-2">
          {PHASE_FEELING_OPTIONS.map((option) => (
            <button
              key={option.id}
              onClick={() => setPhaseFeeling(phaseFeeling === option.id ? null : option.id)}
              className={cn(
                'px-3 py-2 rounded-full text-xs font-body transition-all duration-200 flex items-center gap-1.5',
                phaseFeeling === option.id
                  ? `bg-phase-${option.phase}/20 text-phase-${option.phase} border-2 border-phase-${option.phase}`
                  : 'bg-muted/40 text-muted-foreground border-2 border-transparent'
              )}
            >
              <span>{option.emoji}</span>
              <span>{option.label}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground/60">
          Twoje odczucia pomagają nam lepiej rozumieć Twój cykl
        </p>
      </section>

      {/* Optional Note */}
      <section className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground">
          Jedno zdanie (opcjonalnie)
        </label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Cokolwiek chcesz zapamiętać..."
          className="min-h-16 bg-muted/30 border-muted/50 font-body text-sm resize-none"
          maxLength={280}
        />
      </section>

      {/* Save Button */}
      <div className="pt-2">
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className={cn(
            "w-full py-6 text-base font-body rounded-2xl transition-all duration-300",
            showSuccess 
              ? "bg-green-500 hover:bg-green-500" 
              : "bg-gradient-sacred hover:opacity-90"
          )}
        >
          <AnimatePresence mode="wait">
            {showSuccess ? (
              <motion.div
                key="success"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="flex items-center gap-2"
              >
                <Check className="w-5 h-5" />
                Gotowe
              </motion.div>
            ) : isSaving ? (
              <motion.div
                key="saving"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                Zapisuję...
              </motion.div>
            ) : (
              <motion.div
                key="save"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {todayEntry ? 'Aktualizuj check-in' : 'Zapisz check-in'}
              </motion.div>
            )}
          </AnimatePresence>
        </Button>
      </div>
    </div>
  );
}
