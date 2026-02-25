import { differenceInDays, format, startOfDay } from 'date-fns';
import { pl } from 'date-fns/locale';

export type Phase = 'rest' | 'bloom' | 'abundance' | 'integration';
export type CycleConfidenceLevel = 'known' | 'unknown' | 'learning';

export interface PhaseInfo {
  id: Phase;
  name: string;
  namePl: string;
  days: [number, number];
  color: string;
  qualities: string[];
  affirmations: string[];
  emoji: string;
  guidance: string[];
  reflectionQuestions?: string[];
  archetypeDescription?: string;
}

export interface AdaptivePhaseInfo extends PhaseInfo {
  isEstimated: boolean;
}

export interface CycleConfig {
  cycleLength: number;
  cycleLengthUserProvided: number | null;
  cycleIsEstimated: boolean;
  confidenceLevel: CycleConfidenceLevel;
  lastPeriodStartDate: Date | null;
}

// Transition thresholds per phase change
export const TRANSITION_THRESHOLDS = {
  winter_to_spring: 2,
  spring_to_summer: 1,
  summer_to_autumn: 2,
  autumn_to_winter: 3,
} as const;

// Get next phase transition key
function getTransitionKey(currentPhase: Phase): keyof typeof TRANSITION_THRESHOLDS {
  switch (currentPhase) {
    case 'rest': return 'winter_to_spring';
    case 'bloom': return 'spring_to_summer';
    case 'abundance': return 'summer_to_autumn';
    case 'integration': return 'autumn_to_winter';
  }
}

// Get next phase
export function getNextPhase(currentPhase: Phase): Phase {
  switch (currentPhase) {
    case 'rest': return 'bloom';
    case 'bloom': return 'abundance';
    case 'abundance': return 'integration';
    case 'integration': return 'rest';
  }
}

/**
 * Calculate adaptive phase boundaries based on cycle length
 * Base for 28-day cycle: Winter 5, Spring 6, Summer 5, Autumn 12
 * 
 * Proportional scaling:
 * - Winter: 5 days (fixed)
 * - Summer: 5 days (fixed)  
 * - Autumn: ~43% of cycle
 * - Spring: remainder
 */
export function calculatePhaseBoundaries(cycleLength: number): { 
  winter: [number, number]; 
  spring: [number, number]; 
  summer: [number, number]; 
  autumn: [number, number]; 
} {
  const winterLength = 5; // Fixed
  const summerLength = 5; // Fixed (changed from 3)
  const autumnLength = Math.round(cycleLength * 0.43); // ~43% of cycle
  const springLength = cycleLength - winterLength - summerLength - autumnLength; // Remainder

  const winterEnd = winterLength;
  const springEnd = winterEnd + springLength;
  const summerEnd = springEnd + summerLength;
  const autumnEnd = cycleLength;

  return {
    winter: [1, winterEnd],
    spring: [winterEnd + 1, springEnd],
    summer: [springEnd + 1, summerEnd],
    autumn: [summerEnd + 1, autumnEnd],
  };
}

/**
 * Build PHASES array dynamically based on cycle length
 */
