import { useMemo, useState } from 'react';
import { useProfile } from '@/hooks/useProfile';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getCurrentCycleDay, getPhaseForDay, PHASES, type Phase } from '@/lib/cycle-utils';
import { cn } from '@/lib/utils';
import { Sparkles, Heart, Leaf, Sun } from 'lucide-react';
import { PatternBackground } from '@/components/ui/PatternBackground';

interface Practice {
  id: string;
  title: string;
  description: string;
  duration: string;
  type: 'meditation' | 'ritual' | 'exercise';
  phases: Phase[];
}

const PRACTICES: Practice[] = [
  // Rest phase practices
  {
    id: 'rest-1',
    title: 'Medytacja Ciszy',
    description: 'Połącz się z wewnętrzną ciszą. Usiądź wygodnie, zamknij oczy i pozwól myślom przepływać bez oceny.',
    duration: '10 min',
    type: 'meditation',
    phases: ['rest'],
  },
  {
    id: 'rest-2',
    title: 'Rytuał Gorącej Kąpieli',
    description: 'Przygotuj kąpiel z solą morską i olejkami lawendowymi. Zapal świece i pozwól ciału się zregenerować.',
    duration: '30 min',
    type: 'ritual',
    phases: ['rest'],
  },
  {
    id: 'rest-3',
    title: 'Delikatne Rozciąganie',
    description: 'Łagodne ruchy dla dolnej części pleców i bioder. Oddychaj głęboko przy każdej pozycji.',
    duration: '15 min',
    type: 'exercise',
    phases: ['rest'],
  },
  // Bloom phase practices
  {
    id: 'bloom-1',
    title: 'Medytacja Nowego Początku',
    description: 'Wizualizuj wschodzące słońce wypełniające Twoje ciało nową energią i możliwościami.',
    duration: '10 min',
    type: 'meditation',
    phases: ['bloom'],
  },
  {
    id: 'bloom-2',
    title: 'Rytuał Intencji',
    description: 'Zapisz 3 intencje na ten cykl. Zapal świecę i wypowiedz je głośno jako manifestację.',
    duration: '15 min',
    type: 'ritual',
    phases: ['bloom'],
  },
  {
    id: 'bloom-3',
    title: 'Taniec Przebudzenia',
    description: 'Puść ulubioną muzykę i pozwól ciału wyrazić rosnącą energię. Bez choreografii, tylko przepływ.',
    duration: '20 min',
    type: 'exercise',
    phases: ['bloom'],
  },
  // Abundance phase practices
  {
    id: 'abundance-1',
    title: 'Medytacja Pełni',
    description: 'Poczuj pełnię swojej mocy. Wizualizuj świetlistą kulę energii emanującą z Twojego serca.',
    duration: '15 min',
    type: 'meditation',
    phases: ['abundance'],
  },
  {
    id: 'abundance-2',
    title: 'Rytuał Wdzięczności',
    description: 'Zapisz 10 rzeczy, za które jesteś wdzięczna. Przeczytaj je głośno z uczuciem radości.',
    duration: '10 min',
    type: 'ritual',
    phases: ['abundance'],
  },
  {
    id: 'abundance-3',
    title: 'Kreatywna Ekspresja',
    description: 'Maluj, pisz, twórz. To czas na wyrażenie Twojej wewnętrznej wizji w dowolnej formie artystycznej.',
    duration: '30 min',
    type: 'exercise',
    phases: ['abundance'],
  },
  // Integration phase practices
  {
    id: 'integration-1',
    title: 'Medytacja Uwolnienia',
    description: 'Przy każdym wydechu uwalniaj to, co Ci już nie służy. Pozwól temu odejść z wdzięcznością.',
    duration: '15 min',
    type: 'meditation',
    phases: ['integration'],
  },
  {
    id: 'integration-2',
    title: 'Rytuał Refleksji',
    description: 'Przejrzyj wpisy z całego cyklu. Co odkryłaś? Czego się nauczyłaś? Zapisz wnioski.',
    duration: '20 min',
    type: 'ritual',
    phases: ['integration'],
  },
  {
    id: 'integration-3',
    title: 'Yin Yoga',
    description: 'Długie, spokojne pozycje wspierające uwolnienie napięć i przygotowanie do nowego cyklu.',
    duration: '30 min',
    type: 'exercise',
    phases: ['integration'],
  },
];

