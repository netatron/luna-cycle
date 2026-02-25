import { useCallback, useMemo } from 'react';
import { differenceInDays, parseISO, format, subDays } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import { useCycles, useCreateCycle, useUpdateCycle, calculateAdaptiveCycleLength } from '@/hooks/useCycles';
import { useJournalEntries, type JournalEntry } from '@/hooks/useJournal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import {
  analyzeJournalPatterns,
  calculateCyclePattern,
  estimateCurrentPhase,
  detectOvulationSignals,
  predictNextPeriod,
  type IntelligentPhaseEstimate,
  type CyclePattern,
  type Phase,
} from '@/lib/cycle-intelligence';

// Minimum days between bleeding episodes to consider it a new cycle
const MIN_DAYS_BETWEEN_CYCLES = 14;

// Bleeding types that indicate menstruation (not just spotting)
const MENSTRUAL_BLEEDING = ['light', 'medium', 'heavy'];

export interface CycleDetectionResult {
  isNewCycle: boolean;
  previousCycleLength?: number;
  message?: string;
}

export interface IntelligentCycleState {
  phaseEstimate: IntelligentPhaseEstimate | null;
  cyclePattern: CyclePattern | null;
  ovulationInfo: {
    likelihood: number;
    signals: string[];
    estimatedDay: number;
  } | null;
  nextPeriodPrediction: {
    predictedDate: Date;
    daysUntil: number;
    confidence: number;
  } | null;
}