export function buildPhases(cycleLength: number = 28): PhaseInfo[] {
  const boundaries = calculatePhaseBoundaries(cycleLength);
  
  return [
    {
      id: 'rest' as Phase,
      name: 'Winter',
      namePl: 'Wewnętrzna Zima',
      days: boundaries.winter,
      color: 'phase-rest',
      qualities: ['Cisza', 'Regeneracja', 'Introspekcja', 'Odpuszczanie'],
      affirmations: [
        'W ciszy odnajduję swoją siłę.',
        'Pozwalam sobie po prostu być.',
        'Mój odpoczynek jest produktywny.',
        'Ufam rytmowi mojego ciała.',
      ],
      emoji: '',
      guidance: [
        'Zwolnij tempo',
        'Pozwól sobie na odpoczynek',
        'Słuchaj ciała',
        'Odłóż wielkie decyzje',
      ],
      reflectionQuestions: [
        'Czego teraz naprawdę potrzebuję?',
        'Co chcę odpuścić wraz z tym cyklem?',
        'Jakie sny mnie ostatnio odwiedzają?',
        'Gdzie w ciele czuję ciszę?',
      ],
      archetypeDescription: 'To czas uśpionej ziemi — głębokiego odpoczynku i regeneracji. Twoje ciało prosi o zwolnienie. W tej ciszy rodzi się mądrość nowego cyklu.',
    },
    {
      id: 'bloom' as Phase,
      name: 'Spring',
      namePl: 'Wewnętrzna Wiosna',
      days: boundaries.spring,
      color: 'phase-bloom',
      qualities: ['Wzrost', 'Nowe początki', 'Kreatywność', 'Ciekawość'],
      affirmations: [
        'Otwieram się na nowe możliwości.',
        'Moja energia rośnie z każdym dniem.',
        'Jestem gotowa na nowe początki.',
        'Kreatywność płynie przeze mnie.',
      ],
      emoji: '',
      guidance: [
        'Zacznij nowe projekty',
        'Planuj i organizuj',
        'Eksploruj możliwości',
        'Otwórz się na inspirację',
      ],
      reflectionQuestions: [
        'Co chce się dziś narodzić?',
        'Jakie marzenie prosi o uwagę?',
        'Gdzie czuję rosnącą energię?',
        'Na co jestem dziś ciekawa?',
      ],
      archetypeDescription: 'Jak pączki przebijające się przez zimną ziemię — budzisz się. To czas rosnącej energii, ciekawości i otwierania się na nowe możliwości.',
    },
    {
      id: 'abundance' as Phase,
      name: 'Summer',
      namePl: 'Wewnętrzne Lato',
      days: boundaries.summer,
      color: 'phase-abundance',
      qualities: ['Pełnia', 'Działanie', 'Manifestacja', 'Ekspansja'],
      affirmations: [
        'Wyrażam siebie z odwagą.',
        'Moja obecność ma znaczenie.',
        'Działam z serca i z pasją.',
        'Celebruję swoją pełnię.',
      ],
      emoji: '',
      guidance: [
        'Działaj odważnie',
        'Komunikuj potrzeby',
        'Celebruj sukcesy',
        'Dziel się z innymi',
      ],
      reflectionQuestions: [
        'Co chcę dziś wyrazić?',
        'Gdzie czuję swoją pełnię?',
        'Komu mogę dziś dać swoje światło?',
        'Co celebruję w sobie?',
      ],
      archetypeDescription: 'Jesteś w pełni swojej mocy — jak słońce w zenicie. To czas ekspresji, działania i dzielenia się swoim światłem ze światem.',
    },
    {
      id: 'integration' as Phase,
      name: 'Autumn',
      namePl: 'Wewnętrzna Jesień',
      days: boundaries.autumn,
      color: 'phase-integration',
      qualities: ['Refleksja', 'Rozeznanie', 'Porządkowanie', 'Przygotowanie'],
      affirmations: [
        'Przyjmuję wszystko, czym jestem.',
        'Moja mądrość wewnętrzna mnie prowadzi.',
        'Pozwalam odejść temu, co mi nie służy.',
        'Przygotowuję się na nowy cykl.',
      ],
      emoji: '',
      guidance: [
        'Podsumuj osiągnięcia',
        'Dokończ zaległe sprawy',
        'Uprość i oczyść',
        'Przygotuj się na ciszę',
      ],
      reflectionQuestions: [
        'Co z tego cyklu chcę zabrać ze sobą?',
        'Co mogę już puścić?',
        'Jaka prawda dziś do mnie przychodzi?',
        'Gdzie czuję potrzebę uproszczenia?',
      ],
      archetypeDescription: 'Jak drzewa puszczające liście — wchodzisz w czas refleksji i rozeznania. To pora porządkowania, podsumowań i przygotowania do ciszy.',
    },
  ];
}

// Default PHASES for backward compatibility (28-day cycle)
export const PHASES: PhaseInfo[] = buildPhases(28);

