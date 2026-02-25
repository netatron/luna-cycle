import { useMemo, useState } from 'react';
import { useProfile } from '@/hooks/useProfile';
import { useJournalEntries } from '@/hooks/useJournal';
import { CycleWheel } from '@/components/ui/CycleWheel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getCurrentCycleDay, getPhaseForDay, PHASES, formatDatePl } from '@/lib/cycle-utils';
import { cn } from '@/lib/utils';
import { Calendar, Sparkles } from 'lucide-react';

export default function Wheel() {
  const { data: profile } = useProfile();
  const { data: entries } = useJournalEntries();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const cycleDay = useMemo(() => {
    if (!profile?.current_cycle_start) return 1;
    return getCurrentCycleDay(profile.current_cycle_start);
  }, [profile?.current_cycle_start]);

  const displayDay = selectedDay ?? cycleDay;
  const currentPhase = getPhaseForDay(displayDay);

  const cycleStartDate = useMemo(() => {
    if (!profile?.current_cycle_start) return new Date();
    return new Date(profile.current_cycle_start);
  }, [profile?.current_cycle_start]);

  return (
    <div className="min-h-screen p-4 md:p-6 space-y-6">
      {/* Header */}
      <header className="text-center pt-4 space-y-2">
        <div className="flex items-center justify-center gap-2 text-muted-foreground">
          <Calendar className="w-4 h-4" />
          <span className="font-body text-sm">
            Cykl od {formatDatePl(cycleStartDate)}
          </span>
        </div>
        <h1 className="text-2xl font-display font-bold">
          Koło Cyklu
        </h1>
      </header>

      {/* Interactive Wheel */}
      <section className="flex flex-col items-center py-6">
        <CycleWheel 
          currentDay={displayDay} 
          size="lg" 
          interactive 
          onDayClick={(day) => setSelectedDay(day === selectedDay ? null : day)}
        />
        
        {selectedDay && selectedDay !== cycleDay && (
          <button
            onClick={() => setSelectedDay(null)}
            className="mt-4 text-sm text-muted-foreground font-body hover:text-primary transition-colors"
          >
            Wróć do dzisiejszego dnia
          </button>
        )}
      </section>

      {/* Phase Details */}
      <Card className={cn(
        'border-0 shadow-sacred',
        `bg-${currentPhase.color}/5`
      )}>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-3 font-display">
            <span className="text-2xl">{currentPhase.emoji}</span>
            <div>
              <p className={`text-xl text-${currentPhase.color}`}>
                {currentPhase.namePl}
              </p>
              <p className="text-sm text-muted-foreground font-body font-normal">
                Dni {currentPhase.days[0]}-{currentPhase.days[1]}
              </p>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-body mb-2">
              Jakości tej fazy
            </p>
            <div className="flex flex-wrap gap-2">
              {currentPhase.qualities.map((quality) => (
                <span
                  key={quality}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-sm font-body',
                    `bg-${currentPhase.color}/20 text-${currentPhase.color}`
                  )}
                >
                  {quality}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-body mb-2 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Afirmacje
            </p>
            <div className="space-y-2">
              {currentPhase.affirmations.map((affirmation, index) => (
                <p 
                  key={index} 
                  className="text-sm font-display italic text-foreground/80 pl-4 border-l-2 border-accent/30"
                >
                  "{affirmation}"
                </p>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* All Phases Overview */}
      <section className="space-y-3">
        <h2 className="text-lg font-display font-semibold">
          Wszystkie fazy
        </h2>
        <div className="grid gap-3">
          {PHASES.map((phase) => (
            <button
              key={phase.id}
              onClick={() => setSelectedDay(phase.days[0])}
              className={cn(
                'p-4 rounded-xl border-2 text-left transition-all duration-300',
                displayDay >= phase.days[0] && displayDay <= phase.days[1]
                  ? `border-${phase.color} bg-${phase.color}/10 shadow-sacred`
                  : 'border-muted bg-card/50 hover:border-primary/30'
              )}
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{phase.emoji}</span>
                <div className="flex-1">
                  <p className={cn(
                    'font-body font-semibold',
                    displayDay >= phase.days[0] && displayDay <= phase.days[1]
                      ? `text-${phase.color}`
                      : 'text-foreground'
                  )}>
                    {phase.namePl}
                  </p>
                  <p className="text-xs text-muted-foreground font-body">
                    Dni {phase.days[0]}-{phase.days[1]}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground font-body">
                    {phase.qualities[0]}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