export function useCycleDetection() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: cycles } = useCycles();
  const { data: journalEntries } = useJournalEntries();
  const updateProfile = useUpdateProfile();
  const createCycle = useCreateCycle();
  const updateCycle = useUpdateCycle();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  /**
   * Get the last day with menstrual bleeding from journal entries
   */
  const getLastBleedingDay = useCallback(async (): Promise<string | null> => {
    if (!user) return null;

    const { data, error } = await supabase
      .from('journal_entries')
      .select('entry_date, bleeding')
      .eq('user_id', user.id)
      .in('bleeding', MENSTRUAL_BLEEDING)
      .order('entry_date', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) return null;
    return data[0].entry_date;
  }, [user]);

  /**
   * Analyze historical patterns from journal data
   */
  const historicalPatterns = useMemo(() => {
    if (!journalEntries || journalEntries.length < 10) return null;
    return analyzeJournalPatterns(journalEntries);
  }, [journalEntries]);

  /**
   * Calculate cycle pattern from historical cycles
   */
  const cyclePattern = useMemo((): CyclePattern | null => {
    if (!cycles || !journalEntries) return null;
    return calculateCyclePattern(cycles, journalEntries);
  }, [cycles, journalEntries]);

  /**
   * Get intelligent phase estimate for current state
   */
  const getIntelligentPhaseEstimate = useCallback((
    cycleDay: number,
    todayEntry: JournalEntry | null,
    phaseFeeling: string | null = null
  ): IntelligentPhaseEstimate | null => {
    if (!profile) return null;
    
    const cycleLength = profile.cycle_length || 28;
    const recentEntries = (journalEntries || []).slice(0, 7);
    
    return estimateCurrentPhase(
      cycleDay,
      cycleLength,
      todayEntry,
      recentEntries,
      phaseFeeling,
      historicalPatterns
    );
  }, [profile, journalEntries, historicalPatterns]);

  /**
   * Get ovulation detection info
   */
  const getOvulationInfo = useCallback((
    cycleDay: number,
    todayEntry: JournalEntry | null
  ) => {
    if (!profile) return null;
    
    const cycleLength = profile.cycle_length || 28;
    const recentEntries = (journalEntries || []).slice(0, 14);
    
    const detection = detectOvulationSignals(
      cycleDay,
      cycleLength,
      todayEntry,
      recentEntries
    );
    
    return {
      likelihood: detection.likelihood,
      signals: detection.signals,
      estimatedDay: detection.estimatedOvulationDay,
    };
  }, [profile, journalEntries]);

  /**
   * Get next period prediction
   */
  const getNextPeriodPrediction = useCallback(() => {
    if (!profile?.current_cycle_start || !cyclePattern) return null;
    
    return predictNextPeriod(
      parseISO(profile.current_cycle_start),
      cyclePattern.averageLength,
      cyclePattern.confidence
    );
  }, [profile, cyclePattern]);

  /**
   * Check if this bleeding marks a new cycle and handle accordingly
   */
  const detectNewCycle = useCallback(async (
    bleedingType: string,
    entryDate: string = format(new Date(), 'yyyy-MM-dd')
  ): Promise<CycleDetectionResult> => {
    if (!user || !profile) {
      return { isNewCycle: false };
    }

    // Only detect new cycles for menstrual bleeding (not spotting)
    if (!MENSTRUAL_BLEEDING.includes(bleedingType)) {
      return { isNewCycle: false };
    }

    const lastBleedingDay = await getLastBleedingDay();
    
    // Check if this is the first menstrual entry ever
    if (!lastBleedingDay) {
      // First menstrual entry - set as cycle start if not already set
      if (!profile.current_cycle_start) {
        await updateProfile.mutateAsync({
          current_cycle_start: entryDate,
          cycle_confidence_level: 'learning',
        });
        
        // Create first cycle record
        await createCycle.mutateAsync({
          start_date: entryDate,
        });

        return { 
          isNewCycle: true, 
          message: 'Pierwszy cykl zapisany' 
        };
      }
      return { isNewCycle: false };
    }

    // Calculate days since last bleeding
    const daysSinceLastBleeding = differenceInDays(
      parseISO(entryDate),
      parseISO(lastBleedingDay)
    );

    // If it's been long enough, this is a new cycle
    if (daysSinceLastBleeding >= MIN_DAYS_BETWEEN_CYCLES) {
      // Calculate previous cycle length
      const previousCycleStart = profile.current_cycle_start;
      let previousCycleLength: number | undefined;

      if (previousCycleStart) {
        previousCycleLength = differenceInDays(
          parseISO(entryDate),
          parseISO(previousCycleStart)
        );

        // Close the previous cycle in cycles table
        const currentCycles = cycles || [];
        const openCycle = currentCycles.find(c => !c.end_date);
        
        if (openCycle) {
          const endDate = format(subDays(parseISO(entryDate), 1), 'yyyy-MM-dd');
          await updateCycle.mutateAsync({
            id: openCycle.id,
            end_date: endDate,
            length: previousCycleLength,
          });
        }
      }

      // Update profile with new cycle start
      await updateProfile.mutateAsync({
        current_cycle_start: entryDate,
      });

      // Create new cycle record
      await createCycle.mutateAsync({
        start_date: entryDate,
      });

      // Recalculate adaptive cycle length
      const updatedCycles = await queryClient.fetchQuery({
        queryKey: ['cycles', user.id],
        queryFn: async () => {
          const { data } = await supabase
            .from('cycles')
            .select('*')
            .eq('user_id', user.id)
            .order('start_date', { ascending: false });
          return data || [];
        },
      });

      const adaptiveLength = calculateAdaptiveCycleLength(updatedCycles);
      
      if (adaptiveLength) {
        const completedCyclesCount = updatedCycles.filter(c => c.length).length;
        await updateProfile.mutateAsync({
          cycle_length: adaptiveLength,
          cycle_confidence_level: completedCyclesCount >= 3 ? 'known' : 'learning',
          cycle_is_estimated: false,
        });
      }

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ['cycles'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });

      return {
        isNewCycle: true,
        previousCycleLength,
        message: previousCycleLength 
          ? `Nowy cykl rozpoczęty. Poprzedni trwał ${previousCycleLength} dni.`
          : 'Nowy cykl rozpoczęty',
      };
    }

    return { isNewCycle: false };
  }, [user, profile, cycles, getLastBleedingDay, updateProfile, createCycle, updateCycle, queryClient]);

  /**
   * Handle phase feeling indication from user
   * This helps refine phase boundaries based on subjective experience
   */
  const recordPhaseFeelingHint = useCallback(async (
    feeling: 'approaching_winter' | 'approaching_spring' | 'approaching_summer' | 'approaching_autumn',
    entryDate: string = format(new Date(), 'yyyy-MM-dd')
  ) => {
    if (!user) return;

    // Store this as a transition event for future analysis
    await supabase
      .from('transition_events')
      .insert({
        user_id: user.id,
        from_phase: null,
        to_phase: feeling.replace('approaching_', ''),
        cycle_day: null,
      });

    // This data can be used to refine phase boundary predictions
  }, [user]);

  /**
   * Get complete intelligent cycle state
   */
  const getIntelligentCycleState = useCallback((
    cycleDay: number,
    todayEntry: JournalEntry | null,
    phaseFeeling: string | null = null
  ): IntelligentCycleState => {
    return {
      phaseEstimate: getIntelligentPhaseEstimate(cycleDay, todayEntry, phaseFeeling),
      cyclePattern,
      ovulationInfo: getOvulationInfo(cycleDay, todayEntry),
      nextPeriodPrediction: getNextPeriodPrediction(),
    };
  }, [getIntelligentPhaseEstimate, cyclePattern, getOvulationInfo, getNextPeriodPrediction]);

  return {
    detectNewCycle,
    recordPhaseFeelingHint,
    getIntelligentPhaseEstimate,
    getOvulationInfo,
    getNextPeriodPrediction,
    getIntelligentCycleState,
    cyclePattern,
    historicalPatterns,
  };
}