const TYPE_ICONS = {
  meditation: Heart,
  ritual: Sparkles,
  exercise: Leaf,
};

const TYPE_LABELS = {
  meditation: 'Medytacja',
  ritual: 'Rytuał',
  exercise: 'Ćwiczenie',
};

export default function Practices() {
  const { data: profile } = useProfile();
  const [activePhase, setActivePhase] = useState<Phase | 'all'>('all');

  const cycleDay = useMemo(() => {
    if (!profile?.current_cycle_start) return 1;
    return getCurrentCycleDay(profile.current_cycle_start);
  }, [profile?.current_cycle_start]);

  const currentPhase = getPhaseForDay(cycleDay);

  const filteredPractices = useMemo(() => {
    if (activePhase === 'all') {
      return PRACTICES.filter(p => p.phases.includes(currentPhase.id));
    }
    return PRACTICES.filter(p => p.phases.includes(activePhase));
  }, [activePhase, currentPhase.id]);

  return (
    <div className="min-h-screen relative">
      <PatternBackground phase={activePhase === 'all' ? currentPhase.id : activePhase} />
      
      <div className="relative z-10 p-4 md:p-6 space-y-6 pb-24">
        {/* Header */}
        <header className="text-center pt-4 space-y-2">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Leaf className="w-4 h-4 text-accent" />
            <span className="text-xs text-muted-foreground uppercase tracking-widest font-medium">Praktyki</span>
            <Leaf className="w-4 h-4 text-accent transform scale-x-[-1]" />
          </div>
          <h1 className="text-2xl font-display font-semibold">
            Rytuały i Praktyki
          </h1>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 border border-accent/20">
            <span className="text-sm">{currentPhase.emoji}</span>
            <span className="text-xs text-accent font-medium">{currentPhase.namePl}</span>
          </div>
        </header>

      {/* Phase Tabs */}
      <Tabs value={activePhase} onValueChange={(v) => setActivePhase(v as Phase | 'all')}>
        <TabsList className="w-full grid grid-cols-5 h-auto p-1 bg-muted/50">
          <TabsTrigger 
            value="all" 
            className="text-xs py-2 data-[state=active]:bg-gradient-sacred data-[state=active]:text-primary-foreground"
          >
            Dla Ciebie
          </TabsTrigger>
          {PHASES.map((phase) => (
            <TabsTrigger
              key={phase.id}
              value={phase.id}
              className="text-xs py-2 data-[state=active]:bg-gradient-sacred data-[state=active]:text-primary-foreground"
            >
              {phase.emoji}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activePhase} className="mt-6 space-y-4">
          {/* Current phase info */}
          {activePhase === 'all' && (
            <Card className={cn('border-0 shadow-sacred', `bg-${currentPhase.color}/5`)}>
              <CardContent className="p-4">
                <p className="text-sm font-body">
                  <span className="font-semibold">Praktyki dopasowane</span> do Twojej obecnej fazy — {currentPhase.namePl}. 
                  To czas na {currentPhase.qualities[0].toLowerCase()} i {currentPhase.qualities[1].toLowerCase()}.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Practice Cards */}
          <div className="space-y-4">
            {filteredPractices.map((practice) => {
              const Icon = TYPE_ICONS[practice.type];
              
              return (
                <Card key={practice.id} className="bg-card/50 backdrop-blur-sm border-muted hover:shadow-sacred transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          'w-10 h-10 rounded-full flex items-center justify-center',
                          practice.type === 'meditation' && 'bg-phase-rest/20 text-phase-rest',
                          practice.type === 'ritual' && 'bg-accent/20 text-accent',
                          practice.type === 'exercise' && 'bg-phase-bloom/20 text-phase-bloom',
                        )}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <CardTitle className="text-base font-body font-semibold">
                            {practice.title}
                          </CardTitle>
                          <p className="text-xs text-muted-foreground font-body">
                            {TYPE_LABELS[practice.type]} · {practice.duration}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground font-body leading-relaxed">
                      {practice.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredPractices.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground font-body">
                Brak praktyk dla wybranej fazy.
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
}
