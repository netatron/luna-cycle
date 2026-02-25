import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Plus, MessageCircle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { 
  useConversations, 
  useCreateConversation, 
  useSetActiveConversation,
  useDeleteConversation,
  Conversation 
} from '@/hooks/useConversations';

interface ConversationsListProps {
  activeConversationId: string | null;
  onClose: () => void;
}

export default function ConversationsList({ activeConversationId, onClose }: ConversationsListProps) {
  const { data: conversations = [], isLoading } = useConversations();
  const createConversation = useCreateConversation();
  const setActiveConversation = useSetActiveConversation();
  const deleteConversation = useDeleteConversation();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleNewConversation = async () => {
    await createConversation.mutateAsync(undefined);
    onClose();
  };

  const handleSelectConversation = async (conversationId: string) => {
    if (conversationId !== activeConversationId) {
      await setActiveConversation.mutateAsync(conversationId);
    }
    onClose();
  };

  const handleDeleteConversation = async (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    setDeletingId(conversationId);
    await deleteConversation.mutateAsync(conversationId);
    setDeletingId(null);
  };

  const getConversationTitle = (conv: Conversation) => {
    if (conv.title) return conv.title;
    return format(new Date(conv.created_at), 'd MMM, HH:mm', { locale: pl });
  };

  const getConversationSubtitle = (conv: Conversation) => {
    if (conv.summary) return conv.summary;
    if (conv.emotional_themes?.length) {
      return conv.emotional_themes.slice(0, 3).join(', ');
    }
    return format(new Date(conv.last_message_at), 'EEEE, d MMMM', { locale: pl });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm"
    >
      <div className="flex flex-col h-full">
        {/* Header */}
        <header className="flex-shrink-0 px-4 py-3 border-b border-border/50 flex items-center justify-between">
          <h2 className="font-display font-semibold text-lg">Rozmowy</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="rounded-full"
          >
            <X className="w-5 h-5" />
          </Button>
        </header>

        {/* New conversation button */}
        <div className="px-4 py-3">
          <Button
            onClick={handleNewConversation}
            disabled={createConversation.isPending}
            className="w-full bg-gradient-sacred hover:opacity-90 gap-2"
          >
            <Plus className="w-4 h-4" />
            Nowa rozmowa
          </Button>
        </div>

        {/* Conversations list */}
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 rounded-full bg-gradient-sacred animate-breathe" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="font-body">Brak zapisanych rozmów</p>
              <p className="text-sm mt-1">Rozpocznij nową rozmowę z Luną</p>
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {conversations.map((conv) => (
                <motion.div
                  key={conv.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  onClick={() => handleSelectConversation(conv.id)}
                  className={cn(
                    'p-4 rounded-xl mb-2 cursor-pointer transition-colors relative group',
                    conv.id === activeConversationId
                      ? 'bg-primary/10 border border-primary/20'
                      : 'bg-muted/50 hover:bg-muted'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0',
                      conv.id === activeConversationId
                        ? 'bg-gradient-sacred'
                        : 'bg-muted'
                    )}>
                      <MessageCircle className={cn(
                        'w-5 h-5',
                        conv.id === activeConversationId
                          ? 'text-primary-foreground'
                          : 'text-muted-foreground'
                      )} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-foreground truncate">
                        {getConversationTitle(conv)}
                      </h3>
                      <p className="text-sm text-muted-foreground truncate mt-0.5">
                        {getConversationSubtitle(conv)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => handleDeleteConversation(e, conv.id)}
                      disabled={deletingId === conv.id}
                      className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
    </motion.div>
  );
}
