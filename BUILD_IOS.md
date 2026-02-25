# 📱 Instrukcja budowania aplikacji iOS dla testów na iPhone

## ⚠️ Ważne: Wymagania

Aplikację iOS można zbudować **TYLKO na macOS** z Xcode. Na Windows nie ma możliwości bezpośredniego zbudowania aplikacji iOS.

## Opcje uruchomienia na iPhone

### Opcja 1: Fizyczny Mac (najprościej) ✅

Jeśli masz dostęp do Maca (MacBook, iMac, Mac Mini):

1. **Przygotuj projekt na Macu:**
   ```bash
   # Sklonuj repozytorium na Macu
   git clone <URL_REPO>
   cd apple-app-maker
   
   # Zainstaluj zależności
   npm install
   
   # Zbuduj aplikację
   npm run build
   ```

2. **Zainstaluj Xcode:**
   - Otwórz App Store na Macu
   - Zainstaluj Xcode (bezpłatne, ale duże ~15GB)
   - Otwórz Xcode raz i zaakceptuj licencję

3. **Dodaj platformę iOS:**
   ```bash
   npx cap add ios
   npx cap sync ios
   ```

4. **Otwórz w Xcode:**
   ```bash
   npx cap open ios
   ```

5. **Skonfiguruj Signing w Xcode:**
   - W Xcode: Wybierz projekt `App` → `Signing & Capabilities`
   - Zaloguj się swoim Apple ID (darmowe konto Apple Developer)
   - Xcode automatycznie utworzy profil deweloperski
   - Wybierz swój Team (Twoje nazwisko)

6. **Podłącz iPhone:**
   - Podłącz iPhone kablem USB do Maca
   - Odblokuj iPhone i zatwierdź "Zaufaj temu komputerowi"
   - W Xcode wybierz swój iPhone z listy urządzeń

7. **Zbuduj i zainstaluj:**
   - Kliknij przycisk Run (▶️) w Xcode
   - Aplikacja zostanie zbudowana i zainstalowana na iPhone
   - Na iPhone: Ustawienia → Ogólne → VPN i zarządzanie urządzeniem → Zaufaj deweloperowi

### Opcja 2: TestFlight (dla większej liczby testerów) 📦

TestFlight pozwala na dystrybucję do 100 testerów bez publikacji w App Store:

1. **Wymagane:**
   - Apple Developer Account (płatne $99/rok) - lub darmowe dla pierwszych testów (Opcja 1)
   - Mac z Xcode

2. **Kroki w Xcode:**
   - Product → Archive (zbuduj archiwum)
   - Window → Organizer → Distribute App
   - Wybierz "App Store Connect"
   - Wybierz "Upload"
   - Podaj informacje o aplikacji

3. **W App Store Connect:**
   - Przejdź do https://appstoreconnect.apple.com
   - Dodaj aplikację (jeśli pierwsza)
   - Przejdź do TestFlight
   - Dodaj testerów (email lub link publiczny)
   - Testerzy otrzymają link do zainstalowania aplikacji

### Opcja 3: EAS Build (Expo) - w chmurze ☁️

Alternatywa dla Capacitor - wymaga konwersji projektu. Nie zalecane dla istniejącego projektu Capacitor.

### Opcja 4: GitHub Actions z macOS Runner (zaawansowane) 🔧

Można skonfigurować automatyczne budowanie w chmurze, ale to wymaga:
- Repozytorium GitHub
- Konfiguracja workflow
- Apple Developer Account

## 🎯 Najszybsza droga (Opcja 1 - bezpłatna)

**Jeśli masz Mac lub możesz użyć Maca:**

1. `npm run build`
2. `npx cap add ios && npx cap sync ios`
3. `npx cap open ios`
4. W Xcode: Zaloguj się Apple ID → Podłącz iPhone → Run

**Czas: ~30 minut (z instalacją Xcode)**

## 📝 Ważne ustawienia przed budowaniem

Aplikacja jest już skonfigurowana do produkcji:
- ✅ Sekcja `server` została usunięta z `capacitor.config.json`
- ✅ Aplikacja używa lokalnych plików z folderu `dist/`
- ✅ Łączy się z Supabase w chmurze (przez zmienne środowiskowe)

## 🔑 Zmienne środowiskowe

Upewnij się, że masz plik `.env` z:
```env
VITE_SUPABASE_URL=https://twoj-projekt.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=twoj-klucz-publiczny
```

Lub ustaw je w Xcode (dla budowania natywnego będą wbudowane w kod).

## ⚡ Szybkie testowanie na iOS (bez Maca)

Jeśli nie masz Maca, możesz:
1. Użyć usługi jak MacStadium (płatne, ~$50/mies)
2. Poprosić znajomego z Maciem o zbudowanie
3. Wypożyczyć Mac (niektóre wypożyczalnie sprzętu)

---

**Dla testów lokalnych na Windows:** Możesz testować w przeglądarce w trybie mobilnym (F12 → Device Mode).

