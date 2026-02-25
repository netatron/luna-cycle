import { useState, useMemo } from 'react';
import { useJournalEntries, useTodayEntry } from '@/hooks/useJournal';
import { useProfile } from '@/hooks/useProfile';
import { useCycleDetection } from '@/hooks/useCycleDetection';
import { useCycles } from '@/hooks/useCycles';
import { EnergyChart, EmotionChart } from '@/components/charts/CycleCharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { getCurrentCycleDay, getPhaseForDay, PHASES, EMOTIONS, getCycleConfig, buildPhases } from '@/lib/cycle-utils';
import { TrendingUp, Heart, Sparkles, MessageCircle, ChevronLeft, Brain, Calendar, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { format, addDays } from 'date-fns';
import { pl } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';

export default function Insights() {
  const { data: entries = [], isLoading } = useJournalEntries();
  const { data: profile } = useProfile();
  const { data: todayEntry } = useTodayEntry();
  const { data: cycles = [] } = useCycles();
  const { getIntelligentCycleState, cyclePattern, historicalPatterns } = useCycleDetection();
  const [selectedEmotions, setSelectedEmotions] = useState(['tired', 'anxious', 'energetic', 'peaceful']);

  const cycleConfig = useMemo(() => getCycleConfig(profile), [profile]);
  const { cycleLength, cycleIsEstimated } = cycleConfig;

  const cycleDay = useMemo(() => {
    if (!profile?.current_cycle_start) return 1;
    return getCurrentCycleDay(profile.current_cycle_start, cycleLength);
  }, [profile?.current_cycle_start, cycleLength]);

  const currentPhase = getPhaseForDay(cycleDay, cycleLength);
  const phases = useMemo(() => buildPhases(cycleLength), [cycleLength]);

  // Get intelligent state
  const intelligentState = useMemo(() => {
    return getIntelligentCycleState(cycleDay, todayEntry || null, null);
  }, [cycleDay, todayEntry, getIntelligentCycleState]);

  // Calculate phase predictions
  const phasePredictions = useMemo(() => {
    if (!profile?.current_cycle_start) return [];
    
    const cycleStart = new Date(profile.current_cycle_start);
    
    return phases.map(phase => {
      const startDay = phase.days[0];
      const endDay = phase.days[1];
      const phaseStartDate = addDays(cycleStart, startDay - 1);
      const phaseEndDate = addDays(cycleStart, endDay - 1);
      const isCurrentPhase = cycleDay >= startDay && cycleDay <= endDay;
      const isPast = cycleDay > endDay;
      const daysUntilStart = startDay - cycleDay;
      const daysRemaining = endDay - cycleDay + 1;
      
      return {
        phase,
        startDate: phaseStartDate,
        endDate: phaseEndDate,
        isCurrentPhase,
        isPast,
        daysUntilStart: isCurrentPhase ? 0 : daysUntilStart,
        daysRemaining: isCurrentPhase ? daysRemaining : endDay - startDay + 1,
      };
    });
  }, [profile?.current_cycle_start, cycleDay, cycleLength, phases]);

  // Calculate phase averages
  const phaseStats = useMemo(() => {
    const stats: Record<string, { count: number; energySum: number; emotions: Record<string, number> }> = {};
    
    PHASES.forEach(phase => {
      stats[phase.id] = { count: 0, energySum: 0, emotions: {} };
    });

    entries.forEach(entry => {
      if (entry.phase && entry.energy_level) {
        stats[entry.phase].count++;
        stats[entry.phase].energySum += entry.energy_level;
        entry.emotions?.forEach(emotion => {
          stats[entry.phase].emotions[emotion] = (stats[entry.phase].emotions[emotion] || 0) + 1;
        });
      }
    });

    return PHASES.map(phase => {
      const stat = stats[phase.id];
      const avgEnergy = stat.count > 0 ? Math.round(stat.energySum / stat.count * 10) / 10 : null;
      const topEmotions = Object.entries(stat.emotions)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([id]) => EMOTIONS.find(e => e.id === id))
        .filter(Boolean);

      return {
        phase,
        avgEnergy,
        topEmotions,
        entryCount: stat.count,
      };
    });
  }, [entries]);

  const toggleEmotionFilter = (emotionId: string) => {
    setSelectedEmotions(prev => {
      if (prev.includes(emotionId)) {
        return prev.filter(e => e !== emotionId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), emotionId];
      }
      return [...prev, emotionId];
    });
  };

  // Phase color mapping
  const phaseColorClass = (phaseId: string) => {
    switch (phaseId) {
      case 'rest': return 'bg-phase-rest/20 border-phase-rest/40 text-phase-rest';
      case 'bloom': return 'bg-phase-bloom/20 border-phase-bloom/40 text-phase-bloom';
      case 'abundance': return 'bg-phase-abundance/20 border-phase-abundance/40 text-phase-abundance';
      case 'integration': return 'bg-phase-integration/20 border-phase-integration/40 text-phase-integration';
      default: return 'bg-muted';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-gradient-sacred animate-breathe" />
      </div>
    );
  }

  const hasEnoughData = entries.length >= 3;

  return (
    <div className="min-h-screen p-4 space-y-5 pb-24">
      {/* Header */}
      <header className="flex items-center gap-3 pt-2">
        <Link 
          to="/home"
          className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors active:scale-95"
        >
          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
        </Link>
        <div className="flex-1">
          <p className="text-xs text-muted-foreground font-body">
            Faza {currentPhase.namePl} · Dzień {cycleDay}
          </p>
          <h1 className="text-xl font-display font-semibold">
            Twoje wzorce
          </h1>
        </div>
        <div className="w-10 h-10 rounded-full bg-gradient-sacred flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-primary-foreground" />
        </div>
      </header>

      {!hasEnoughData ? (
        <Card className="bg-muted/30 border-muted">
          <CardContent className="p-6 text-center space-y-4">
            <div className="text-4xl">📊</div>
            <div>
              <p className="font-body font-medium">Za mało danych</p>
              <p className="text-sm text-muted-foreground mt-1">
                Potrzeba kilku check-inów, żeby zobaczyć wzorce.
              </p>
            </div>
            <Link to="/journal">
              <Button variant="outline" className="mt-2">
                Zrób check-in
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="patterns" className="w-full">
          <TabsList className="w-full grid grid-cols-3 h-auto p-1 bg-muted/50">
            <TabsTrigger 
              value="patterns" 
              className="text-xs py-2 data-[state=active]:bg-card data-[state=active]:shadow-sm"
            >
              <Brain className="w-3.5 h-3.5 mr-1.5" />
              Algorytm
            </TabsTrigger>
            <TabsTrigger 
              value="energy" 
              className="text-xs py-2 data-[state=active]:bg-card data-[state=active]:shadow-sm"
            >
              <TrendingUp className="w-3.5 h-3.5 mr-1.5" />
              Energia
            </TabsTrigger>
            <TabsTrigger 
              value="emotions" 
              className="text-xs py-2 data-[state=active]:bg-card data-[state=active]:shadow-sm"
            >
              <Heart className="w-3.5 h-3.5 mr-1.5" />
              Emocje
            </TabsTrigger>
          </TabsList>

          {/* Algorithm & Predictions Tab */}
          <TabsContent value="patterns" className="mt-4 space-y-4">
            {/* Historical Pattern Summary - Always visible */}
            <Card className="bg-muted/30 border-muted">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  Twoje wzorce z historii
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-lg font-display font-semibold">
                      {entries.length}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Zapisanych dni</p>
                  </div>
                  <div>
                    <p className="text-lg font-display font-semibold">
                      {cycles.length}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Zapisanych cykli</p>
                  </div>
                </div>

                {/* Historical phase stats - from all entries */}
                {historicalPatterns && historicalPatterns.size > 0 && (
                  <div className="space-y-2 pt-2 border-t border-muted">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                      Średnia energia wg fazy (z całej historii)
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {(['rest', 'bloom', 'abundance', 'integration'] as const).map(phase => {
                        const signature = historicalPatterns.get(phase);
                        const phaseInfo = PHASES.find(p => p.id === phase);
                        return (
                          <div 
                            key={phase} 
                            className={cn(
                              "p-2 rounded-lg text-center",
                              phaseColorClass(phase)
                            )}
                          >
                            <span className="text-base">{phaseInfo?.emoji}</span>
                            <p className="text-sm font-semibold mt-0.5">
                              {signature ? signature.energy.avg.toFixed(1) : '—'}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Common emotions across all history */}
                {phaseStats.some(ps => ps.topEmotions.length > 0) && (
                  <div className="space-y-2 pt-2 border-t border-muted">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                      Najczęstsze emocje wg fazy
                    </p>
                    <div className="space-y-1.5">
                      {phaseStats.map(({ phase, topEmotions }) => (
                        <div key={phase.id} className="flex items-center gap-2">
                          <span className="text-base w-6">{phase.emoji}</span>
                          <span className="text-xs text-muted-foreground w-16">{phase.namePl}</span>
                          <div className="flex gap-1">
                            {topEmotions.length > 0 ? (
                              topEmotions.map((emotion: any) => (
                                <span key={emotion.id} className="text-base" title={emotion.name}>
                                  {emotion.emoji}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-muted-foreground">brak danych</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Current State - What's happening now */}
            <Card className="bg-gradient-to-br from-primary/5 to-accent/10 border-primary/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
                  <Brain className="w-4 h-4 text-primary" />
                  Co teraz mówi algorytm
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {intelligentState?.phaseEstimate ? (
                  <>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "w-3 h-3 rounded-full",
                          intelligentState.phaseEstimate.phase === 'rest' && "bg-phase-rest",
                          intelligentState.phaseEstimate.phase === 'bloom' && "bg-phase-bloom",
                          intelligentState.phaseEstimate.phase === 'abundance' && "bg-phase-abundance",
                          intelligentState.phaseEstimate.phase === 'integration' && "bg-phase-integration"
                        )} />
                        <span className="font-medium text-sm">
                          {intelligentState.phaseEstimate.phase === 'rest' ? 'Faza Odpoczynku' :
                           intelligentState.phaseEstimate.phase === 'bloom' ? 'Faza Rozkwitu' :
                           intelligentState.phaseEstimate.phase === 'abundance' ? 'Faza Pełni' : 'Faza Integracji'}
                        </span>
                      </div>
                      <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full font-medium">
                        {Math.round(intelligentState.phaseEstimate.confidence * 100)}% pewności
                      </span>
                    </div>

                    {/* Signals detected */}
                    {intelligentState.phaseEstimate.signals.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                          Wykryte sygnały
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {intelligentState.phaseEstimate.signals.slice(0, 5).map((signal, idx) => (
                            <span 
                              key={idx}
                              className="text-[10px] px-2 py-1 rounded-full bg-muted/50 text-muted-foreground"
                            >
                              {signal.type === 'bleeding' && '🩸'}
                              {signal.type === 'mucus' && '💧'}
                              {signal.type === 'energy' && '⚡'}
                              {signal.type === 'mood' && '😊'}
                              {signal.type === 'symptom' && '🩹'}
                              {signal.type === 'pattern' && '📊'}
                              {' '}{signal.value}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Alternative phase suggestion */}
                    {intelligentState.phaseEstimate.alternativePhase && (
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-accent/10 border border-accent/20">
                        <AlertCircle className="w-4 h-4 text-accent flex-shrink-0" />
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">Możliwe przejście</span> do fazy{' '}
                          {intelligentState.phaseEstimate.alternativePhase === 'rest' ? 'Odpoczynku' :
                           intelligentState.phaseEstimate.alternativePhase === 'bloom' ? 'Rozkwitu' :
                           intelligentState.phaseEstimate.alternativePhase === 'abundance' ? 'Pełni' : 'Integracji'}
                          {' '}({Math.round((intelligentState.phaseEstimate.alternativeConfidence || 0) * 100)}%)
                        </p>
                      </div>
                    )}

                    {/* Days until transition */}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {intelligentState.phaseEstimate.daysUntilTransition === 1 
                          ? 'Jutro przejście do kolejnej fazy' 
                          : `${intelligentState.phaseEstimate.daysUntilTransition} dni do kolejnej fazy`}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Brak wystarczających danych. Uzupełnij dzisiejszy check-in.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Next Period Prediction */}
            {intelligentState?.nextPeriodPrediction && (
              <Card className="bg-card/50 border-muted">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-medium flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Predykcja miesiączki
                    </p>
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-medium",
                      intelligentState.nextPeriodPrediction.confidence >= 0.7 && "bg-green-500/20 text-green-600",
                      intelligentState.nextPeriodPrediction.confidence >= 0.4 && intelligentState.nextPeriodPrediction.confidence < 0.7 && "bg-yellow-500/20 text-yellow-600",
                      intelligentState.nextPeriodPrediction.confidence < 0.4 && "bg-red-500/20 text-red-600"
                    )}>
                      {intelligentState.nextPeriodPrediction.confidence >= 0.7 ? 'Wysoka pewność' :
                       intelligentState.nextPeriodPrediction.confidence >= 0.4 ? 'Średnia pewność' : 'Niska pewność'}
                    </span>
                  </div>
                  <p className="text-lg font-display font-semibold">
                    {format(intelligentState.nextPeriodPrediction.predictedDate, 'd MMMM', { locale: pl })}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Za około {intelligentState.nextPeriodPrediction.daysUntil} dni
                    {cyclePattern && cyclePattern.standardDeviation > 0 && (
                      <span className="ml-1">(±{Math.round(cyclePattern.standardDeviation)} dni)</span>
                    )}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Phase Timeline */}
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                Harmonogram faz
              </p>
              <div className="space-y-2">
                {phasePredictions.map(({ phase, startDate, endDate, isCurrentPhase, isPast, daysUntilStart, daysRemaining }) => (
                  <motion.div
                    key={phase.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={cn(
                      "p-3 rounded-xl border transition-all",
                      isCurrentPhase && "ring-2 ring-primary/30",
                      isPast && "opacity-50",
                      phaseColorClass(phase.id)
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {isCurrentPhase && <CheckCircle2 className="w-4 h-4 text-primary" />}
                        <span className="font-medium text-sm">{phase.namePl}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium">
                          {format(startDate, 'd MMM', { locale: pl })} - {format(endDate, 'd MMM', { locale: pl })}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {isCurrentPhase 
                            ? `Pozostało ${daysRemaining} dni` 
                            : isPast 
                              ? 'Zakończona'
                              : `Za ${daysUntilStart} dni`}
                        </p>
                      </div>
                    </div>
                    {isCurrentPhase && (
                      <div className="mt-2 flex gap-1.5 flex-wrap">
                        {phase.qualities.slice(0, 3).map((quality) => (
                          <span 
                            key={quality}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-background/50"
                          >
                            {quality}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Cycle Stats */}
            {cyclePattern && (
              <Card className="bg-muted/30 border-muted">
                <CardContent className="p-4 space-y-2">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                    Statystyki cyklu (obliczone z całej historii)
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-lg font-display font-semibold">
                        {cyclePattern.averageLength} dni
                      </p>
                      <p className="text-[10px] text-muted-foreground">Średnia długość cyklu</p>
                    </div>
                    <div>
                      <p className="text-lg font-display font-semibold">
                        {cycles.filter(c => c.length).length}
                      </p>
                      <p className="text-[10px] text-muted-foreground">Ukończonych cykli</p>
                    </div>
                    <div>
                      <p className="text-lg font-display font-semibold">
                        {Math.round((cyclePattern.confidence || 0) * 100)}%
                      </p>
                      <p className="text-[10px] text-muted-foreground">Pewność predykcji</p>
                    </div>
                    <div>
                      <p className="text-lg font-display font-semibold">
                        ±{Math.round(cyclePattern.standardDeviation || 0)} dni
                      </p>
                      <p className="text-[10px] text-muted-foreground">Zmienność</p>
                    </div>
                  </div>
                  
                  {/* Cycle length history */}
                  {cycles.filter(c => c.length).length > 0 && (
                    <div className="pt-3 border-t border-muted space-y-2">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                        Historia długości cykli
                      </p>
                      <div className="flex gap-1 items-end h-12">
                        {cycles
                          .filter(c => c.length)
                          .slice(0, 8)
                          .reverse()
                          .map((cycle, idx) => {
                            const height = ((cycle.length! - 20) / 20) * 100; // Normalize 21-40 to 0-100%
                            return (
                              <div 
                                key={cycle.id}
                                className="flex-1 flex flex-col items-center gap-1"
                              >
                                <div 
                                  className={cn(
                                    "w-full rounded-t transition-all",
                                    idx === cycles.filter(c => c.length).length - 1 
                                      ? "bg-primary" 
                                      : "bg-primary/40"
                                  )}
                                  style={{ height: `${Math.max(20, height)}%` }}
                                />
                                <span className="text-[8px] text-muted-foreground">
                                  {cycle.length}d
                                </span>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="energy" className="mt-4 space-y-4">
            <Card className="bg-card/50 backdrop-blur-sm border-muted">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
                  Energia w cyklu
                </CardTitle>
              </CardHeader>
              <CardContent>
                <EnergyChart />
              </CardContent>
            </Card>

            {/* Phase averages */}
            <div className="grid grid-cols-2 gap-2">
              {phaseStats.map(({ phase, avgEnergy, entryCount }) => (
                <Card 
                  key={phase.id} 
                  className={cn(
                    "bg-card/30 border-muted",
                    phase.id === currentPhase.id && "ring-1 ring-primary/30"
                  )}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-base">{phase.emoji}</span>
                      <span className="text-xs font-medium">{phase.namePl}</span>
                    </div>
                    {avgEnergy !== null ? (
                      <p className="text-lg font-display font-semibold">
                        {avgEnergy}<span className="text-xs text-muted-foreground">/10</span>
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">Brak danych</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="emotions" className="mt-4 space-y-4">
            {/* Emotion filter */}
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-body">
                Wybierz emocje do śledzenia (max 4):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {EMOTIONS.map(emotion => (
                  <button
                    key={emotion.id}
                    onClick={() => toggleEmotionFilter(emotion.id)}
                    className={cn(
                      "px-2 py-1 rounded-full text-xs transition-all",
                      selectedEmotions.includes(emotion.id)
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted/50 text-muted-foreground"
                    )}
                  >
                    {emotion.emoji}
                  </button>
                ))}
              </div>
            </div>

            <Card className="bg-card/50 backdrop-blur-sm border-muted">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-body font-medium">
                  Emocje w cyklu
                </CardTitle>
              </CardHeader>
              <CardContent>
                <EmotionChart selectedEmotions={selectedEmotions} />
              </CardContent>
            </Card>

            {/* Top emotions per phase */}
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-body uppercase tracking-wider">
                Najczęstsze emocje per faza
              </p>
              {phaseStats.map(({ phase, topEmotions }) => (
                <div key={phase.id} className="flex items-center gap-2 text-sm">
                  <span className="w-5">{phase.emoji}</span>
                  <span className="text-xs text-muted-foreground w-20">{phase.namePl}</span>
                  <div className="flex gap-1">
                    {topEmotions.length > 0 ? (
                      topEmotions.map((emotion: any) => (
                        <span key={emotion.id} className="text-base" title={emotion.name}>
                          {emotion.emoji}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      )}

      {/* Talk to Luna about patterns */}
      {hasEnoughData && (
        <Link to="/chat">
          <Card className="bg-gradient-to-br from-primary/5 to-secondary/10 border-primary/20 hover:border-primary/40 transition-colors">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-sacred flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="flex-1">
                <p className="font-body font-medium text-sm">
                  Porozmawiaj o wzorcach
                </p>
                <p className="text-xs text-muted-foreground">
                  Twoja towarzyszka widzi Twoje wzorce i może o nich opowiedzieć
                </p>
              </div>
              <Sparkles className="w-4 h-4 text-accent" />
            </CardContent>
          </Card>
        </Link>
      )}
    </div>
  );
}
