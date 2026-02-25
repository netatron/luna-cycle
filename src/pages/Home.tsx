import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProfile } from '@/hooks/useProfile';
import { useTodayEntry } from '@/hooks/useJournal';
import { useCycleDetection } from '@/hooks/useCycleDetection';
import { CycleWheel } from '@/components/ui/CycleWheel';
import { TransitionModal } from '@/components/ui/TransitionModal';
import { Button } from '@/components/ui/button';
import { RitualCard, RitualCardContent } from '@/components/ui/RitualCard';
import { PatternBackground, GoldAccent } from '@/components/ui/PatternBackground';
import { Phase } from '@/lib/cycle-utils';
import { PhaseInfoDialog } from '@/components/ui/PhaseInfoDialog';
import { getCurrentCycleDay, getPhaseForDay, getRandomAffirmation, getCycleConfig, getTransitionInfo, formatDaysUntilNextPhase, getNextPhase } from '@/lib/cycle-utils';
import { MessageCircle, Sparkles, BookOpen, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function Home() {
  const { data: profile, isLoading } = useProfile();
  const { data: todayEntry } = useTodayEntry();
  const { getIntelligentCycleState, cyclePattern } = useCycleDetection();
  const navigate = useNavigate();
  
  // Transition modal state
  const [showTransitionModal, setShowTransitionModal] = useState(false);

  // Use adaptive cycle config
  const cycleConfig = useMemo(() => getCycleConfig(profile), [profile]);
  const { cycleLength, cycleIsEstimated } = cycleConfig;

  const cycleDay = useMemo(() => {
    if (!profile?.current_cycle_start) return null;
    return getCurrentCycleDay(profile.current_cycle_start, cycleLength);
  }, [profile?.current_cycle_start, cycleLength]);

  const currentPhase = useMemo(() => cycleDay ? getPhaseForDay(cycleDay, cycleLength) : null, [cycleDay, cycleLength]);
  const affirmation = useMemo(() => currentPhase ? getRandomAffirmation(currentPhase.id, cycleLength) : '', [currentPhase?.id, cycleLength]);
  
  // Get intelligent cycle state
  const intelligentState = useMemo(() => {
    if (!cycleDay) return null;
    return getIntelligentCycleState(cycleDay, todayEntry, null);
  }, [cycleDay, todayEntry, getIntelligentCycleState]);
  
  // Get a random reflection question for the current phase
  const reflectionQuestion = useMemo(() => {
    if (!currentPhase?.reflectionQuestions?.length) return null;
    const randomIndex = Math.floor(Math.random() * currentPhase.reflectionQuestions.length);
    return currentPhase.reflectionQuestions[randomIndex];
  }, [currentPhase?.id]);
  
  const transitionInfo = useMemo(() => 
    cycleDay ? getTransitionInfo(cycleDay, cycleLength) : null, 
    [cycleDay, cycleLength]
  );
  const isTransition = transitionInfo?.isTransition ?? false;
  const daysUntilNext = transitionInfo?.daysUntilTransition ?? 0;
  
  // Confidence indicator
  const confidencePercent = useMemo(() => {
    return intelligentState?.phaseEstimate?.confidence 
      ? Math.round(intelligentState.phaseEstimate.confidence * 100) 
      : null;
  }, [intelligentState]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Dzień dobry';
    if (hour < 18) return 'Miłego popołudnia';
    return 'Dobry wieczór';
  }, []);

  if (isLoading || cycleDay === null || !currentPhase) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-16 h-16 rounded-full bg-gradient-ritual animate-breathe" />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <PatternBackground phase={currentPhase?.id as Phase} />
      
      <div className={cn(
        "relative z-10 p-4 md:p-6 space-y-6 pb-24",
        isTransition && "bg-gradient-to-b from-transparent to-accent/5"
      )}>
        {/* Header */}
        <header className="text-center pt-4 space-y-2">
          <p className="text-muted-foreground font-body text-sm tracking-wide uppercase mb-1">
            {greeting}
          </p>
          <h1 className="text-3xl font-display font-semibold text-foreground tracking-tight">
            {profile?.display_name || 'Kobieto'}
          </h1>
        </header>

        {/* Cycle Wheel - Central Element with algorithm-driven colors */}
        <section className="flex flex-col items-center py-2">
          <div className="relative">
            {/* Decorative ring */}
            <div className="absolute inset-0 -m-4 rounded-full border border-dashed border-accent/20" />
            <CycleWheel 
              currentDay={cycleDay} 
              cycleLength={cycleLength}
              size="md" 
              intelligentPhase={intelligentState?.phaseEstimate}
            />
          </div>
          
          {/* Days until next phase */}
          <div className="mt-6 text-center">
            {isTransition && transitionInfo ? (
              <button 
                onClick={() => setShowTransitionModal(true)}
                className="text-sm text-accent font-body flex items-center justify-center gap-2 hover:underline transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{formatDaysUntilNextPhase(daysUntilNext, cycleIsEstimated)}</span>
                <span className="px-2 py-0.5 rounded-full bg-accent/15 text-[10px] uppercase tracking-wide font-medium">
                  Przejście
                </span>
              </button>
            ) : (
              <p className="text-sm text-muted-foreground font-body">
                {formatDaysUntilNextPhase(daysUntilNext, cycleIsEstimated)}
              </p>
            )}
          </div>
        </section>

        {/* Main Action - Check-in */}
        <div className="space-y-3">
          <Link to="/checkin" className="block">
            <div className="w-full py-4 px-5 bg-gradient-ritual hover:opacity-90 rounded-2xl flex items-center gap-4 text-primary-foreground shadow-ritual transition-all">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <p className="font-body text-base font-medium">
                  {todayEntry ? '✓ Zapisałaś już dziś' : 'Jak się dziś czujesz?'}
                </p>
                <p className="text-sm opacity-80">
                  {todayEntry ? 'Dotknij, aby wrócić do zapisu' : 'Daj sobie chwilę na obserwację'}
                </p>
              </div>
            </div>
          </Link>
        </div>

        {/* Archetype Description */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPhase.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4 }}
          >
            <RitualCard variant="accent" pattern="corner">
              <RitualCardContent className="p-5">
                <div className="flex items-start gap-3 mb-3">
                  <GoldAccent className="w-8 h-8 flex-shrink-0 mt-1" />
                  <p className="text-sm font-body text-foreground/85 leading-relaxed italic">
                    {currentPhase.archetypeDescription}
                  </p>
                </div>
                
                {/* Phase Qualities */}
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {currentPhase.qualities.map((quality) => (
                    <span
                      key={quality}
                      className="px-2.5 py-1 rounded-full text-xs font-body bg-background/60 text-muted-foreground border border-border/50"
                    >
                      {quality}
                    </span>
                  ))}
                </div>
                
                {/* Read more about phase */}
                <div className="mt-4 pt-3 border-t border-border/30">
                  <PhaseInfoDialog 
                    phase={currentPhase.id}
                    trigger={
                      <button className="w-full flex items-center justify-center py-2.5 rounded-xl bg-accent/10 hover:bg-accent/20 transition-colors text-sm font-body text-accent hover:text-accent font-medium">
                        Poznaj więcej o tej fazie
                      </button>
                    }
                  />
                </div>
                
                {/* Intelligent algorithm confidence indicator */}
                {confidencePercent && cyclePattern && (
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <TrendingUp className="w-3 h-3" />
                      Pewność algorytmu: {confidencePercent}%
                    </span>
                    {cyclePattern.standardDeviation > 0 && (
                      <span>±{Math.round(cyclePattern.standardDeviation)} dni</span>
                    )}
                  </div>
                )}
              </RitualCardContent>
            </RitualCard>
          </motion.div>
        </AnimatePresence>

        {/* Reflection Question */}
        {reflectionQuestion && (
          <RitualCard variant="bordered" pattern="none">
            <RitualCardContent className="p-4">
              <p className="text-[10px] uppercase tracking-widest text-accent font-body mb-2 flex items-center gap-1.5 font-semibold">
                <Sparkles className="w-3 h-3" />
                Pytanie na dziś
              </p>
              <p className="text-base font-display text-foreground/90 leading-relaxed">
                {reflectionQuestion}
              </p>
            </RitualCardContent>
          </RitualCard>
        )}

        {/* Daily Affirmation */}
        <RitualCard variant="elevated" pattern="corner">
          <RitualCardContent className="p-4">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-body mb-2 font-semibold">
              Afirmacja
            </p>
            <p className="text-base font-display italic text-foreground/90 leading-relaxed">
              "{affirmation}"
            </p>
          </RitualCardContent>
        </RitualCard>

        {/* Transition Modal */}
        {currentPhase && transitionInfo && (
          <TransitionModal
            open={showTransitionModal}
            onOpenChange={setShowTransitionModal}
            fromPhase={currentPhase.id}
            toPhase={getNextPhase(currentPhase.id)}
            cycleDay={cycleDay ?? undefined}
            cycleLength={cycleLength}
          />
        )}
      </div>
    </div>
  );
}