export const EMOTIONS = [
  { id: 'peaceful', name: 'Spokojna', emoji: '😌' },
  { id: 'joyful', name: 'Radosna', emoji: '😊' },
  { id: 'sad', name: 'Smutna', emoji: '😢' },
  { id: 'anxious', name: 'Niespokojna', emoji: '😰' },
  { id: 'tired', name: 'Zmęczona', emoji: '😴' },
  { id: 'energetic', name: 'Energiczna', emoji: '⚡' },
  { id: 'irritable', name: 'Drażliwa', emoji: '😤' },
  { id: 'grateful', name: 'Wdzięczna', emoji: '🙏' },
  { id: 'creative', name: 'Kreatywna', emoji: '✨' },
  { id: 'tender', name: 'Czuła', emoji: '💕' },
  { id: 'overwhelmed', name: 'Przytłoczona', emoji: '😵' },
  { id: 'grounded', name: 'Uziemiona', emoji: '🌳' },
] as const;

export const MOOD_EMOJIS = ['😢', '😔', '😐', '🙂', '😊'] as const;

export const BLEEDING_OPTIONS = [
  { id: 'none', label: 'Brak', emoji: '○' },
  { id: 'spotting', label: 'Plamienie', emoji: '◔' },
  { id: 'light', label: 'Lekkie', emoji: '◑' },
  { id: 'medium', label: 'Średnie', emoji: '◕' },
  { id: 'heavy', label: 'Obfite', emoji: '●' },
] as const;

export const MUCUS_OPTIONS = [
  { id: 'dry', label: 'Sucho', emoji: '○' },
  { id: 'sticky', label: 'Lepki', emoji: '◔' },
  { id: 'creamy', label: 'Kremowy', emoji: '◑' },
  { id: 'stretchy', label: 'Rozciągliwy', emoji: '◕' },
  { id: 'watery', label: 'Wodnisty', emoji: '●' },
] as const;

export const PHYSICAL_SYMPTOMS = [
  { id: 'cramps', label: 'Skurcze', emoji: '🔴' },
  { id: 'headache', label: 'Ból głowy', emoji: '🤕' },
  { id: 'bloating', label: 'Wzdęcie', emoji: '🫧' },
  { id: 'breast_tenderness', label: 'Tkliwość piersi', emoji: '💗' },
  { id: 'backache', label: 'Ból pleców', emoji: '🔙' },
  { id: 'fatigue', label: 'Zmęczenie', emoji: '😴' },
  { id: 'acne', label: 'Trądzik', emoji: '🔘' },
  { id: 'cravings', label: 'Zachcianki', emoji: '🍫' },
] as const;

export const INTENTIONS = [
  { id: 'healing', name: 'Uzdrawianie', emoji: '💚' },
  { id: 'creativity', name: 'Kreatywność', emoji: '🎨' },
  { id: 'balance', name: 'Równowaga', emoji: '⚖️' },
  { id: 'clarity', name: 'Klarowność', emoji: '✨' },
  { id: 'empowerment', name: 'Wzmocnienie', emoji: '🔥' },
] as const;

/**
 * Calculate current cycle day with optional clamping to cycle length
 */
export function getCurrentCycleDay(
  cycleStartDate: Date | string | null, 
  cycleLength: number = 28
): number {
  if (!cycleStartDate) return 1;
  
  const start = typeof cycleStartDate === 'string' 
    ? startOfDay(new Date(cycleStartDate)) 
    : startOfDay(cycleStartDate);
  const today = startOfDay(new Date());
  
  const daysDiff = differenceInDays(today, start) + 1;
  
  if (daysDiff <= 0) return 1;
  
  // Clamp to cycle length and wrap around
  return ((daysDiff - 1) % cycleLength) + 1;
}

/**
 * Get phase info for a specific day, with adaptive cycle length
 */
export function getPhaseForDay(day: number, cycleLength: number = 28): PhaseInfo {
  const phases = buildPhases(cycleLength);
  const normalizedDay = Math.max(1, Math.min(day, cycleLength));
  
  for (const phase of phases) {
    if (normalizedDay >= phase.days[0] && normalizedDay <= phase.days[1]) {
      return phase;
    }
  }
  
  return phases[0];
}

