import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PatternBackground, GoldAccent } from '@/components/ui/PatternBackground';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import { Leaf, Sparkles, ArrowLeft } from 'lucide-react';

const authSchema = z.object({
  email: z.string().email('Wprowadź poprawny adres email'),
  password: z.string().min(6, 'Hasło musi mieć minimum 6 znaków'),
  displayName: z.string().min(2, 'Imię musi mieć minimum 2 znaki').optional(),
  privacyConsent: z.boolean().optional(),
});

const resetEmailSchema = z.object({
  email: z.string().email('Wprowadź poprawny adres email'),
});

const newPasswordSchema = z.object({
  password: z.string().min(6, 'Hasło musi mieć minimum 6 znaków'),
  confirmPassword: z.string().min(6, 'Hasło musi mieć minimum 6 znaków'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Hasła muszą być identyczne",
  path: ["confirmPassword"],
});

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export default function Auth() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'reset' ? 'reset' : 'login';
  
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { signIn, signUp, user, resetPassword, updatePassword } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      navigate('/home');
    }
  }, [user, navigate]);

  const validate = () => {
    try {
      if (mode === 'forgot') {
        resetEmailSchema.parse({ email });
      } else if (mode === 'reset') {
        newPasswordSchema.parse({ password, confirmPassword });
      } else {
        authSchema.parse({
          email,
          password,
          displayName: mode === 'register' ? displayName : undefined,
          privacyConsent: mode === 'register' ? privacyConsent : undefined,
        });
        
        // Additional check for privacy consent on registration
        if (mode === 'register' && !privacyConsent) {
          setErrors({ privacyConsent: 'Musisz zaakceptować politykę prywatności' });
          return false;
        }
      }
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            newErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(newErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    setLoading(true);

    try {
      if (mode === 'forgot') {
        const { error } = await resetPassword(email);
        if (error) {
          toast({
            title: 'Błąd',
            description: error.message,
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Email wysłany 📧',
            description: 'Sprawdź swoją skrzynkę i kliknij w link aby zresetować hasło.',
          });
          setMode('login');
        }
      } else if (mode === 'reset') {
        const { error } = await updatePassword(password);
        if (error) {
          toast({
            title: 'Błąd',
            description: error.message,
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Hasło zmienione! 🌙',
            description: 'Możesz się teraz zalogować nowym hasłem.',
          });
          navigate('/home');
        }
      } else if (mode === 'login') {
        const { error } = await signIn(email, password);
        if (error) {
          toast({
            title: 'Błąd logowania',
            description: error.message === 'Invalid login credentials' 
              ? 'Nieprawidłowy email lub hasło' 
              : error.message,
            variant: 'destructive',
          });
        }
      } else {
        const { error } = await signUp(email, password, displayName);
        if (error) {
          toast({
            title: 'Błąd rejestracji',
            description: error.message.includes('already registered')
              ? 'Ten email jest już zarejestrowany'
              : error.message,
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Witaj w Cycle Seasons! 🌿',
            description: 'Twoje konto zostało utworzone. Możesz się teraz zalogować.',
          });
          setMode('login');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    switch (mode) {
      case 'forgot': return 'Odzyskaj hasło';
      case 'reset': return 'Ustaw nowe hasło';
      case 'register': return 'Dołącz do nas';
      default: return 'Witaj z powrotem';
    }
  };

  const getDescription = () => {
    switch (mode) {
      case 'forgot': return 'Wyślemy Ci link do resetowania hasła';
      case 'reset': return 'Wprowadź swoje nowe hasło';
      case 'register': return 'Rozpocznij odkrywanie swojego rytmu';
      default: return 'Kontynuuj swoją duchową podróż';
    }
  };

  const getButtonText = () => {
    switch (mode) {
      case 'forgot': return 'Wyślij link';
      case 'reset': return 'Zmień hasło';
      case 'register': return 'Stwórz konto';
      default: return 'Zaloguj się';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <PatternBackground phase="bloom" />
      
      <div className="w-full max-w-md relative z-10 animate-fade-in-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4">
            <GoldAccent className="w-16 h-16 animate-breathe" />
          </div>
          <h1 className="text-3xl font-display font-semibold text-gradient-ritual">
            Cycle Seasons
          </h1>
          <p className="text-muted-foreground font-body mt-2 italic flex items-center justify-center gap-2">
            <Leaf className="w-3 h-3 text-accent" />
            Rytuał · Wellbeing · Self-care
            <Leaf className="w-3 h-3 text-accent transform scale-x-[-1]" />
          </p>
        </div>

        <Card className="border border-border/50 shadow-ritual bg-card/90 backdrop-blur-sm">
          <CardHeader className="text-center">
            {(mode === 'forgot' || mode === 'reset') && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrors({});
                }}
                className="absolute left-4 top-4 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <CardTitle className="font-display text-xl">
              {getTitle()}
            </CardTitle>
            <CardDescription className="font-body">
              {getDescription()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div className="space-y-2">
                  <Label htmlFor="displayName" className="font-body">
                    Jak mamy Cię nazywać?
                  </Label>
                  <Input
                    id="displayName"
                    type="text"
                    placeholder="Twoje imię"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="bg-background/50"
                  />
                  {errors.displayName && (
                    <p className="text-sm text-destructive">{errors.displayName}</p>
                  )}
                </div>
              )}
              
              {mode !== 'reset' && (
                <div className="space-y-2">
                  <Label htmlFor="email" className="font-body">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="twoj@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-background/50"
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive">{errors.email}</p>
                  )}
                </div>
              )}
              
              {(mode === 'login' || mode === 'register' || mode === 'reset') && (
                <div className="space-y-2">
                  <Label htmlFor="password" className="font-body">
                    {mode === 'reset' ? 'Nowe hasło' : 'Hasło'}
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-background/50"
                  />
                  {errors.password && (
                    <p className="text-sm text-destructive">{errors.password}</p>
                  )}
                </div>
              )}

              {mode === 'reset' && (
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="font-body">
                    Potwierdź hasło
                  </Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-background/50"
                  />
                  {errors.confirmPassword && (
                    <p className="text-sm text-destructive">{errors.confirmPassword}</p>
                  )}
                </div>
              )}

              {/* Privacy Consent for Registration */}
              {mode === 'register' && (
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <Checkbox
                      id="privacyConsent"
                      checked={privacyConsent}
                      onCheckedChange={(checked) => setPrivacyConsent(checked === true)}
                      className="mt-1"
                    />
                    <Label htmlFor="privacyConsent" className="font-body text-sm text-muted-foreground leading-relaxed cursor-pointer">
                      Akceptuję{' '}
                      <Link 
                        to="/privacy" 
                        className="text-primary hover:underline"
                        target="_blank"
                      >
                        Politykę Prywatności
                      </Link>{' '}
                      i wyrażam zgodę na przetwarzanie moich danych osobowych.
                    </Label>
                  </div>
                  {errors.privacyConsent && (
                    <p className="text-sm text-destructive">{errors.privacyConsent}</p>
                  )}
                </div>
              )}

              <Button
                type="submit" 
                className="w-full bg-gradient-sacred hover:opacity-90 transition-opacity font-body"
                disabled={loading}
              >
                {loading ? (
                  <Sparkles className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                {getButtonText()}
              </Button>
            </form>

            {mode === 'login' && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setErrors({});
                  }}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors font-body"
                >
                  Zapomniałaś hasła?
                </button>
              </div>
            )}

            {(mode === 'login' || mode === 'register') && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    setErrors({});
                  }}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors font-body"
                >
                  {mode === 'login' 
                    ? 'Nie masz konta? Zarejestruj się' 
                    : 'Masz już konto? Zaloguj się'}
                </button>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6 font-body">
          Twoja prywatność jest dla nas święta. ✨
        </p>
      </div>
    </div>
  );
}
