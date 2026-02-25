import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useConversationMessages, useSendMessage, useSaveAssistantMessage, useInvalidateChatMessages } from '@/hooks/useChat';
import { useActiveConversation, useCreateConversation } from '@/hooks/useConversations';
import { useProfile } from '@/hooks/useProfile';
import { useTodayEntry, useJournalEntries } from '@/hooks/useJournal';
import { getCurrentCycleDay, getPhaseForDay, isTransitionDay } from '@/lib/cycle-utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Leaf, ChevronLeft, MessageSquarePlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import ConversationsList from '@/components/chat/ConversationsList';
import { supabase } from '@/integrations/supabase/client';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
}

export default function Chat() {
  const location = useLocation();
  const { data: activeConversation, isLoading: isLoadingConversation } = useActiveConversation();
  const { data: messages = [], isLoading: isLoadingMessages } = useConversationMessages(activeConversation?.id || null);
  const { data: profile } = useProfile();
  const { data: todayEntry } = useTodayEntry();
  const { data: allEntries = [] } = useJournalEntries();
  const sendMessage = useSendMessage({ skipInvalidate: true });
  const saveAssistantMessage = useSaveAssistantMessage({ skipInvalidate: true });
  const createConversation = useCreateConversation();
  const invalidateChatMessages = useInvalidateChatMessages();
  const { toast } = useToast();
  
  const [input, setInput] = useState('');
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showConversations, setShowConversations] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  // Get day context from navigation state (invisible to user)
  const dayContext = useMemo(() => {
    return (location.state as any)?.dayContext || null;
  }, [location.state]);

  const cycleDay = useMemo(() => {
    if (!profile?.current_cycle_start) return null;
    return getCurrentCycleDay(profile.current_cycle_start);
  }, [profile?.current_cycle_start]);

  const currentPhase = useMemo(() => {
    if (!cycleDay) return null;
    return getPhaseForDay(cycleDay);
  }, [cycleDay]);

  const isTransition = cycleDay ? isTransitionDay(cycleDay) : false;

  // Build rich user context for AI
  const userContext = useMemo(() => {
    const recentEntries = allEntries.slice(0, 7).map(entry => ({
      date: entry.entry_date,
      cycleDay: entry.cycle_day,
      phase: entry.phase,
      moodScore: entry.mood_score,
      moodEmoji: entry.mood_emoji,
      emotions: entry.emotions,
      energy: entry.energy_level,
      bleeding: entry.bleeding,
      cervicalMucus: entry.cervical_mucus,
      physicalSymptoms: entry.physical_symptoms,
      dreams: entry.dreams,
      notes: entry.notes,
      lightObservations: entry.light_observations,
      shadowObservations: entry.shadow_observations,
    }));

    const emotionCounts: Record<string, number> = {};
    const moodScores: number[] = [];
    const energyLevels: number[] = [];
    
    recentEntries.forEach(entry => {
      if (entry.emotions) {
        entry.emotions.forEach((e: string) => {
          emotionCounts[e] = (emotionCounts[e] || 0) + 1;
        });
      }
      if (entry.moodScore) moodScores.push(entry.moodScore);
      if (entry.energy) energyLevels.push(entry.energy);
    });

    const topEmotions = Object.entries(emotionCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([emotion]) => emotion);

    const avgMood = moodScores.length > 0 
      ? Math.round(moodScores.reduce((a, b) => a + b, 0) / moodScores.length * 10) / 10 
      : null;
    const avgEnergy = energyLevels.length > 0 
      ? Math.round(energyLevels.reduce((a, b) => a + b, 0) / energyLevels.length * 10) / 10 
      : null;

    return {
      displayName: profile?.display_name,
      intention: profile?.intention,
      cycleLength: profile?.cycle_length || 28,
      cycleDay,
      phase: currentPhase?.id,
      phaseName: currentPhase?.namePl,
      isTransition,
      todayEntry: todayEntry ? {
        moodScore: todayEntry.mood_score,
        moodEmoji: todayEntry.mood_emoji,
        energyLevel: todayEntry.energy_level,
        emotions: todayEntry.emotions,
        bleeding: todayEntry.bleeding,
        dreams: todayEntry.dreams,
        notes: todayEntry.notes,
        lightObservations: todayEntry.light_observations,
        shadowObservations: todayEntry.shadow_observations,
      } : null,
      recentEntries,
      patterns: {
        topEmotions,
        avgMood,
        avgEnergy,
        totalEntries: allEntries.length,
      },
      dayContext: dayContext ? {
        day: dayContext.day,
        emotions: dayContext.emotions,
        energy: dayContext.energy,
        phase: dayContext.phase,
        notes: dayContext.notes,
      } : null,
      // Conversation context
      conversationId: activeConversation?.id,
      conversationTitle: activeConversation?.title,
      conversationThemes: activeConversation?.emotional_themes,
    };
  }, [profile, cycleDay, currentPhase, isTransition, todayEntry, allEntries, dayContext, activeConversation]);

  // Track if initial load is complete to prevent sync during streaming
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  
  // Track the current working conversation ID (may differ from activeConversation during creation)
  const [workingConversationId, setWorkingConversationId] = useState<string | null>(null);

  // Sync database messages to local state - ONLY on initial load, never during streaming
  useEffect(() => {
    if (!isLoadingMessages && !initialLoadComplete && !isStreaming) {
      if (messages.length > 0) {
        setLocalMessages(messages.map(m => ({
          id: m.id,
          role: m.role,
          content: m.content,
        })));
      } else {
        setLocalMessages([]);
      }
      setInitialLoadComplete(true);
    }
  }, [messages, isLoadingMessages, initialLoadComplete, isStreaming]);

  // Reset initial load flag when conversation changes
  useEffect(() => {
    if (activeConversation?.id !== workingConversationId && !isStreaming) {
      setInitialLoadComplete(false);
      setLocalMessages([]);
      setWorkingConversationId(activeConversation?.id || null);
    }
  }, [activeConversation?.id, workingConversationId, isStreaming]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [localMessages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  const streamChat = useCallback(async (userMessage: string, conversationId: string) => {
    const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-companion`;
    
    // Get the user's session token for authentication
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error('Nie jesteś zalogowana.');
    }
    
    // Build messages for API - only include recent context to avoid overloading
    const recentMessages = localMessages.slice(-20).map(m => ({ role: m.role, content: m.content }));
    const apiMessages = [
      ...recentMessages,
      { role: 'user' as const, content: userMessage }
    ];

    const resp = await fetch(CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ 
        messages: apiMessages, 
        userContext,
        // Send conversation metadata for context management
        conversationMeta: {
          conversationId,
          totalMessages: localMessages.length,
          hasMoreHistory: localMessages.length > 20,
        }
      }),
    });

    if (!resp.ok) {
      const errorData = await resp.json().catch(() => ({}));
      throw new Error(errorData.error || 'Nie udało się połączyć.');
    }

    if (!resp.body) throw new Error('No response body');

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = '';
    let fullResponse = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      textBuffer += decoder.decode(value, { stream: true });
      
      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith('\r')) line = line.slice(0, -1);
        if (line.startsWith(':') || line.trim() === '') continue;
        if (!line.startsWith('data: ')) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === '[DONE]') break;

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            fullResponse += content;
            setLocalMessages(prev => {
              const lastMsg = prev[prev.length - 1];
              if (lastMsg?.isStreaming) {
                return prev.map((m, i) => 
                  i === prev.length - 1 ? { ...m, content: fullResponse } : m
                );
              }
              return prev;
            });
          }
        } catch {
          // Incomplete JSON, continue
        }
      }
    }

    return fullResponse;
  }, [localMessages, userContext]);

  const handleSend = async () => {
    const trimmedInput = input.trim();
    if (!trimmedInput || isStreaming) return;

    setInput('');
    setIsStreaming(true);

    // Ensure we have an active conversation
    let conversationId = activeConversation?.id || workingConversationId;
    if (!conversationId) {
      try {
        const newConv = await createConversation.mutateAsync(undefined);
        conversationId = newConv.id;
        setWorkingConversationId(newConv.id);
      } catch (error) {
        console.error('Failed to create conversation:', error);
        toast({
          title: 'Błąd',
          description: 'Nie udało się rozpocząć rozmowy.',
          variant: 'destructive',
        });
        setIsStreaming(false);
        return;
      }
    }

    const tempUserId = `temp-user-${Date.now()}`;
    const tempAssistantId = `temp-assistant-${Date.now()}`;
    
    // Add messages to local state immediately
    setLocalMessages(prev => [
      ...prev,
      { id: tempUserId, role: 'user', content: trimmedInput },
      { id: tempAssistantId, role: 'assistant', content: '', isStreaming: true }
    ]);

    try {
      const response = await streamChat(trimmedInput, conversationId);
      
      // Update assistant message with final response
      setLocalMessages(prev => 
        prev.map(m => m.id === tempAssistantId ? { ...m, isStreaming: false, content: response } : m)
      );
      
      // Save both messages to database with conversation_id
      await sendMessage.mutateAsync({ content: trimmedInput, conversationId });
      if (response) {
        await saveAssistantMessage.mutateAsync({ content: response, conversationId });
      }
      
      // Update conversation queries after successful send
      invalidateChatMessages(conversationId);
    } catch (error) {
      console.error('Chat error:', error);
      toast({
        title: 'Błąd',
        description: error instanceof Error ? error.message : 'Nie udało się wysłać wiadomości.',
        variant: 'destructive',
      });
      // Remove failed messages from local state
      setLocalMessages(prev => prev.filter(m => m.id !== tempUserId && m.id !== tempAssistantId));
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isLoading = isLoadingConversation || isLoadingMessages;
  const showWelcome = localMessages.length === 0 && !isLoading;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-background">
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 border-b border-border/50 bg-card/30 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <Link 
            to="/home"
            className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors active:scale-95"
          >
            <ChevronLeft className="w-5 h-5 text-muted-foreground" />
          </Link>
          <div className="w-10 h-10 rounded-full bg-gradient-ritual flex items-center justify-center">
            <Leaf className="w-5 h-5 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <h1 className="font-display font-semibold text-foreground">Cycle Seasons</h1>
            <p className="text-xs text-muted-foreground">
              {currentPhase ? `Sezon ${currentPhase.namePl}` : 'Twoja towarzyszka'}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowConversations(true)}
            className="rounded-full text-xs gap-1.5 px-3"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span className="hidden xs:inline">Rozmowy</span>
          </Button>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 rounded-full bg-gradient-ritual animate-breathe" />
          </div>
        ) : showWelcome ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12 space-y-4"
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-gradient-ritual flex items-center justify-center">
              <Leaf className="w-8 h-8 text-primary-foreground" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-xl font-semibold">Cześć</h2>
              <p className="text-muted-foreground font-body max-w-xs mx-auto">
                {dayContext 
                  ? `Mówisz o dniu ${dayContext.day}. Opowiedz mi, co chcesz.`
                  : 'Jestem tu, kiedy chcesz porozmawiać. Możesz mi powiedzieć, co czujesz.'}
              </p>
            </div>
          </motion.div>
        ) : (
          <AnimatePresence initial={false}>
            {localMessages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn(
                  'flex',
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                )}
              >
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-4 py-3 font-body',
                    message.role === 'user'
                      ? 'bg-primary text-primary-foreground rounded-br-sm'
                      : 'bg-muted text-foreground rounded-bl-sm'
                  )}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {message.content}
                    {message.isStreaming && (
                      <span className="inline-block w-1.5 h-4 ml-0.5 bg-current animate-pulse" />
                    )}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex-shrink-0 p-4 border-t border-border/50 bg-card/30 backdrop-blur-sm safe-bottom">
        <div className="flex items-end gap-2 max-w-2xl mx-auto">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Napisz coś..."
            disabled={isStreaming}
            className="flex-1 min-h-[44px] max-h-[120px] resize-none bg-muted/50 border-0 focus-visible:ring-1 focus-visible:ring-primary/30 rounded-2xl px-4 py-3 font-body"
            rows={1}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isStreaming}
            size="icon"
            className="h-11 w-11 rounded-full bg-gradient-sacred hover:opacity-90 flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Conversations List Modal */}
      <AnimatePresence>
        {showConversations && (
          <ConversationsList 
            activeConversationId={activeConversation?.id || null}
            onClose={() => setShowConversations(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