/**
 * Check if current day is in transition period based on adaptive thresholds
 */
export function isInTransitionPeriod(
  currentDay: number, 
  cycleLength: number = 28
): boolean {
  const currentPhase = getPhaseForDay(currentDay, cycleLength);
  const daysUntilNext = getDaysUntilNextPhase(currentDay, cycleLength);
  const transitionKey = getTransitionKey(currentPhase.id);
  const threshold = TRANSITION_THRESHOLDS[transitionKey];
  
  return daysUntilNext <= threshold;
}

/**
 * Legacy function for backward compatibility
 */
export function isTransitionDay(day: number, cycleLength: number = 28): boolean {
  return isInTransitionPeriod(day, cycleLength);
}

/**
 * Get days until next phase
 */
export function getDaysUntilNextPhase(currentDay: number, cycleLength: number = 28): number {
  const currentPhase = getPhaseForDay(currentDay, cycleLength);
  return Math.max(0, currentPhase.days[1] - currentDay + 1);
}

/**
 * Get transition info for current phase
 */
export function getTransitionInfo(currentDay: number, cycleLength: number = 28): {
  isTransition: boolean;
  fromPhase: PhaseInfo;
  toPhase: PhaseInfo;
  daysUntilTransition: number;
  threshold: number;
} {
  const currentPhase = getPhaseForDay(currentDay, cycleLength);
  const nextPhaseId = getNextPhase(currentPhase.id);
  const phases = buildPhases(cycleLength);
  const nextPhase = phases.find(p => p.id === nextPhaseId) || phases[0];
  const daysUntilNext = getDaysUntilNextPhase(currentDay, cycleLength);
  const transitionKey = getTransitionKey(currentPhase.id);
  const threshold = TRANSITION_THRESHOLDS[transitionKey];
  
  return {
    isTransition: daysUntilNext <= threshold,
    fromPhase: currentPhase,
    toPhase: nextPhase,
    daysUntilTransition: daysUntilNext,
    threshold,
  };
}

/**
 * Get cycle configuration from profile data
 */
export function getCycleConfig(profile: {
  cycle_length?: number | null;
  cycle_length_user_provided?: number | null;
  cycle_is_estimated?: boolean | null;
  cycle_confidence_level?: string | null;
  current_cycle_start?: string | null;
} | null): CycleConfig {
  if (!profile) {
    return {
      cycleLength: 28,
      cycleLengthUserProvided: null,
      cycleIsEstimated: true,
      confidenceLevel: 'learning',
      lastPeriodStartDate: null,
    };
  }

  const cycleLengthUserProvided = profile.cycle_length_user_provided ?? null;
  const cycleIsEstimated = cycleLengthUserProvided === null;
  const cycleLength = cycleLengthUserProvided ?? profile.cycle_length ?? 28;
  
  return {
    cycleLength,
    cycleLengthUserProvided,
    cycleIsEstimated,
    confidenceLevel: (profile.cycle_confidence_level as CycleConfidenceLevel) || 'learning',
    lastPeriodStartDate: profile.current_cycle_start 
      ? new Date(profile.current_cycle_start) 
      : null,
  };
}

/**
 * Format days until next phase with estimation indicator
 */
export function formatDaysUntilNextPhase(
  daysUntil: number, 
  isEstimated: boolean
): string {
  if (isEstimated) {
    return `Około ${daysUntil} ${daysUntil === 1 ? 'dzień' : daysUntil < 5 ? 'dni' : 'dni'} do kolejnej fazy`;
  }
  return `${daysUntil} ${daysUntil === 1 ? 'dzień' : daysUntil < 5 ? 'dni' : 'dni'} do kolejnej fazy`;
}

export function getRandomAffirmation(phase: Phase, cycleLength: number = 28): string {
  const phases = buildPhases(cycleLength);
  const phaseInfo = phases.find(p => p.id === phase);
  if (!phaseInfo) return '';
  
  const randomIndex = Math.floor(Math.random() * phaseInfo.affirmations.length);
  return phaseInfo.affirmations[randomIndex];
}

