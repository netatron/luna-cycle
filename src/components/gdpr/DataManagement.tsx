import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import { useJournalEntries } from '@/hooks/useJournal';
import { useCycles } from '@/hooks/useCycles';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Download, Trash2, Shield, FileJson, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export function DataManagement() {
  const { user, signOut } = useAuth();
  const { data: profile } = useProfile();
  const { data: entries = [] } = useJournalEntries();
  const { data: cycles = [] } = useCycles();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleExportData = async () => {
    if (!user) return;
    
    setIsExporting(true);
    try {
      // Fetch all user data
      const { data: chatMessages } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('user_id', user.id);
      
      const { data: conversations } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', user.id);

      const { data: transitionEvents } = await supabase
        .from('transition_events')
        .select('*')
        .eq('user_id', user.id);

      // Compile all data
      const exportData = {
        exportDate: new Date().toISOString(),
        user: {
          id: user.id,
          email: user.email,
        },
        profile: profile || null,
        journalEntries: entries,
        cycles: cycles,
        conversations: conversations || [],
        chatMessages: chatMessages || [],
        transitionEvents: transitionEvents || [],
      };

      // Create and download JSON file
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cycle-seasons-data-${format(new Date(), 'yyyy-MM-dd')}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Dane wyeksportowane 📁',
        description: 'Plik JSON został pobrany na Twoje urządzenie.',
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: 'Błąd eksportu',
        description: 'Nie udało się wyeksportować danych. Spróbuj ponownie.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    
    setIsDeleting(true);
    try {
      // Delete all user data in order (respecting foreign keys)
      await supabase.from('chat_messages').delete().eq('user_id', user.id);
      await supabase.from('conversations').delete().eq('user_id', user.id);
      await supabase.from('transition_events').delete().eq('user_id', user.id);
      await supabase.from('journal_entries').delete().eq('user_id', user.id);
      await supabase.from('cycles').delete().eq('user_id', user.id);
      await supabase.from('profiles').delete().eq('user_id', user.id);

      // Sign out and navigate to auth
      await signOut();
      
      toast({
        title: 'Konto usunięte',
        description: 'Wszystkie Twoje dane zostały usunięte. Dziękujemy za korzystanie z Cycle Seasons.',
      });
      
      navigate('/auth');
    } catch (error) {
      console.error('Delete error:', error);
      toast({
        title: 'Błąd usuwania',
        description: 'Nie udało się usunąć konta. Spróbuj ponownie lub skontaktuj się z nami.',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-muted">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
          <Shield className="w-4 h-4" />
          Prywatność i dane
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Data Stats */}
        <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-muted/30">
          <div className="text-center">
            <p className="text-lg font-display font-semibold">{entries.length}</p>
            <p className="text-[10px] text-muted-foreground">Wpisów</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-display font-semibold">{cycles.length}</p>
            <p className="text-[10px] text-muted-foreground">Cykli</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-display font-semibold">
              {profile ? '1' : '0'}
            </p>
            <p className="text-[10px] text-muted-foreground">Profil</p>
          </div>
        </div>

        {/* Export Button */}
        <Button
          variant="outline"
          className="w-full justify-start gap-2 h-auto py-3"
          onClick={handleExportData}
          disabled={isExporting}
        >
          {isExporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <div className="flex-1 text-left">
            <p className="font-medium text-sm">Eksportuj moje dane</p>
            <p className="text-[10px] text-muted-foreground">
              Pobierz wszystkie dane w formacie JSON
            </p>
          </div>
          <FileJson className="w-4 h-4 text-muted-foreground" />
        </Button>

        {/* Delete Account */}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="outline"
              className="w-full justify-start gap-2 h-auto py-3 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="w-4 h-4" />
              <div className="flex-1 text-left">
                <p className="font-medium text-sm">Usuń konto</p>
                <p className="text-[10px] opacity-70">
                  Nieodwracalnie usuń wszystkie dane
                </p>
              </div>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display">
                Czy na pewno chcesz usunąć konto?
              </AlertDialogTitle>
              <AlertDialogDescription className="font-body space-y-2">
                <p>Ta operacja jest <strong>nieodwracalna</strong>. Usunięte zostaną:</p>
                <ul className="list-disc list-inside pl-2 space-y-1">
                  <li>Twój profil i ustawienia</li>
                  <li>Wszystkie wpisy dziennika ({entries.length})</li>
                  <li>Historia cykli ({cycles.length})</li>
                  <li>Rozmowy z Luną</li>
                  <li>Wszystkie inne dane powiązane z kontem</li>
                </ul>
                <p className="pt-2 text-xs">
                  Zalecamy najpierw wyeksportować swoje dane.
                </p>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="font-body">Anuluj</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90 font-body"
              >
                {isDeleting ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Tak, usuń konto
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Privacy Policy Link */}
        <a
          href="/privacy"
          className="block text-center text-xs text-muted-foreground hover:text-primary transition-colors font-body pt-2"
        >
          Przeczytaj Politykę Prywatności →
        </a>
      </CardContent>
    </Card>
  );
}
