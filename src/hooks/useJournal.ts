import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface JournalEntry {
  id: string;
  user_id: string;
  cycle_day: number | null;
  phase: string | null;
  mood_score: number | null;
  mood_emoji: string | null;
  emotions: string[] | null;
  energy_level: number | null;
  dreams: string | null;
  sexuality_notes: string | null;
  sexuality_emoji: string | null;
  notes: string | null;
  ai_reflection: string | null;
  entry_date: string;
  created_at: string;
  updated_at: string;
  // Physiology fields
  bleeding: string | null;
  cervical_mucus: string | null;
  physical_symptoms: string[] | null;
  light_observations: string | null;
  shadow_observations: string | null;
  // Ovulation tracking
  is_ovulation_confirmed: boolean | null;
  basal_temperature: number | null;
}

export function useJournalEntries() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['journal-entries', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('journal_entries')
        .select('*')
        .eq('user_id', user.id)
        .order('entry_date', { ascending: false });
      
      if (error) throw error;
      return data as JournalEntry[];
    },
    enabled: !!user,
  });
}

export function useTodayEntry() {
  const { user } = useAuth();
  const today = new Date().toISOString().split('T')[0];
  
  return useQuery({
    queryKey: ['today-entry', user?.id, today],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('journal_entries')
        .select('*')
        .eq('user_id', user.id)
        .eq('entry_date', today)
        .maybeSingle();
      
      if (error) throw error;
      return data as JournalEntry | null;
    },
    enabled: !!user,
  });
}

export function useCreateJournalEntry() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (entry: Partial<Omit<JournalEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>>) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase
        .from('journal_entries')
        .insert({
          ...entry,
          user_id: user.id,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal-entries'] });
      queryClient.invalidateQueries({ queryKey: ['today-entry'] });
    },
  });
}

export function useUpdateJournalEntry() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<JournalEntry> & { id: string }) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase
        .from('journal_entries')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal-entries'] });
      queryClient.invalidateQueries({ queryKey: ['today-entry'] });
    },
  });
}
