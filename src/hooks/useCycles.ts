import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Cycle {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string | null;
  length: number | null;
  notes: string | null;
  created_at: string;
}

export function useCycles() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['cycles', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('cycles')
        .select('*')
        .eq('user_id', user.id)
        .order('start_date', { ascending: false });
      
      if (error) throw error;
      return data as Cycle[];
    },
    enabled: !!user,
  });
}

export function useCreateCycle() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (cycle: { start_date: string; end_date?: string; length?: number; notes?: string }) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase
        .from('cycles')
        .insert({
          ...cycle,
          user_id: user.id,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cycles'] });
    },
  });
}

export function useUpdateCycle() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Cycle> & { id: string }) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase
        .from('cycles')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cycles'] });
    },
  });
}

/**
 * Calculate adaptive cycle length based on completed cycles
 * Uses weighted average: recent cycles have more weight
 */
export function calculateAdaptiveCycleLength(cycles: Cycle[]): number | null {
  // Filter only completed cycles with length
  const completedCycles = cycles
    .filter(c => c.length !== null && c.length >= 21 && c.length <= 45)
    .slice(0, 6); // Take last 6 cycles max
  
  if (completedCycles.length < 2) {
    return null; // Not enough data
  }
  
  // Weighted average: most recent cycle gets weight = length of array
  // Each older cycle gets weight - 1
  const weights = completedCycles.map((_, i) => completedCycles.length - i);
  const weightedSum = completedCycles.reduce((sum, c, i) => sum + ((c.length || 28) * weights[i]), 0);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  
  return Math.round(weightedSum / totalWeight);
}
