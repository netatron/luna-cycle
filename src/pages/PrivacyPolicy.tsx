import { Link } from 'react-router-dom';
import { ChevronLeft, Shield, Database, Lock, Trash2, Download, Mail } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PatternBackground } from '@/components/ui/PatternBackground';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen relative">
      <PatternBackground phase="bloom" />
      
      <div className="relative z-10 p-4 md:p-6 space-y-5 pb-24 max-w-2xl mx-auto">
        {/* Header */}
        <header className="flex items-center gap-3 pt-2">
          <Link 
            to="/profile"
            className="w-10 h-10 rounded-full bg-card/80 border border-border/50 flex items-center justify-center hover:bg-card transition-colors active:scale-95"
          >
            <ChevronLeft className="w-5 h-5 text-muted-foreground" />
          </Link>
          <div className="flex-1">
            <h1 className="text-xl font-display font-semibold">
              Polityka Prywatności
            </h1>
            <p className="text-xs text-muted-foreground">
              Ostatnia aktualizacja: styczeń 2026
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary" />
          </div>
        </header>

        {/* Intro */}
        <Card className="bg-card/50 border-muted">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground font-body leading-relaxed">
              Twoja prywatność jest dla nas niezwykle ważna. Cycle Seasons została stworzona z myślą o bezpieczeństwie Twoich najbardziej intymnych danych. Poniżej wyjaśniamy, jak zbieramy, przechowujemy i chronimy Twoje informacje.
            </p>
          </CardContent>
        </Card>

        {/* Data Collection */}
        <Card className="bg-card/50 border-muted">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
              <Database className="w-4 h-4 text-primary" />
              Jakie dane zbieramy
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2 text-sm text-muted-foreground font-body">
              <p><strong className="text-foreground">Dane konta:</strong> adres email, imię (opcjonalnie)</p>
              <p><strong className="text-foreground">Dane cyklu:</strong> data rozpoczęcia cyklu, długość cyklu</p>
              <p><strong className="text-foreground">Wpisy dziennika:</strong> emocje, poziom energii, krwawienie, śluz szyjkowy, objawy fizyczne, notatki</p>
              <p><strong className="text-foreground">Preferencje:</strong> motyw aplikacji, styl powiadomień, intencje</p>
              <p><strong className="text-foreground">Rozmowy z Luną:</strong> historia czatów z asystentem AI</p>
            </div>
          </CardContent>
        </Card>

        {/* Data Purpose */}
        <Card className="bg-card/50 border-muted">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary" />
              Jak wykorzystujemy Twoje dane
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul className="space-y-2 text-sm text-muted-foreground font-body list-disc list-inside">
              <li>Obliczanie faz cyklu i przewidywanie następnych okresów</li>
              <li>Personalizacja doświadczenia w aplikacji</li>
              <li>Generowanie spersonalizowanych refleksji AI</li>
              <li>Wykrywanie wzorców w Twoim samopoczuciu</li>
              <li>Wysyłanie powiadomień (jeśli włączone)</li>
            </ul>
            <p className="text-xs text-muted-foreground pt-2 border-t border-muted">
              <strong>Nigdy nie:</strong> sprzedajemy Twoich danych, nie udostępniamy ich reklamodawcom, nie wykorzystujemy do celów marketingowych osób trzecich.
            </p>
          </CardContent>
        </Card>

        {/* Data Security */}
        <Card className="bg-card/50 border-muted">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              Bezpieczeństwo danych
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground font-body">
            <p>• Wszystkie dane są szyfrowane podczas przesyłania (TLS/SSL)</p>
            <p>• Baza danych jest chroniona zasadami Row Level Security (RLS)</p>
            <p>• Każda użytkowniczka ma dostęp tylko do swoich własnych danych</p>
            <p>• Hasła są hashowane i nigdy nie przechowujemy ich w formie jawnej</p>
            <p>• Regularne audyty bezpieczeństwa infrastruktury</p>
          </CardContent>
        </Card>

        {/* Your Rights */}
        <Card className="bg-card/50 border-muted">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
              <Download className="w-4 h-4 text-primary" />
              Twoje prawa (GDPR)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2 text-sm text-muted-foreground font-body">
              <p><strong className="text-foreground">Prawo dostępu:</strong> Możesz w każdej chwili wyeksportować wszystkie swoje dane.</p>
              <p><strong className="text-foreground">Prawo do usunięcia:</strong> Możesz usunąć swoje konto i wszystkie powiązane dane.</p>
              <p><strong className="text-foreground">Prawo do sprostowania:</strong> Możesz edytować swoje dane w dowolnym momencie.</p>
              <p><strong className="text-foreground">Prawo do przenoszenia:</strong> Eksport danych w formacie JSON.</p>
              <p><strong className="text-foreground">Prawo do wycofania zgody:</strong> Możesz wycofać zgodę na przetwarzanie danych.</p>
            </div>
            <p className="text-xs text-muted-foreground pt-2 border-t border-muted">
              Wszystkie te opcje znajdziesz w sekcji "Prywatność i dane" w ustawieniach profilu.
            </p>
          </CardContent>
        </Card>

        {/* Data Deletion */}
        <Card className="bg-card/50 border-muted">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-primary" />
              Usuwanie danych
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground font-body">
            <p>Po usunięciu konta:</p>
            <ul className="list-disc list-inside space-y-1 pl-2">
              <li>Wszystkie Twoje dane są natychmiast usuwane</li>
              <li>Usunięcie jest nieodwracalne</li>
              <li>Nie przechowujemy kopii zapasowych danych osobowych dłużej niż 30 dni</li>
            </ul>
          </CardContent>
        </Card>

        {/* Cookies */}
        <Card className="bg-card/50 border-muted">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-body font-medium">
              Pliki cookie
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground font-body">
            <p>Używamy tylko niezbędnych plików cookie do:</p>
            <ul className="list-disc list-inside space-y-1 pl-2">
              <li>Utrzymania sesji logowania</li>
              <li>Zapamiętania preferencji interfejsu (np. stan sidebaru)</li>
            </ul>
            <p className="pt-2">Nie używamy plików cookie do śledzenia, reklam ani analityki.</p>
          </CardContent>
        </Card>

        {/* Contact */}
        <Card className="bg-card/50 border-muted">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-body font-medium flex items-center gap-2">
              <Mail className="w-4 h-4 text-primary" />
              Kontakt
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground font-body">
            <p>W sprawach dotyczących prywatności skontaktuj się z nami:</p>
            <p className="mt-2">
              <strong className="text-foreground">Email:</strong> privacy@cycleseasons.app
            </p>
          </CardContent>
        </Card>

        <p className="text-center text-[10px] text-muted-foreground/60 font-body pb-4">
          Cycle Seasons — Twoja prywatność jest dla nas święta ✨
        </p>
      </div>
    </div>
  );
}
