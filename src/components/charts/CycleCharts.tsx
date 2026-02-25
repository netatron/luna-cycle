import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, ReferenceLine } from 'recharts';
import { useJournalEntries, JournalEntry } from '@/hooks/useJournal';
import { PHASES, EMOTIONS } from '@/lib/cycle-utils';
import { cn } from '@/lib/utils';

interface ChartData {
  day: number;
  energy: number | null;
  phase: string;
  emotions: string[];
}

export function EnergyChart() {
  const { data: entries = [] } = useJournalEntries();

  const chartData = useMemo(() => {
    // Create array for days 1-28
    const data: ChartData[] = Array.from({ length: 28 }, (_, i) => ({
      day: i + 1,
      energy: null,
      phase: i < 7 ? 'rest' : i < 14 ? 'emergence' : i < 21 ? 'expression' : 'integration',
      emotions: [],
    }));

    // Fill in actual data from entries
    entries.forEach((entry: JournalEntry) => {
      if (entry.cycle_day && entry.cycle_day >= 1 && entry.cycle_day <= 28) {
        const idx = entry.cycle_day - 1;
        data[idx].energy = entry.energy_level;
        data[idx].emotions = entry.emotions || [];
      }
    });

    return data;
  }, [entries]);

  const hasData = chartData.some(d => d.energy !== null);

  if (!hasData) {
    return (
      <div className="h-40 flex items-center justify-center text-muted-foreground text-sm font-body">
        Brak danych. Zacznij od check-inów.
      </div>
    );
  }

  // Phase transition days
  const transitionDays = [7, 14, 21, 28];

  return (
    <div className="w-full h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <XAxis 
            dataKey="day" 
            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
            tickLine={false}
            axisLine={{ stroke: 'hsl(var(--border))' }}
            interval={6}
          />
          <YAxis 
            domain={[1, 10]}
            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
            tickLine={false}
            axisLine={false}
            ticks={[1, 5, 10]}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                if (data.energy === null) return null;
                const phase = PHASES.find(p => p.id === data.phase);
                return (
                  <div className="bg-card border border-border rounded-lg p-2 shadow-lg">
                    <p className="text-xs font-medium">Dzień {data.day}</p>
                    <p className="text-sm font-body">Energia: {data.energy}/10</p>
                    {phase && (
                      <p className="text-xs text-muted-foreground">{phase.namePl}</p>
                    )}
                  </div>
                );
              }
              return null;
            }}
          />
          {/* Phase transition markers */}
          {transitionDays.map(day => (
            <ReferenceLine 
              key={day} 
              x={day} 
              stroke="hsl(var(--accent))" 
              strokeDasharray="3 3" 
              strokeOpacity={0.5}
            />
          ))}
          <Line
            type="monotone"
            dataKey="energy"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ r: 3, fill: 'hsl(var(--primary))' }}
            activeDot={{ r: 5, fill: 'hsl(var(--primary))' }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface EmotionChartProps {
  selectedEmotions?: string[];
}

export function EmotionChart({ selectedEmotions = ['tired', 'anxious', 'energetic', 'peaceful'] }: EmotionChartProps) {
  const { data: entries = [] } = useJournalEntries();

  const chartData = useMemo(() => {
    // Create array for days 1-28
    const data = Array.from({ length: 28 }, (_, i) => {
      const base: Record<string, any> = {
        day: i + 1,
        phase: i < 7 ? 'rest' : i < 14 ? 'emergence' : i < 21 ? 'expression' : 'integration',
      };
      // Initialize all selected emotions as null
      selectedEmotions.forEach(e => { base[e] = null; });
      return base;
    });

    // Fill in actual data - 1 if emotion present, 0 if not, null if no entry
    entries.forEach((entry: JournalEntry) => {
      if (entry.cycle_day && entry.cycle_day >= 1 && entry.cycle_day <= 28) {
        const idx = entry.cycle_day - 1;
        selectedEmotions.forEach(emotionId => {
          data[idx][emotionId] = entry.emotions?.includes(emotionId) ? 1 : 0;
        });
      }
    });

    return data;
  }, [entries, selectedEmotions]);

  const hasData = entries.length > 0;

  if (!hasData) {
    return (
      <div className="h-32 flex items-center justify-center text-muted-foreground text-sm font-body">
        Brak danych emocji.
      </div>
    );
  }

  const colors = ['hsl(var(--phase-rest))', 'hsl(var(--phase-bloom))', 'hsl(var(--phase-abundance))', 'hsl(var(--primary))'];

  return (
    <div className="w-full">
      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-3">
        {selectedEmotions.map((emotionId, idx) => {
          const emotion = EMOTIONS.find(e => e.id === emotionId);
          if (!emotion) return null;
          return (
            <div key={emotionId} className="flex items-center gap-1.5">
              <div 
                className="w-2.5 h-2.5 rounded-full" 
                style={{ backgroundColor: colors[idx % colors.length] }}
              />
              <span className="text-xs text-muted-foreground">{emotion.emoji} {emotion.name}</span>
            </div>
          );
        })}
      </div>
      
      {/* Simple dot visualization */}
      <div className="grid grid-cols-7 gap-1">
        {chartData.map((day) => {
          const hasEntry = selectedEmotions.some(e => day[e] !== null);
          const activeEmotions = selectedEmotions.filter(e => day[e] === 1);
          
          return (
            <div 
              key={day.day}
              className={cn(
                "aspect-square rounded-lg flex items-center justify-center text-[10px] font-medium relative",
                hasEntry ? "bg-muted/60" : "bg-muted/20",
                day.day === 7 || day.day === 14 || day.day === 21 || day.day === 28 
                  ? "ring-1 ring-accent/40" 
                  : ""
              )}
            >
              <span className="text-muted-foreground">{day.day}</span>
              {activeEmotions.length > 0 && (
                <div className="absolute -top-0.5 -right-0.5 flex">
                  {activeEmotions.slice(0, 2).map((emotionId, idx) => {
                    const emotion = EMOTIONS.find(e => e.id === emotionId);
                    return (
                      <span key={emotionId} className="text-[8px]" style={{ marginLeft: idx > 0 ? '-2px' : 0 }}>
                        {emotion?.emoji}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
