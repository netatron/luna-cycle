import { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useProfile } from '@/hooks/useProfile';
import { useJournalEntries, JournalEntry } from '@/hooks/useJournal';
import { getCurrentCycleDay, getPhaseForDay, isTransitionDay, EMOTIONS, buildPhases, BLEEDING_OPTIONS } from '@/lib/cycle-utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, getDay, startOfWeek, endOfWeek } from 'date-fns';
import { pl } from 'date-fns/locale';
import { MessageCircle, ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DayData {
  date: Date;
  entry: JournalEntry | null;
  cycleDay: number | null;
  phase: ReturnType<typeof getPhaseForDay> | null;
}

export default function Rhythm() {
  const { data: profile } = useProfile();
  const { data: entries = [] } = useJournalEntries();
  const navigate = useNavigate();
  
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const today = new Date();
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  
  const daysInMonth = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const dayDataMap = useMemo(() => {
    const map = new Map<string, DayData>();
    
    daysInMonth.forEach(date => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const entry = entries.find(e => e.entry_date === dateStr);
      
      let cycleDay: number | null = null;
      let phase: ReturnType<typeof getPhaseForDay> | null = null;
      
      if (profile?.current_cycle_start) {
        const cycleStart = new Date(profile.current_cycle_start);
        cycleStart.setHours(0, 0, 0, 0);
        const dateNormalized = new Date(date);
        dateNormalized.setHours(0, 0, 0, 0);
        
        // Calculate difference in days
        const daysDiff = Math.floor((dateNormalized.getTime() - cycleStart.getTime()) / (1000 * 60 * 60 * 24));
        const userCycleLength = profile?.cycle_length || 28;
        
        // Proper modulo that handles negative numbers correctly
        // For any date (past or future), calculate which day of the cycle it falls on
        let dayInCycle = daysDiff % userCycleLength;
        if (dayInCycle < 0) {
          dayInCycle += userCycleLength;
        }
        // Convert from 0-indexed to 1-indexed (day 1-28 instead of 0-27)
        cycleDay = dayInCycle + 1;
        
        phase = getPhaseForDay(cycleDay, userCycleLength);
      }
      
      map.set(dateStr, {
        date,
        entry: entry || null,
        cycleDay,
        phase,
      });
    });
    
    return map;
  }, [daysInMonth, entries, profile?.current_cycle_start, profile?.cycle_length]);

  // Build phases dynamically based on user's cycle length
  const phases = useMemo(() => buildPhases(profile?.cycle_length || 28), [profile?.cycle_length]);

  const handleDayClick = (dayData: DayData) => {
    setSelectedDay(dayData);
    setIsDialogOpen(true);
  };

  const handleTalkToCompanion = () => {
    if (!selectedDay) return;
    
    // Close dialog first
    setIsDialogOpen(false);
    
    // Navigate to chat with context
    // Context will be passed via URL state (invisible to user)
    const context = {
      day: format(selectedDay.date, 'd MMMM yyyy', { locale: pl }),
      emotions: selectedDay.entry?.emotions || [],
      energy: selectedDay.entry?.energy_level || null,
      phase: selectedDay.phase?.namePl || null,
      notes: selectedDay.entry?.notes || null,
    };
    
    navigate('/chat', { state: { dayContext: context } });
  };

  // Distinct phase colors - each phase has a unique, readable color
  // Rest = deep red/burgundy, Emergence = green, Expression = blue, Integration = orange
  const getPhaseStyle = (phaseId: string | undefined, isTransition: boolean = false): React.CSSProperties => {
    if (!phaseId) return {};
    
    // Full opacity colors for regular phase days - using correct phase IDs
    // Colors designed to be visible on dark backgrounds
    const colorMap: Record<string, { bg: string; bgLight: string }> = {
      // Rest (days 1-7): deep burgundy/red - warmth, grounding
      'rest': { 
        bg: 'hsla(340, 55%, 30%, 0.85)', 
        bgLight: 'hsla(340, 55%, 40%, 0.55)' 
      },
      // Bloom (days 8-14): green - growth, new beginnings
      'bloom': { 
        bg: 'hsla(145, 50%, 35%, 0.85)', 
        bgLight: 'hsla(145, 50%, 45%, 0.55)' 
      },
      // Abundance (days 15-21): blue - clarity, openness
      'abundance': { 
        bg: 'hsla(215, 60%, 40%, 0.85)', 
        bgLight: 'hsla(215, 60%, 50%, 0.55)' 
      },
      // Integration (days 22-28): orange/terracotta - warmth, reflection
      'integration': { 
        bg: 'hsla(25, 65%, 40%, 0.85)', 
        bgLight: 'hsla(25, 65%, 50%, 0.55)' 
      },
    };
    
    const colors = colorMap[phaseId];
    if (!colors) return {};
    
    return {
      backgroundColor: isTransition ? colors.bgLight : colors.bg,
    };
  };
  
  // Get transition gradient for days between phases - blend of two phase colors
  const getTransitionStyle = (cycleDay: number | null, phaseId: string | undefined): React.CSSProperties => {
    if (!cycleDay || !phaseId) return {};
    const userCycleLength = profile?.cycle_length || 28;
    
    // Normalize day to current cycle
    const normalizedDay = ((cycleDay - 1) % userCycleLength) + 1;
    
    // Get phase boundaries to determine transition days dynamically
    const phaseBoundaries = phases.map(p => p.days[1]);
    
    // Check if this day is the last day of any phase (transition day)
    const isLastDayOfPhase = phaseBoundaries.includes(normalizedDay);
    
    if (!isLastDayOfPhase && normalizedDay !== 1) {
      return {};
    }
    
    // Transition gradients - blend between phases
    const transitionColors: Record<string, { from: string; to: string }> = {
      // Rest → Bloom
      'rest_to_bloom': { 
        from: 'hsla(340, 50%, 30%, 0.45)', 
        to: 'hsla(145, 45%, 35%, 0.45)' 
      },
      // Bloom → Abundance
      'bloom_to_abundance': { 
        from: 'hsla(145, 45%, 35%, 0.45)', 
        to: 'hsla(215, 55%, 40%, 0.45)' 
      },
      // Abundance → Integration
      'abundance_to_integration': { 
        from: 'hsla(215, 55%, 40%, 0.45)', 
        to: 'hsla(25, 60%, 40%, 0.45)' 
      },
      // Integration → Rest
      'integration_to_rest': { 
        from: 'hsla(25, 60%, 40%, 0.45)', 
        to: 'hsla(340, 50%, 30%, 0.45)' 
      },
    };
    
    // Determine which transition based on phase
    const transitionKey = phaseId === 'rest' ? 'integration_to_rest' :
                          phaseId === 'bloom' ? 'rest_to_bloom' :
                          phaseId === 'abundance' ? 'bloom_to_abundance' :
                          'abundance_to_integration';
    
    const transition = transitionColors[transitionKey];
    if (transition && isLastDayOfPhase) {
      return {
        background: `linear-gradient(135deg, ${transition.from} 0%, ${transition.to} 100%)`,
      };
    }
    return {};
  };

  // Legend dot colors - visible, matching phase colors
  const getLegendDotStyle = (phaseId: string): React.CSSProperties => {
    const colorMap: Record<string, string> = {
      'rest': 'hsla(340, 55%, 35%, 1)',
      'bloom': 'hsla(145, 50%, 40%, 1)',
      'abundance': 'hsla(215, 60%, 45%, 1)',
      'integration': 'hsla(25, 65%, 45%, 1)',
    };
    return { backgroundColor: colorMap[phaseId] || 'transparent' };
  };

  const getEmotionEmojis = (emotions: string[] | null | undefined): string[] => {
    if (!emotions || emotions.length === 0) return [];
    return emotions.slice(0, 2).map(id => {
      const emotion = EMOTIONS.find(e => e.id === id);
      return emotion?.emoji || '';
    }).filter(Boolean);
  };

  const getBleedingIndicator = (bleeding: string | null | undefined): string | null => {
    if (!bleeding || bleeding === 'none') return null;
    return bleeding;
  };

  const weekDays = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nie'];

  return (
    <div className="min-h-screen p-4 space-y-6 pb-24">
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
            {format(today, 'MMMM yyyy', { locale: pl })}
          </p>
          <h1 className="text-xl font-display font-semibold">Rytm</h1>
        </div>
      </header>

      {/* Calendar Grid */}
      <Card className="bg-card/50 backdrop-blur-sm border-muted">
        <CardContent className="p-4">
          {/* Week day headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDays.map(day => (
              <div
                key={day}
                className="text-center text-xs text-muted-foreground font-body py-2"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar days */}
          <div className="grid grid-cols-7 gap-1">
            {daysInMonth.map((date, idx) => {
              const dateStr = format(date, 'yyyy-MM-dd');
              const dayData = dayDataMap.get(dateStr);
              if (!dayData) return <div key={idx} />;

              const { entry, phase, date: dayDate, cycleDay: dayCycleDay } = dayData;
              const isCurrentMonth = date >= monthStart && date <= monthEnd;
              const isToday = isSameDay(date, today);
              const emotionEmojis = getEmotionEmojis(entry?.emotions);
              const bleedingIndicator = getBleedingIndicator(entry?.bleeding);
              
              // Check if this is a transition day (days 7, 14, 21, 28, 1)
              const isDayTransition = dayCycleDay ? isTransitionDay(dayCycleDay) : false;
              
              // Always apply phase color - lighter for transition days
              const dayStyle = getPhaseStyle(phase?.id, isDayTransition);
              
              return (
                <button
                  key={dateStr}
                  onClick={() => handleDayClick(dayData)}
                  style={dayStyle}
                  className={cn(
                    'aspect-square rounded-full border border-muted/20 flex flex-col items-center justify-center transition-all relative',
                    'hover:scale-105 hover:shadow-sm',
                    isCurrentMonth ? 'opacity-100' : 'opacity-25',
                    isToday ? 'ring-2 ring-primary/40 ring-offset-1 ring-offset-background' : '',
                  )}
                >
                  <span className={cn(
                    'text-xs font-body',
                    isCurrentMonth ? 'text-foreground/80' : 'text-muted-foreground/50',
                    isToday ? 'font-semibold text-foreground' : ''
                  )}>
                    {format(dayDate, 'd')}
                  </span>
                  {/* Max 2 emotion icons, very subtle */}
                  {emotionEmojis.length > 0 && (
                    <div className="flex gap-0.5 mt-0.5">
                      {emotionEmojis.slice(0, 2).map((emoji, i) => (
                        <span key={i} className="text-[8px] opacity-70">{emoji}</span>
                      ))}
                    </div>
                  )}
                  {/* Subtle bleeding indicator - muted, not alarming */}
                  {bleedingIndicator && (
                    <span className="absolute bottom-0.5 w-1.5 h-1.5 rounded-full bg-phase-rest/40 dark:bg-phase-rest/50" />
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Phase Legend - Minimal, calming */}
      <div className="flex flex-wrap gap-4 justify-center text-[10px] text-muted-foreground/60">
        {phases.map(phase => (
          <div key={phase.id} className="flex items-center gap-1.5">
            <div 
              className="w-2.5 h-2.5 rounded-full"
              style={getLegendDotStyle(phase.id)}
            />
            <span className="font-body">{phase.namePl}</span>
          </div>
        ))}
      </div>

      {/* Day Summary Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {selectedDay && format(selectedDay.date, 'd MMMM yyyy', { locale: pl })}
            </DialogTitle>
          </DialogHeader>
          
          {selectedDay && (
            <div className="space-y-4">
              {selectedDay.phase && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground font-body mb-1">
                    Faza
                  </p>
                  <p className="font-body">
                    {selectedDay.phase.emoji} {selectedDay.phase.namePl}
                  </p>
                </div>
              )}

              {selectedDay.entry?.emotions && selectedDay.entry.emotions.length > 0 && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground font-body mb-2">
                    Emocje
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedDay.entry.emotions.map(emotionId => {
                      const emotion = EMOTIONS.find(e => e.id === emotionId);
                      if (!emotion) return null;
                      return (
                        <span
                          key={emotionId}
                          className="px-2 py-1 rounded-full bg-muted/50 text-sm font-body flex items-center gap-1"
                        >
                          <span>{emotion.emoji}</span>
                          <span>{emotion.name}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedDay.entry?.energy_level && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground font-body mb-1">
                    Energia
                  </p>
                  <p className="font-body text-lg">
                    {selectedDay.entry.energy_level}/10
                  </p>
                </div>
              )}

              {selectedDay.entry?.notes && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground font-body mb-1">
                    Notatka
                  </p>
                  <p className="font-body text-sm text-foreground/80">
                    {selectedDay.entry.notes}
                  </p>
                </div>
              )}

              {!selectedDay.entry && (
                <p className="text-sm text-muted-foreground font-body italic">
                  Brak danych tego dnia
                </p>
              )}

              <Button
                onClick={handleTalkToCompanion}
                className="w-full bg-gradient-sacred hover:opacity-90 mt-4"
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                Porozmawiaj o tym dniu
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