export function formatDatePl(date: Date): string {
  return format(date, 'd MMMM yyyy', { locale: pl });
}

export function getCycleProgress(currentDay: number, cycleLength: number = 28): number {
  return (currentDay / cycleLength) * 100;
}

// Transition content for modal
export interface TransitionContent {
  title: string;
  whatHappens: string[];
  whatYouMayFeel: string[];
  howToCareTips: string[];
}

export const TRANSITION_CONTENT: Record<string, TransitionContent> = {
  'winter_to_spring': {
    title: 'Zima → Wiosna',
    whatHappens: [
      'Twoje ciało powoli się budzi po miesiączce.',
      'Poziom estrogenów zaczyna rosnąć.',
      'Energia stopniowo wraca.',
    ],
    whatYouMayFeel: [
      'Mieszankę zmęczenia i nowej energii',
      'Chęć zaczęcia czegoś nowego',
      'Większą otwartość na świat',
      'Subtelną niepewność',
    ],
    howToCareTips: [
      'Nie spiesz się z dużymi decyzjami',
      'Pozwól ciału dyktować tempo',
      'Małe kroki są w porządku',
      'Słuchaj, czego naprawdę potrzebujesz',
    ],
  },
  'spring_to_summer': {
    title: 'Wiosna → Lato',
    whatHappens: [
      'Energia osiąga szczyt.',
      'Owulacja zbliża się lub właśnie zachodzi.',
      'Możesz czuć się najbardziej "sobą".',
    ],
    whatYouMayFeel: [
      'Przypływ pewności siebie',
      'Chęć działania i ekspresji',
      'Zwiększoną kreatywność',
      'Potrzebę kontaktu z innymi',
    ],
    howToCareTips: [
      'Wykorzystaj ten czas na ważne rozmowy',
      'Działaj, ale pamiętaj o granicach',
      'Celebruj swoją energię',
      'Przygotuj się na nieuniknione przejście',
    ],
  },
  'summer_to_autumn': {
    title: 'Lato → Jesień',
    whatHappens: [
      'Poziom progesteronu zaczyna rosnąć.',
      'Energia stopniowo się zmienia.',
      'Możesz zacząć szukać spokoju.',
    ],
    whatYouMayFeel: [
      'Zmianę nastroju',
      'Potrzebę refleksji',
      'Mniejszą chęć na towarzystwo',
      'Większą wrażliwość',
    ],
    howToCareTips: [
      'Zwolnij tempo, jeśli możesz',
      'Zadbaj o sen i odpoczynek',
      'Pisz, medytuj, słuchaj siebie',
      'Pozwól emocjom płynąć',
    ],
  },
  'autumn_to_winter': {
    title: 'Jesień → Zima',
    whatHappens: [
      'Hormony opadają przed miesiączką.',
      'Ciało przygotowuje się do regeneracji.',
      'Możesz odczuwać silne emocje.',
    ],
    whatYouMayFeel: [
      'Zmęczenie lub rozdrażnienie',
      'Potrzebę samotności',
      'Głębsze emocje wypływające na powierzchnię',
      'Wrażliwość na świat zewnętrzny',
    ],
    howToCareTips: [
      'Ogranicz zobowiązania, jeśli możesz',
      'Bądź dla siebie łagodna',
      'Przygotuj przestrzeń na odpoczynek',
      'To nie jest czas na wielkie decyzje',
    ],
  },
};

export function getTransitionContent(fromPhase: Phase, toPhase: Phase): TransitionContent {
  const key = `${fromPhase === 'rest' ? 'winter' : fromPhase === 'bloom' ? 'spring' : fromPhase === 'abundance' ? 'summer' : 'autumn'}_to_${toPhase === 'rest' ? 'winter' : toPhase === 'bloom' ? 'spring' : toPhase === 'abundance' ? 'summer' : 'autumn'}`;
  return TRANSITION_CONTENT[key] || TRANSITION_CONTENT['winter_to_spring'];
}
