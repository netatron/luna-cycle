import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Phase, getTransitionContent, getNextPhase, buildPhases } from '@/lib/cycle-utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Sparkles, Heart, Leaf } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

interface TransitionModalProps {
  fromPhase: Phase;
  toPhase: Phase;
  cycleDay?: number;
  cycleLength?: number;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function TransitionModal({ 
  fromPhase, 
  toPhase, 
  cycleDay,
  cycleLength = 28,
  trigger,
  open,
  onOpenChange
}: TransitionModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  
  const content = getTransitionContent(fromPhase, toPhase);
  const phases = buildPhases(cycleLength);
  const fromPhaseInfo = phases.find(p => p.id === fromPhase);
  const toPhaseInfo = phases.find(p => p.id === toPhase);

  const handleRecordTransition = async () => {
    if (!user) return;
    
    setIsSaving(true);
    try {
      await supabase.from('transition_events').insert({
        user_id: user.id,
        cycle_day: cycleDay,
        from_phase: fromPhase,
        to_phase: toPhase,
      });
      
      toast({
        title: '✨ Zapisano',
        description: 'Twoje odczucie zostało zanotowane.',
      });
      
      onOpenChange?.(false);
    } catch (error) {
      console.error('Error recording transition:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 font-display text-xl">
            <span className="text-2xl">{fromPhaseInfo?.emoji}</span>
            <span className="text-muted-foreground">→</span>
            <span className="text-2xl">{toPhaseInfo?.emoji}</span>
            <span>Dni przejściowe</span>
          </DialogTitle>
          <p className="text-sm text-muted-foreground font-body">
            {content.title}
          </p>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* What happens */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Sparkles className="w-4 h-4 text-accent" />
              <span className="font-body">Co się dzieje</span>
            </div>
            <ul className="space-y-2 pl-6">
              {content.whatHappens.map((item, i) => (
                <li key={i} className="text-sm text-muted-foreground font-body list-disc">
                  {item}
                </li>
              ))}
            </ul>
          </section>

          {/* What you may feel */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Heart className="w-4 h-4 text-phase-bloom" />
              <span className="font-body">Co możesz odczuwać</span>
            </div>
            <ul className="space-y-2 pl-6">
              {content.whatYouMayFeel.map((item, i) => (
                <li key={i} className="text-sm text-muted-foreground font-body list-disc">
                  {item}
                </li>
              ))}
            </ul>
          </section>

          {/* How to care */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Leaf className="w-4 h-4 text-phase-rest" />
              <span className="font-body">Jak się sobą zaopiekować</span>
            </div>
            <ul className="space-y-2 pl-6">
              {content.howToCareTips.map((item, i) => (
                <li key={i} className="text-sm text-muted-foreground font-body list-disc">
                  {item}
                </li>
              ))}
            </ul>
          </section>

          {/* Gentle reminder */}
          <div className="p-4 rounded-xl bg-accent/10 border border-accent/20">
            <p className="text-sm font-body text-foreground/80 italic">
              To moment pomiędzy. Nie musisz dziś nic decydować ani osiągać. Możesz po prostu być.
            </p>
          </div>
        </div>

        {/* Action button - record the feeling */}
        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange?.(false)}
            className="flex-1"
          >
            Zamknij
          </Button>
          <Button
            onClick={handleRecordTransition}
            disabled={isSaving}
            className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground"
          >
            {isSaving ? 'Zapisuję...' : '✨ Zapisz odczucie'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface TransitionTriggerButtonProps {
  onClick: () => void;
  className?: string;
}

export function TransitionTriggerButton({ onClick, className }: TransitionTriggerButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full py-3 px-4 rounded-xl border border-accent/30 bg-accent/5',
        'flex items-center justify-center gap-2',
        'text-sm font-body text-accent hover:bg-accent/10 transition-colors',
        className
      )}
    >
      <Sparkles className="w-4 h-4" />
      Czuję, że energia się zmienia
    </button>
  );
}
