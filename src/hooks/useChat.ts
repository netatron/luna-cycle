import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ChatMessage {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  conversation_id: string | null;
}

// Get messages for a specific conversation
export function useConversationMessages(conversationId: string | null) {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['conversation-messages', conversationId],
    queryFn: async () => {
      if (!user || !conversationId) return [];
      
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('user_id', user.id)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return data as ChatMessage[];
    },
    enabled: !!user && !!conversationId,
  });
}

// Get recent messages for context (for AI to decide if it needs more)
export function useRecentMessagesForContext(conversationId: string | null, limit = 10) {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['recent-context-messages', conversationId, limit],
    queryFn: async () => {
      if (!user || !conversationId) return [];
      
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('user_id', user.id)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(limit);
      
      if (error) throw error;
      return (data as ChatMessage[]).reverse();
    },
    enabled: !!user && !!conversationId,
  });
}

// Legacy: Get all messages (for backwards compatibility during migration)
export function useChatMessages() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['chat-messages', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(100);
      
      if (error) throw error;
      return data as ChatMessage[];
    },
    enabled: !!user,
  });
}

export function useRecentMessages(limit = 20) {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['recent-messages', user?.id, limit],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(limit);
      
      if (error) throw error;
      return (data as ChatMessage[]).reverse();
    },
    enabled: !!user,
  });
}

export function useSendMessage(options?: { skipInvalidate?: boolean }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async ({ content, conversationId }: { content: string; conversationId: string | null }) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase
        .from('chat_messages')
        .insert({
          user_id: user.id,
          role: 'user',
          content,
          conversation_id: conversationId,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as ChatMessage;
    },
    onSuccess: (_, variables) => {
      if (!options?.skipInvalidate) {
        queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
        queryClient.invalidateQueries({ queryKey: ['recent-messages'] });
        queryClient.invalidateQueries({ queryKey: ['conversation-messages', variables.conversationId] });
      }
    },
  });
}

export function useSaveAssistantMessage(options?: { skipInvalidate?: boolean }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async ({ content, conversationId }: { content: string; conversationId: string | null }) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase
        .from('chat_messages')
        .insert({
          user_id: user.id,
          role: 'assistant',
          content,
          conversation_id: conversationId,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as ChatMessage;
    },
    onSuccess: (_, variables) => {
      if (!options?.skipInvalidate) {
        queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
        queryClient.invalidateQueries({ queryKey: ['recent-messages'] });
        queryClient.invalidateQueries({ queryKey: ['conversation-messages', variables.conversationId] });
      }
    },
  });
}

export function useInvalidateChatMessages() {
  const queryClient = useQueryClient();
  
  return (conversationId?: string | null) => {
    queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
    queryClient.invalidateQueries({ queryKey: ['recent-messages'] });
    if (conversationId) {
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', conversationId] });
    }
  };
}

export function useClearChat() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (conversationId?: string) => {
      if (!user) throw new Error('Not authenticated');
      
      let query = supabase
        .from('chat_messages')
        .delete()
        .eq('user_id', user.id);
      
      if (conversationId) {
        query = query.eq('conversation_id', conversationId);
      }
      
      const { error } = await query;
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
      queryClient.invalidateQueries({ queryKey: ['recent-messages'] });
      queryClient.invalidateQueries({ queryKey: ['conversation-messages'] });
    },
  });
}
