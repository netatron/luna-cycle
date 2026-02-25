# 🌙 Luna Cycle

**Twoja towarzyszka w odkrywaniu rytmu cyklu.**

Luna Cycle to aplikacja mobilna dla kobiet, której sercem jest AI companion — ciepła, spokojna przyjaciółka, która słucha, normalizuje i jest po prostu obecna.

---

## 📱 Typ aplikacji

- **Mobile-first** — zoptymalizowana dla iOS i Android
- **Natywna** — gotowa do App Store i Google Play przez Capacitor
- **Relacyjna** — nie narzędzie, ale towarzyszka

---

## ✨ Główne funkcje

### 1. Luna — AI Companion
- Ciepła, spokojna przyjaciółka (nie asystentka, nie terapeutka)
- Słucha więcej niż mówi
- Krótkie, obecne odpowiedzi (2-4 zdania)
- Normalizuje emocje zamiast je "naprawiać"
- Pamięta kontekst rozmowy

### 2. Quick Check-in (30 sekund)
- Emocje — chipy multi-select
- Energia — slider 1-10
- Krwawienie — 5 opcji
- Śluz szyjkowy — 5 opcji
- Objawy fizyczne — chipy
- Opcjonalna notatka

### 3. Insights — Wzorce
- Wykres energii w cyklu
- Mapa emocji per dzień
- Średnie per fazę
- AI odnosi się do wzorców w rozmowie

### 4. Monthly Letter
- List od Luny podsumowujący cykl
- Bez statystyk, bez wykresów
- Ciepły, osobisty ton
- Pełnoekranowe doświadczenie czytania

### 5. Cztery Fazy Energii
- **Odpoczynek** (dni 1-7) — cisza, regeneracja
- **Wyłonienie** (dni 8-14) — wzrost, nowe początki
- **Ekspresja** (dni 15-21) — pełnia, działanie
- **Integracja** (dni 22-28) — refleksja, przygotowanie

### 6. Dni Przejściowe
- Subtelne oznaczenie w UI
- AI wolniejsza, łagodniejsza
- Normalizacja zmienności

---

## 🛠 Stack technologiczny

| Warstwa | Technologia |
|---------|-------------|
| Frontend | React 18 + TypeScript |
| Stylowanie | Tailwind CSS |
| Komponenty | shadcn/ui |
| Animacje | Framer Motion |
| Wykresy | Recharts |
| Backend | Lovable Cloud (Supabase) |
| AI | Lovable AI Gateway (Gemini) |
| Mobile | Capacitor |

---

## 📲 Budowanie aplikacji natywnej

### Wymagania
- Node.js 18+
- Xcode (dla iOS) — tylko macOS
- Android Studio (dla Android)

### Kroki

```bash
# 1. Sklonuj repozytorium
git clone <YOUR_GIT_URL>
cd luna-cycle

# 2. Zainstaluj zależności
npm install

# 3. Zbuduj projekt
npm run build

# 4. Dodaj platformy
npx cap add ios
npx cap add android

# 5. Zsynchronizuj
npx cap sync

# 6. Otwórz w IDE
npx cap open ios      # Otwiera Xcode
npx cap open android  # Otwiera Android Studio
```

### Produkcja

Przed wydaniem:
1. Zmień `server.url` w `capacitor.config.json` na pustą string lub usuń całą sekcję `server`
2. Przebuduj: `npm run build && npx cap sync`
3. W Xcode/Android Studio ustaw signing i zbuduj release

---

## 🗄 Baza danych

### Tabele
- `profiles` — dane użytkowniczek
- `journal_entries` — check-iny z emocjami, energią, fizjologią
- `chat_messages` — historia rozmów z Luną
- `cycles` — historia cykli

### RLS
Wszystkie tabele mają Row Level Security — użytkowniczka widzi tylko swoje dane.

---

## 🔒 Bezpieczeństwo AI

Luna:
- **Jest** przyjaciółką, nie terapeutką
- **Nie jest** romantyczna ani ekskluzywna
- **Nie** diagnozuje, nie poucza, nie optymalizuje
- **Rzadko** sugeruje pomoc profesjonalną (tylko w kryzysie)
- **Zawsze** normalizuje emocje

---

## 📋 Czego NIE ma (celowo)

- ❌ Społeczność / komentarze
- ❌ Gamifikacja / osiągnięcia
- ❌ Porównania z innymi
- ❌ Moduły edukacyjne
- ❌ Coaching / produktywność

---

## 🚀 Status

**MVP relacyjne gotowe do soft launch.**

Aplikacja jest kompletna jako pierwsza publiczna wersja — cicha, stabilna obecność, do której można wracać.

---

## 📄 Licencja

Projekt prywatny. Wszelkie prawa zastrzeżone.

---

*Zbudowane z 🌙 w Lovable*
