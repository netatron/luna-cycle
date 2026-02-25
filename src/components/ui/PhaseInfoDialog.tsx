import { useState, useCallback, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { Phase } from '@/lib/cycle-utils';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PhaseInfoDialogProps {
  phase: Phase;
  trigger?: React.ReactNode;
  className?: string;
  onPhaseChange?: (phase: Phase) => void;
}

const phaseNames: Record<Phase, string> = {
  rest: 'Zima',
  bloom: 'Wiosna',
  abundance: 'Lato',
  integration: 'Jesień',
};

const allPhases: Phase[] = ['rest', 'bloom', 'abundance', 'integration'];

const phaseContent: Record<Phase, {
  title: string;
  subtitle: string;
  essence: string;
  intro: string[];
  supportsTitle: string;
  supports: string[];
  ignoreTitle: string;
  ignoreEffects: string[];
  summary: string[];
}> = {
  rest: {
    title: "WEWNĘTRZNA ZIMA",
    subtitle: "(menstruacja)",
    essence: "Cisza • Regeneracja • Wizje",
    intro: [
      "Wewnętrzna Zima to Twój moment świętego zatrzymania.",
      "Energia naturalnie cofa się do środka, ciało domaga się ciepła, miękkości i spokoju.",
      "Możesz odczuwać potrzebę wyciszenia, samotności i głębokiego kontaktu z intuicją.",
      "To czas, w którym zasłona się podnosi.",
      "Wglądy są wyraźniejsze, symbole czytelniejsze, a prawda o Tobie bliższa niż kiedykolwiek w cyklu."
    ],
    supportsTitle: "CO WSPIERA TEN CZAS I CZEGO POTRZEBUJESZ",
    supports: [
      "cisza i przestrzeń tylko dla siebie",
      "więcej snu i prawdziwej regeneracji",
      "ciepło: koc, herbata, kąpiel, spokojny dotyk",
      "ograniczenie obowiązków i bodźców",
      "wolniejsze tempo i zgoda na pauzę",
      "łagodne rytuały (świeca, oddech, journaling)",
      "zapisywanie myśli, snów i wglądów"
    ],
    ignoreTitle: "CO MOŻESZ ODCZUWAĆ, GDY ZIGNORUJESZ TEN OKRES",
    ignoreEffects: [
      "głębokie zmęczenie, które ciągnie się przez cały cykl",
      "rozdrażnienie i nadwrażliwość emocjonalną",
      "poczucie chaosu i braku kierunku",
      "silniejszy PMS w kolejnych fazach",
      "spadek odporności i energii życiowej",
      "trudność w podejmowaniu decyzji",
      "utratę intuicyjnych wskazówek, które mogły Cię poprowadzić"
    ],
    summary: [
      "Zaopiekowanie się sobą podczas Wewnętrznej Zimy pozwala Ci wejść w cały cykl z jasnością i spokojem.",
      "To, co tutaj poczujesz, usłyszysz i zapiszesz, stanie się Twoim wewnętrznym kompasem na kolejne tygodnie.",
      "Kiedy pozwalasz sobie na zimę, nie tracisz czasu. Budujesz fundament pod pełnię swojej mocy."
    ]
  },
  bloom: {
    title: "WEWNĘTRZNA WIOSNA",
    subtitle: "(faza folikularna)",
    essence: "Odrodzenie • Jasność • Inspiracja",
    intro: [
      "Wewnętrzna Wiosna to moment, w którym życie zaczyna w Tobie pulsować na nowo.",
      "Pojawia się świeżość, lekkość, ciekawość świata i naturalna chęć działania.",
      "Twoja energia wzrasta spokojnie i stabilnie. To jej największa siła.",
      "To czas nadawania formy wizjom, które przyszły do Ciebie w Wewnętrznej Zimie."
    ],
    supportsTitle: "CO WSPIERA TEN CZAS I CZEGO POTRZEBUJESZ",
    supports: [
      "stopniowe zwiększanie aktywności",
      "lekkie planowanie i porządkowanie spraw",
      "przestrzeń na nowe pomysły i inspiracje",
      "jasne, ale elastyczne intencje",
      "porządek w otoczeniu",
      "zdrowe granice, by nie rozpraszać świeżej energii",
      "ruch, który daje lekkość i przyjemność"
    ],
    ignoreTitle: "CO MOŻESZ ODCZUWAĆ, GDY ZIGNORUJESZ TEN OKRES",
    ignoreEffects: [
      "chaos w planowaniu i działaniu",
      "rozbicie energii na zbyt wiele kierunków",
      "poczucie, że zaczynasz, ale nic nie kończysz",
      "trudność w utrzymaniu tempa w kolejnych fazach",
      "frustracja i spadek motywacji",
      "nadmierne pobudzenie prowadzące do szybkiego zmęczenia",
      "napięcie i przytłoczenie w końcówce cyklu"
    ],
    summary: [
      "Kiedy dbasz o siebie w Wewnętrznej Wiośnie, Twoja energia wzrasta w naturalnym rytmie.",
      "Dajesz sobie czas na rozkwit, a nie wymuszasz go na siłę.",
      "To, jak rozpoczniesz ten okres, zbuduje fundament Twojej pewności, kreatywności i lekkości w kolejnych fazach.",
      "Wiosna to Twoje odrodzenie. Jeśli je uszanujesz, cały cykl stanie się harmonijnym przepływem."
    ]
  },
  abundance: {
    title: "WEWNĘTRZNE LATO",
    subtitle: "(owulacja)",
    essence: "Pełnia • Ekspresja • Połączenie",
    intro: [
      "Wewnętrzne Lato to moment Twojej największej widoczności.",
      "Energia jest skierowana na zewnątrz, do ludzi, świata, relacji i działania.",
      "Możesz czuć pewność siebie, otwartość, magnetyzm i łatwość komunikacji.",
      "To czas dzielenia się sobą i wychodzenia do świata z tym, co w Tobie dojrzało."
    ],
    supportsTitle: "CO WSPIERA TEN CZAS I CZEGO POTRZEBUJESZ",
    supports: [
      "kontakt z ludźmi, rozmowy, współpraca",
      "wyrażanie siebie: mówienie, tworzenie, bycie widzianą",
      "działania wymagające odwagi i jasności",
      "celebrowanie siebie i swojego ciała",
      "przyjemność, radość, śmiech",
      "dbanie o granice, by nie dawać się ponad miarę"
    ],
    ignoreTitle: "CO MOŻESZ ODCZUWAĆ, GDY ZIGNORUJESZ TEN OKRES",
    ignoreEffects: [
      "poczucie niewykorzystanego potencjału",
      "trudność w komunikowaniu swoich potrzeb",
      "spadek pewności siebie",
      "frustrację związaną z relacjami",
      "nadmierne dawanie kosztem siebie",
      "nagłe wyczerpanie po okresie intensywności"
    ],
    summary: [
      "Wewnętrzne Lato uczy Cię, że Twoja obecność ma znaczenie.",
      "Gdy pozwalasz sobie świecić, inspirujesz nie tylko innych, ale także samą siebie.",
      "Pełnia przeżyta świadomie nie prowadzi do wypalenia, lecz do głębokiego spełnienia."
    ]
  },
  integration: {
    title: "WEWNĘTRZNA JESIEŃ",
    subtitle: "(faza lutealna)",
    essence: "Prawda • Granice • Selekcja",
    intro: [
      "Wewnętrzna Jesień to czas powrotu do siebie.",
      "Energia zaczyna się wycofywać, a Twoja percepcja staje się niezwykle przenikliwa.",
      "Łatwiej dostrzegasz, co działa, a co już nie jest z Tobą w zgodzie.",
      "To faza szczerości wobec świata i wobec siebie."
    ],
    supportsTitle: "CO WSPIERA TEN CZAS I CZEGO POTRZEBUJESZ",
    supports: [
      "upraszczanie i domykanie spraw",
      "jasne granice i mówienie «nie»",
      "selekcja zobowiązań i relacji",
      "porządkowanie przestrzeni i planów",
      "wyrażanie emocji zamiast ich tłumienia",
      "łagodność wobec zmiennego nastroju"
    ],
    ignoreTitle: "CO MOŻESZ ODCZUWAĆ, GDY ZIGNORUJESZ TEN OKRES",
    ignoreEffects: [
      "narastającą frustrację i napięcie",
      "wybuchy emocji bez jasnej przyczyny",
      "silniejszy PMS",
      "poczucie przeciążenia i braku przestrzeni",
      "trudność w odpoczynku w Zimie",
      "konflikt wewnętrzny i zewnętrzny"
    ],
    summary: [
      "Wewnętrzna Jesień jest Twoją nauczycielką prawdy.",
      "Jeśli jej posłuchasz, przygotuje Cię łagodnie do Wewnętrznej Zimy.",
      "Jeśli ją zignorujesz, prawda i tak się upomni, często w bardziej bolesny sposób.",
      "To faza, która chroni Twoją energię i uczy szacunku do własnych granic."
    ]
  }
};

const phaseColors: Record<Phase, string> = {
  rest: 'hsl(var(--phase-rest))',
  bloom: 'hsl(var(--phase-bloom))',
  abundance: 'hsl(var(--phase-abundance))',
  integration: 'hsl(var(--phase-integration))',
};

export function PhaseInfoDialog({ phase, trigger, className, onPhaseChange }: PhaseInfoDialogProps) {
  const [currentPhase, setCurrentPhase] = useState<Phase>(phase);
  const content = phaseContent[currentPhase];
  const color = phaseColors[currentPhase];
  const [currentSlide, setCurrentSlide] = useState(0);

  // Get other phases for links
  const otherPhases = allPhases.filter(p => p !== currentPhase);

  const handlePhaseClick = (newPhase: Phase) => {
    setCurrentPhase(newPhase);
    onPhaseChange?.(newPhase);
    // Reset to first slide when changing phase
    emblaApi?.scrollTo(0);
    setCurrentSlide(0);
  };
  
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: false,
    align: 'center',
  });

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCurrentSlide(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  // Set up the select callback when emblaApi is available
  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect);
    onSelect();
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  const slides = [
    // Slide 1: Intro
    {
      title: null,
      content: (
        <div className="space-y-3 overflow-hidden">
          <p className="text-center text-sm font-medium italic break-words" style={{ color }}>
            {content.essence}
          </p>
          <div className="space-y-2">
            {content.intro.map((text, i) => (
              <p key={i} className="text-[13px] text-foreground/90 leading-relaxed break-words">
                {text}
              </p>
            ))}
          </div>
        </div>
      )
    },
    // Slide 2: Supports
    {
      title: content.supportsTitle,
      content: (
        <ul className="space-y-2 overflow-hidden">
          {content.supports.map((item, i) => (
            <li key={i} className="text-[13px] text-foreground/80 flex items-start gap-2">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
              <span className="break-words">{item}</span>
            </li>
          ))}
        </ul>
      )
    },
    // Slide 3: Ignore effects
    {
      title: content.ignoreTitle,
      content: (
        <ul className="space-y-2 overflow-hidden">
          {content.ignoreEffects.map((item, i) => (
            <li key={i} className="text-[13px] text-foreground/60 flex items-start gap-2">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-muted-foreground/40 flex-shrink-0" />
              <span className="break-words">{item}</span>
            </li>
          ))}
        </ul>
      )
    },
    // Slide 4: Summary + Other seasons links
    {
      title: null,
      content: (
        <div className="space-y-4 overflow-hidden">
          <div className="bg-muted/30 rounded-lg p-3 space-y-2">
            {content.summary.map((text, i) => (
              <p key={i} className="text-[13px] text-foreground/90 leading-relaxed break-words">
                {text}
              </p>
            ))}
          </div>
          
          {/* Links to other phases */}
          <div className="pt-2 border-t border-border/30">
            <p className="text-[11px] text-muted-foreground text-center mb-2">
              Poznaj pozostałe fazy:
            </p>
            <div className="flex justify-center gap-2 flex-wrap">
              {otherPhases.map((p) => (
                <button
                  key={p}
                  onClick={() => handlePhaseClick(p)}
                  className="px-3 py-1.5 text-[12px] rounded-full border border-border/50 hover:border-foreground/30 hover:bg-muted/50 transition-colors"
                  style={{ 
                    borderColor: `hsl(var(--phase-${p}) / 0.4)`,
                    color: `hsl(var(--phase-${p}))` 
                  }}
                >
                  {phaseContent[p].subtitle.replace(/[()]/g, '')}
                </button>
              ))}
            </div>
          </div>
        </div>
      )
    }
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger || (
          <button 
            className={cn(
              "w-5 h-5 rounded-full border border-foreground/30 flex items-center justify-center hover:border-foreground/60 hover:bg-foreground/10 transition-colors",
              className
            )}
            aria-label="Informacje o fazie"
          >
            <span className="text-[11px] font-semibold text-foreground/70">?</span>
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="!w-[calc(100vw-2rem)] !max-w-md p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="px-4 pt-5 pb-3 border-b border-border/50">
          <DialogTitle className="text-center pr-6">
            <span className="block text-base font-display" style={{ color }}>
              {content.title}
            </span>
            <span className="block text-xs text-muted-foreground font-body">
              {content.subtitle}
            </span>
          </DialogTitle>
        </DialogHeader>
        
        {/* Carousel */}
        <div className="relative overflow-hidden">
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex">
              {slides.map((slide, index) => (
                <div 
                  key={index} 
                  className="flex-[0_0_100%] min-w-0 px-4 py-4 overflow-y-auto max-h-[55vh]"
                >
                  {slide.title && (
                    <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-3 text-center">
                      {slide.title}
                    </h4>
                  )}
                  <div className="min-h-[180px] overflow-hidden">
                    {slide.content}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation arrows */}
          <button
            onClick={scrollPrev}
            className={cn(
              "absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-background/80 border border-border/50 transition-opacity",
              currentSlide === 0 ? "opacity-30 cursor-default" : "opacity-100 hover:bg-muted"
            )}
            disabled={currentSlide === 0}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={scrollNext}
            className={cn(
              "absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-background/80 border border-border/50 transition-opacity",
              currentSlide === slides.length - 1 ? "opacity-30 cursor-default" : "opacity-100 hover:bg-muted"
            )}
            disabled={currentSlide === slides.length - 1}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Dots indicator */}
        <div className="flex justify-center gap-2 pb-5">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => emblaApi?.scrollTo(index)}
              className={cn(
                "w-2 h-2 rounded-full transition-all",
                currentSlide === index 
                  ? "w-6" 
                  : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
              )}
              style={currentSlide === index ? { backgroundColor: color } : undefined}
            />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
