import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { useProfile } from '@/hooks/useProfile';
import { useJournalEntries, useCreateJournalEntry, useUpdateJournalEntry } from '@/hooks/useJournal';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { 
  getCurrentCycleDay, 
  getPhaseForDay, 
  isTransitionDay,
  EMOTIONS
} from '@/lib/cycle-utils';
import { Check, Sparkles, ChevronLeft, ChevronRight, Moon, Feather, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, addDays, subDays, isToday } from 'date-fns';
import { pl } from 'date-fns/locale';

export default function Journal() {
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const { data: allEntries, isLoading } = useJournalEntries();
  const createEntry = useCreateJournalEntry();
  const updateEntry = useUpdateJournalEntry();
  const { toast } = useToast();

  // Current selected date
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [activeTab, setActiveTab] = useState<'thoughts' | 'dreams'>('thoughts');
  
  // Find entry for selected date
  const currentEntry = useMemo(() => {
    if (!allEntries) return null;
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    return allEntries.find(e => e.entry_date === dateStr) || null;
  }, [allEntries, selectedDate]);

  // Calculate cycle day for selected date
  const selectedCycleDay = useMemo(() => {
    if (!profile?.current_cycle_start) return 1;
    const cycleStart = new Date(profile.current_cycle_start);
    const diffTime = selectedDate.getTime() - cycleStart.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const cycleLength = profile.cycle_length || 28;
    return ((diffDays % cycleLength) + cycleLength) % cycleLength + 1;
  }, [profile?.current_cycle_start, profile?.cycle_length, selectedDate]);

  const currentPhase = getPhaseForDay(selectedCycleDay, profile?.cycle_length || 28);
  const isTransition = isTransitionDay(selectedCycleDay, profile?.cycle_length || 28);

  // Form state
  const [notes, setNotes] = useState('');
  const [dreams, setDreams] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Load entry data when date changes
  useEffect(() => {
    if (currentEntry) {
      setNotes(currentEntry.notes || '');
      setDreams(currentEntry.dreams || '');
    } else {
      setNotes('');
      setDreams('');
    }
  }, [currentEntry]);

  const navigateDay = useCallback((direction: 'prev' | 'next') => {
    setSelectedDate(prev => 
      direction === 'prev' ? subDays(prev, 1) : addDays(prev, 1)
    );
  }, []);

  const handleDragEnd = useCallback((event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const threshold = 50;
    if (info.offset.x > threshold) {
      navigateDay('prev');
    } else if (info.offset.x < -threshold) {
      navigateDay('next');
    }
  }, [navigateDay]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const entryData = {
        cycle_day: selectedCycleDay,
        phase: currentPhase.id,
        notes: notes || null,
        dreams: dreams || null,
        entry_date: format(selectedDate, 'yyyy-MM-dd'),
      };

      if (currentEntry) {
        await updateEntry.mutateAsync({ id: currentEntry.id, ...entryData });
      } else {
        await createEntry.mutateAsync(entryData);
      }

      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
      
      toast({
        title: 'Zapisano ✨',
        description: isToday(selectedDate) ? 'Twój wpis na dziś jest gotowy.' : 'Wpis został zapisany.',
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

  const isTodaySelected = isToday(selectedDate);
  const isFuture = selectedDate > new Date();

  return (
    <div className={cn(
      "min-h-screen p-4 space-y-4 pb-24",
      isTransition && "bg-gradient-to-b from-background to-muted/30"
    )}>
      {/* Back Button */}
      <button 
        onClick={() => navigate(-1)}
        className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors active:scale-95"
      >
        <ArrowLeft className="w-5 h-5 text-muted-foreground" />
      </button>

      {/* Date Navigation Header */}
      <header>
        <motion.div 
          className="flex items-center justify-between"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.2}
          onDragEnd={handleDragEnd}
        >
          <button 
            onClick={() => navigateDay('prev')}
            className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors active:scale-95"
          >
            <ChevronLeft className="w-5 h-5 text-muted-foreground" />
          </button>
          
          <div className="text-center flex-1 px-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedDate.toISOString()}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <p className="text-xs text-muted-foreground font-body uppercase tracking-wider">
                  Dzień {selectedCycleDay} · {currentPhase.namePl}
                </p>
                <h1 className="text-xl font-display font-semibold">
                  {isTodaySelected ? 'Dziś' : format(selectedDate, 'd MMMM', { locale: pl })}
                </h1>
                {isTransition && (
                  <p className="text-xs text-accent font-body flex items-center justify-center gap-1 mt-0.5">
                    <Sparkles className="w-3 h-3" />
                    Dzień przejścia
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <button 
            onClick={() => navigateDay('next')}
            disabled={isFuture}
            className={cn(
              "w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center transition-colors active:scale-95",
              isFuture ? "opacity-30" : "hover:bg-muted"
            )}
          >
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </button>
        </motion.div>

        {/* Quick date indicator dots */}
        <div className="flex justify-center gap-1.5 mt-3">
          {[-2, -1, 0, 1, 2].map((offset) => {
            const date = addDays(selectedDate, offset);
            const dateStr = format(date, 'yyyy-MM-dd');
            const hasEntry = allEntries?.some(e => e.entry_date === dateStr);
            const isSelected = offset === 0;
            const isCurrentDay = isToday(date);
            
            return (
              <button
                key={offset}
                onClick={() => setSelectedDate(date)}
                disabled={date > new Date()}
                className={cn(
                  "w-2 h-2 rounded-full transition-all duration-200",
                  isSelected 
                    ? "w-6 bg-primary" 
                    : hasEntry 
                      ? "bg-accent/60" 
                      : "bg-muted",
                  isCurrentDay && !isSelected && "ring-1 ring-primary/50"
                )}
              />
            );
          })}
        </div>
      </header>

      {/* Tabs for journal sections */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-muted/30 rounded-2xl p-1">
          <TabsTrigger 
            value="thoughts" 
            className="rounded-xl text-xs font-body data-[state=active]:bg-background data-[state=active]:shadow-sm flex items-center gap-1.5"
          >
            <Feather className="w-3.5 h-3.5" />
            Myśli
          </TabsTrigger>
          <TabsTrigger 
            value="dreams" 
            className="rounded-xl text-xs font-body data-[state=active]:bg-background data-[state=active]:shadow-sm flex items-center gap-1.5"
          >
            <Moon className="w-3.5 h-3.5" />
            Sny
          </TabsTrigger>
        </TabsList>

        {/* Thoughts Tab */}
        <TabsContent value="thoughts" className="space-y-4 mt-4">
          <section className="space-y-3">
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Feather className="w-4 h-4" />
              Twoje przemyślenia
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Co dziś czujesz? Co przychodzi Ci na myśl? Zapisz swoje refleksje..."
              className="min-h-[200px] bg-muted/30 border-muted/50 font-body text-sm resize-none"
            />
            <p className="text-xs text-muted-foreground/60 text-right">
              Twój prywatny dziennik myśli
            </p>
          </section>

          {/* Entry summary if viewing past day with data */}
          {currentEntry && !isTodaySelected && (
            <div className="p-4 rounded-2xl bg-muted/20 space-y-2">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Podsumowanie dnia
              </p>
              <div className="flex flex-wrap gap-2">
                {currentEntry.emotions?.map((emotionId) => {
                  const emotion = EMOTIONS.find(e => e.id === emotionId);
                  return emotion ? (
                    <span key={emotionId} className="text-sm">{emotion.emoji}</span>
                  ) : null;
                })}
                <span className="text-sm">
                  {(currentEntry.energy_level || 5) <= 3 ? '🌙' : (currentEntry.energy_level || 5) <= 6 ? '☀️' : '🔥'}
                </span>
              </div>
            </div>
          )}
        </TabsContent>

        {/* Dreams Tab */}
        <TabsContent value="dreams" className="space-y-4 mt-4">
          <section className="space-y-3">
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Moon className="w-4 h-4" />
              Dziennik snów
            </label>
            <Textarea
              value={dreams}
              onChange={(e) => setDreams(e.target.value)}
              placeholder="Opisz swoje sny... Co pamiętasz? Jakie emocje towarzyszyły? Jakie symbole się pojawiły?"
              className="min-h-[200px] bg-muted/30 border-muted/50 font-body text-sm resize-none"
            />
            <p className="text-xs text-muted-foreground/60 text-right">
              Sny mogą ukazywać ukryte aspekty Twojej psychiki
            </p>
          </section>

          {/* Dream tips based on phase */}
          <div className="p-4 rounded-2xl bg-accent/10 border border-accent/20">
            <p className="text-xs font-medium text-accent mb-2">✨ Wskazówka dla fazy {currentPhase.namePl}</p>
            <p className="text-xs text-muted-foreground font-body leading-relaxed">
              {currentPhase.id === 'rest' && 'W fazie menstruacji sny często są bardziej intensywne i symboliczne. Zwróć uwagę na motywy wody, ciemności i transformacji.'}
              {currentPhase.id === 'bloom' && 'W fazie folikularnej sny mogą przynosić nowe pomysły i inspiracje. Szukaj motywów wzrostu, światła i początków.'}
              {currentPhase.id === 'abundance' && 'Podczas owulacji sny często są żywe i pełne energii. Mogą pojawiać się motywy połączenia, kreatywności i ekspresji.'}
              {currentPhase.id === 'integration' && 'W fazie lutealnej sny mogą być bardziej introspektywne. Zwróć uwagę na nierozwiązane kwestie i emocje.'}
            </p>
          </div>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="pt-2">
        <Button
          onClick={handleSave}
          disabled={isSaving || isFuture}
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
                Zapisano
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
                {currentEntry ? 'Aktualizuj wpis' : 'Zapisz wpis'}
              </motion.div>
            )}
          </AnimatePresence>
        </Button>
      </div>
    </div>
  );
}
