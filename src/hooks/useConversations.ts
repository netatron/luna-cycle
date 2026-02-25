import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Conversation {
  id: string;
  user_id: string;
  title: string | null;
  summary: string | null;
  emotional_themes: string[] | null;
  created_at: string;
  updated_at: string;
  last_message_at: string;
  is_active: boolean | null;
}

export function useConversations() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', user.id)
        .order('last_message_at', { ascending: false });
      
      if (error) throw error;
      return data as Conversation[];
    },
    enabled: !!user,
  });
}

export function useActiveConversation() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['active-conversation', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('last_message_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data as Conversation | null;
    },
    enabled: !!user,
  });
}

export function useCreateConversation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (title?: string | undefined) => {
      if (!user) throw new Error('Not authenticated');
      
      // First, deactivate all other conversations
      await supabase
        .from('conversations')
        .update({ is_active: false })
        .eq('user_id', user.id);
      
      // Create new active conversation
      const { data, error } = await supabase
        .from('conversations')
        .insert({
          user_id: user.id,
          title: title ?? null,
          is_active: true,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as Conversation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversation'] });
    },
  });
}

export function useSetActiveConversation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (conversationId: string) => {
      if (!user) throw new Error('Not authenticated');
      
      // Deactivate all conversations
      await supabase
        .from('conversations')
        .update({ is_active: false })
        .eq('user_id', user.id);
      
      // Activate selected conversation
      const { data, error } = await supabase
        .from('conversations')
        .update({ is_active: true })
        .eq('id', conversationId)
        .eq('user_id', user.id)
        .select()
        .single();
      
      if (error) throw error;
      return data as Conversation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversation'] });
      queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
      queryClient.invalidateQueries({ queryKey: ['conversation-messages'] });
    },
  });
}

export function useUpdateConversation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async ({ id, title, summary, emotional_themes }: { 
      id: string; 
      title?: string; 
      summary?: string;
      emotional_themes?: string[];
    }) => {
      if (!user) throw new Error('Not authenticated');
      
      const updateData: Partial<Conversation> = {};
      if (title !== undefined) updateData.title = title;
      if (summary !== undefined) updateData.summary = summary;
      if (emotional_themes !== undefined) updateData.emotional_themes = emotional_themes;
      
      const { data, error } = await supabase
        .from('conversations')
        .update(updateData)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();
      
      if (error) throw error;
      return data as Conversation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversation'] });
    },
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (conversationId: string) => {
      if (!user) throw new Error('Not authenticated');
      
      const { error } = await supabase
        .from('conversations')
        .delete()
        .eq('id', conversationId)
        .eq('user_id', user.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversation'] });
    },
  });
}
