import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { PatternBackground, GoldAccent } from '@/components/ui/PatternBackground';
import { CycleWheel } from '@/components/ui/CycleWheel';
import { useUpdateProfile } from '@/hooks/useProfile';
import { INTENTIONS, buildPhases } from '@/lib/cycle-utils';
import { useToast } from '@/hooks/use-toast';
import { Leaf, Sparkles, Heart, ArrowRight, Calendar, Compass, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const STEPS = ['welcome', 'period-date', 'cycle-length', 'phases', 'ritual'] as const;
type Step = typeof STEPS[number];

export default function Onboarding() {
  const [currentStep, setCurrentStep] = useState<Step>('welcome');
  const [intentions, setIntentions] = useState<string[]>([]);
  
  // New adaptive fields
  const [lastPeriodDate, setLastPeriodDate] = useState<string | null>(new Date().toISOString().split('T')[0]);
  const [remembersPeriodDate, setRemembersPeriodDate] = useState(true);
  const [cycleLengthUserProvided, setCycleLengthUserProvided] = useState<number | null>(null);
  const [tempCycleLength, setTempCycleLength] = useState(28);
  
  const navigate = useNavigate();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();

  const stepIndex = STEPS.indexOf(currentStep);
  
  // Build phases based on selected cycle length for preview
  const previewPhases = useMemo(() => 
    buildPhases(cycleLengthUserProvided ?? 28), 
    [cycleLengthUserProvided]
  );

  const handleNext = () => {
    const nextIndex = stepIndex + 1;
    if (nextIndex < STEPS.length) {
      setCurrentStep(STEPS[nextIndex]);
    }
  };

  const handleComplete = async () => {
    try {
      // Determine confidence level
      const cycleConfidenceLevel = cycleLengthUserProvided !== null ? 'known' : 'learning';
      const cycleIsEstimated = cycleLengthUserProvided === null;
      
      await updateProfile.mutateAsync({
        intention: intentions.length > 0 ? intentions.join(',') : null,
        current_cycle_start: remembersPeriodDate && lastPeriodDate ? lastPeriodDate : null,
        cycle_length: cycleLengthUserProvided ?? 28,
        cycle_length_user_provided: cycleLengthUserProvided,
        cycle_confidence_level: cycleConfidenceLevel,
        cycle_is_estimated: cycleIsEstimated,
        onboarding_completed: true,
      });
      
      toast({
        title: 'Witaj w Cycle Seasons 🌿',
        description: 'Twoja podróż przez pory roku ciała się rozpoczyna.',
      });
      
      navigate('/home');
    } catch (error) {
      toast({
        title: 'Błąd',
        description: 'Nie udało się zapisać ustawień.',
        variant: 'destructive',
      });
    }
  };

  const slideVariants = {
    enter: { x: 300, opacity: 0 },
    center: { x: 0, opacity: 1 },
    exit: { x: -300, opacity: 0 },
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <PatternBackground phase="bloom" />
      
      {/* Progress indicator */}
      <div className="fixed top-0 left-0 right-0 z-20 p-4 safe-top">
        <div className="flex gap-2 max-w-md mx-auto">
          {STEPS.map((step, index) => (
            <div
              key={step}
              className={cn(
                'h-1 flex-1 rounded-full transition-all duration-500',
                index <= stepIndex ? 'bg-gradient-ritual' : 'bg-muted'
              )}
            />
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center p-6 pt-16 relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            className="w-full max-w-md"
          >
            {/* STEP 1: Welcome */}
            {currentStep === 'welcome' && (
              <div className="text-center space-y-8 animate-fade-in-up">
                <div className="inline-flex items-center justify-center">
                  <GoldAccent className="w-24 h-24 animate-breathe" />
                </div>
                
                <div className="space-y-4">
                  <h1 className="text-3xl md:text-4xl font-display font-semibold text-foreground">
                    Witaj, Kobieto
                  </h1>
                  <p className="text-lg font-display italic text-primary flex items-center justify-center gap-2">
                    <Leaf className="w-4 h-4 text-accent" />
                    Rytuał · Wellbeing · Self-care
                    <Leaf className="w-4 h-4 text-accent transform scale-x-[-1]" />
                  </p>
                  <p className="text-muted-foreground font-body leading-relaxed">
                    Odkryj wewnętrzny rytm przez pory roku Twojego ciała. Cycle Seasons 
                    pomoże Ci połączyć się z mądrością cyklu i celebrować każdą jego fazę.
                  </p>
                </div>

                <Button 
                  onClick={handleNext}
                  className="bg-gradient-ritual hover:opacity-90 px-8 py-6 text-lg font-body shadow-ritual"
                >
                  Rozpocznij podróż
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
            )}

            {/* STEP 2: Period Date (Required, with "don't remember" option) */}
            {currentStep === 'period-date' && (
              <div className="space-y-8">
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary">
                    <Calendar className="w-8 h-8 text-primary" />
                  </div>
                  <h2 className="text-2xl font-display font-bold">
                    Kiedy zaczęła się Twoja ostatnia miesiączka?
                  </h2>
                  <p className="text-muted-foreground font-body">
                    Pomoże nam to określić, w której fazie cyklu jesteś.
                  </p>
                </div>

                <div className="space-y-4">
                  {remembersPeriodDate ? (
                    <div className="space-y-3">
                      <input
                        type="date"
                        value={lastPeriodDate || ''}
                        onChange={(e) => setLastPeriodDate(e.target.value)}
                        className="w-full p-4 rounded-xl border-2 border-muted bg-card/50 font-body text-center text-lg focus:border-primary transition-colors"
                      />
                    </div>
                  ) : (
                    <div className="p-6 rounded-xl bg-muted/30 border border-muted text-center">
                      <p className="text-muted-foreground font-body">
                        W porządku! Będziemy uczyć się Twojego rytmu z czasem.
                      </p>
                    </div>
                  )}
                  
                  <button
                    onClick={() => {
                      setRemembersPeriodDate(!remembersPeriodDate);
                      if (remembersPeriodDate) {
                        setLastPeriodDate(null);
                      } else {
                        setLastPeriodDate(new Date().toISOString().split('T')[0]);
                      }
                    }}
                    className="w-full py-3 text-sm text-muted-foreground hover:text-primary transition-colors font-body flex items-center justify-center gap-2"
                  >
                    <HelpCircle className="w-4 h-4" />
                    {remembersPeriodDate ? 'Nie pamiętam dokładnie' : 'Jednak pamiętam datę'}
                  </button>
                </div>

                <Button 
                  onClick={handleNext}
                  className="w-full bg-gradient-sacred hover:opacity-90 py-6 font-body"
                >
                  Dalej
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
            )}

            {/* STEP 3: Cycle Length (Optional) */}
            {currentStep === 'cycle-length' && (
              <div className="space-y-8">
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary">
                    <Compass className="w-8 h-8 text-primary" />
                  </div>
                  <h2 className="text-2xl font-display font-bold">
                    Jak długi jest Twój cykl?
                  </h2>
                  <p className="text-muted-foreground font-body">
                    Jeśli nie wiesz, możesz pominąć — użyjemy przybliżenia 28 dni.
                  </p>
                </div>

                <div className="space-y-6">
                  {/* Cycle length slider */}
                  <div className="p-6 rounded-xl bg-card/50 border border-muted space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground font-body">21 dni</span>
                      <span className="text-2xl font-display font-bold text-primary">
                        {cycleLengthUserProvided ?? tempCycleLength} dni
                      </span>
                      <span className="text-sm text-muted-foreground font-body">35 dni</span>
                    </div>
                    
                    <Slider
                      value={[cycleLengthUserProvided ?? tempCycleLength]}
                      onValueChange={(value) => {
                        setTempCycleLength(value[0]);
                        setCycleLengthUserProvided(value[0]);
                      }}
                      min={21}
                      max={35}
                      step={1}
                      className="w-full"
                    />
                    
                    <p className="text-xs text-muted-foreground font-body text-center">
                      Możesz to zmienić później. Jeśli nie wiesz, użyjemy przybliżenia.
                    </p>
                  </div>

                  {/* Skip button */}
                  <button
                    onClick={() => {
                      setCycleLengthUserProvided(null);
                      handleNext();
                    }}
                    className="w-full py-3 text-sm text-muted-foreground hover:text-primary transition-colors font-body"
                  >
                    Pomiń — nie znam długości mojego cyklu
                  </button>
                </div>

                <Button 
                  onClick={handleNext}
                  className="w-full bg-gradient-sacred hover:opacity-90 py-6 font-body"
                >
                  Dalej
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
            )}

            {/* STEP 4: Phases Overview */}
            {currentStep === 'phases' && (
              <div className="space-y-8">
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary">
                    <Heart className="w-8 h-8 text-primary" />
                  </div>
                  <h2 className="text-2xl font-display font-bold">
                    Koło Cyklu
                  </h2>
                  <p className="text-muted-foreground font-body">
                    Cztery fazy Twojej wewnętrznej energii
                  </p>
                </div>

                <div className="flex justify-center">
                  <CycleWheel currentDay={1} size="md" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {previewPhases.map((phase) => (
                    <Card key={phase.id} className={cn(
                      'border-0 bg-card/50 backdrop-blur-sm',
                      `border-l-4 border-l-${phase.color}`
                    )}>
                      <CardContent className="p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span>{phase.emoji}</span>
                          <span className="font-body font-semibold text-sm">{phase.namePl}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Dni {phase.days[0]}-{phase.days[1]}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                
                {cycleLengthUserProvided === null && (
                  <p className="text-xs text-center text-muted-foreground font-body">
                    * Podział faz dostosuje się, gdy poznamy Twój cykl lepiej
                  </p>
                )}

                <Button 
                  onClick={handleNext}
                  className="w-full bg-gradient-sacred hover:opacity-90 py-6 font-body"
                >
                  Dalej
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
            )}

            {/* STEP 5: Ritual / Affirmation */}
            {currentStep === 'ritual' && (
              <div className="space-y-8 text-center">
                <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-sacred animate-moon-glow">
                  <Sparkles className="w-12 h-12 text-primary-foreground" />
                </div>

                <div className="space-y-4">
                  <h2 className="text-2xl font-display font-bold">
                    Afirmacja powitalna
                  </h2>
                  <div className="p-6 rounded-2xl bg-card/50 backdrop-blur-sm border border-muted">
                    <p className="text-lg font-display italic text-foreground leading-relaxed">
                      "Jestem połączona z rytmem mojego ciała.
                      <br /><br />
                      Każda faza mojego cyklu jest święta.
                      <br /><br />
                      Przyjmuję mądrość, która płynie przeze mnie."
                    </p>
                  </div>
                  <p className="text-muted-foreground font-body">
                    Weź głęboki oddech i poczuj te słowa w swoim ciele.
                  </p>
                </div>

                <Button 
                  onClick={handleComplete}
                  disabled={updateProfile.isPending}
                  className="w-full bg-gradient-sacred hover:opacity-90 py-6 text-lg font-body"
                >
                  {updateProfile.isPending ? (
                    <Sparkles className="w-5 h-5 animate-spin mr-2" />
                  ) : null}
                  Rozpocznij moją podróż
                </Button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
