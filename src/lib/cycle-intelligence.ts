/**
 * INTELLIGENT CYCLE ALGORITHM
 * 
 * This module provides advanced cycle analysis based on multiple data points:
 * - Bleeding patterns (start, intensity, duration)
 * - Cervical mucus changes
 * - Energy levels and mood patterns
 * - Physical symptoms
 * - User-reported phase feelings
 * - Temperature data (when available)
 * - Historical cycle data
 */

import { differenceInDays, parseISO, format, subDays, addDays } from 'date-fns';
import type { JournalEntry } from '@/hooks/useJournal';
import type { Cycle } from '@/hooks/useCycles';

export type Phase = 'rest' | 'bloom' | 'abundance' | 'integration';
export type PhaseTransition = 'winter_to_spring' | 'spring_to_summer' | 'summer_to_autumn' | 'autumn_to_winter';

export interface PhaseSignature {
  energy: { min: number; max: number; avg: number };
  mood: { min: number; max: number; avg: number };
  commonEmotions: string[];
  commonSymptoms: string[];
  bleedingLikelihood: number;
  mucusPatterns: string[];
}

export interface CyclePattern {
  averageLength: number;
  standardDeviation: number;
  predictedNextStart: Date | null;
  confidence: number; // 0-1
  phaseBoundaries: {
    winter: [number, number];
    spring: [number, number];
    summer: [number, number];
    autumn: [number, number];
  };
}

export interface IntelligentPhaseEstimate {
  phase: Phase;
  confidence: number; // 0-1
  daysInPhase: number;
  daysUntilTransition: number;
  signals: PhaseSignal[];
  alternativePhase?: Phase;
  alternativeConfidence?: number;
}

export interface PhaseSignal {
  type: 'bleeding' | 'mucus' | 'energy' | 'mood' | 'symptom' | 'feeling' | 'temperature' | 'pattern';
  weight: number;
  value: string;
  suggests: Phase;
}

/**
 * Weighted scoring for different signals
 */
const SIGNAL_WEIGHTS = {
  bleeding_heavy: 10,      // Strong indicator of Winter (rest)
  bleeding_medium: 8,
  bleeding_light: 6,
  bleeding_spotting: 3,
  mucus_stretchy: 8,       // Strong indicator of Summer (abundance) - ovulation
  mucus_watery: 6,
  mucus_creamy: 4,
  mucus_sticky: 2,
  mucus_dry: 1,
  energy_very_low: 5,      // Winter/early Autumn
  energy_low: 3,
  energy_high: 4,          // Spring/Summer
  energy_very_high: 6,
  mood_low: 3,             // Autumn/Winter
  mood_high: 3,            // Spring/Summer
  symptom_cramps: 6,       // Winter
  symptom_bloating: 4,     // Autumn
  symptom_breast_tenderness: 5, // Autumn
  feeling_hint: 7,         // User's subjective feeling
  temperature_rise: 8,     // Post-ovulation (Autumn)
  pattern_match: 5,        // Historical pattern matching
};

/**
 * Phase signal mappings
 */
const PHASE_SIGNALS: Record<Phase, {
  bleeding: string[];
  mucus: string[];
  energyRange: [number, number];
  moodRange: [number, number];
  symptoms: string[];
}> = {
  rest: {
    bleeding: ['heavy', 'medium', 'light'],
    mucus: ['dry', 'sticky'],
    energyRange: [1, 3],
    moodRange: [1, 3],
    symptoms: ['cramps', 'fatigue', 'headache', 'backache'],
  },
  bloom: {
    bleeding: ['spotting', 'none'],
    mucus: ['sticky', 'creamy'],
    energyRange: [3, 5],
    moodRange: [3, 5],
    symptoms: [],
  },
  abundance: {
    bleeding: ['none'],
    mucus: ['stretchy', 'watery', 'creamy'],
    energyRange: [4, 5],
    moodRange: [4, 5],
    symptoms: [],
  },
  integration: {
    bleeding: ['none', 'spotting'],
    mucus: ['creamy', 'sticky', 'dry'],
    energyRange: [2, 4],
    moodRange: [2, 4],
    symptoms: ['bloating', 'breast_tenderness', 'cravings', 'irritable'],
  },
};

/**
 * Analyze journal entries to detect patterns and predict phases
 */
export function analyzeJournalPatterns(entries: JournalEntry[]): Map<Phase, PhaseSignature> {
  const phaseData = new Map<Phase, {
    energies: number[];
    moods: number[];
    emotions: string[];
    symptoms: string[];
    mucus: string[];
    bleedingDays: number;
    totalDays: number;
  }>();

  // Initialize
  (['rest', 'bloom', 'abundance', 'integration'] as Phase[]).forEach(phase => {
    phaseData.set(phase, {
      energies: [],
      moods: [],
      emotions: [],
      symptoms: [],
      mucus: [],
      bleedingDays: 0,
      totalDays: 0,
    });
  });

  // Collect data
  entries.forEach(entry => {
    if (!entry.phase) return;
    const phase = entry.phase as Phase;
    const data = phaseData.get(phase);
    if (!data) return;

    data.totalDays++;
    if (entry.energy_level) data.energies.push(entry.energy_level);
    if (entry.mood_score) data.moods.push(entry.mood_score);
    if (entry.emotions) data.emotions.push(...entry.emotions);
    if (entry.physical_symptoms) data.symptoms.push(...entry.physical_symptoms);
    if (entry.cervical_mucus) data.mucus.push(entry.cervical_mucus);
    if (entry.bleeding && entry.bleeding !== 'none') data.bleedingDays++;
  });

  // Calculate signatures
  const signatures = new Map<Phase, PhaseSignature>();
  
  phaseData.forEach((data, phase) => {
    const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 3;
    const min = (arr: number[]) => arr.length ? Math.min(...arr) : 1;
    const max = (arr: number[]) => arr.length ? Math.max(...arr) : 5;
    
    // Count frequencies
    const emotionCounts = new Map<string, number>();
    data.emotions.forEach(e => emotionCounts.set(e, (emotionCounts.get(e) || 0) + 1));
    const symptomCounts = new Map<string, number>();
    data.symptoms.forEach(s => symptomCounts.set(s, (symptomCounts.get(s) || 0) + 1));
    
    signatures.set(phase, {
      energy: { min: min(data.energies), max: max(data.energies), avg: avg(data.energies) },
      mood: { min: min(data.moods), max: max(data.moods), avg: avg(data.moods) },
      commonEmotions: [...emotionCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([e]) => e),
      commonSymptoms: [...symptomCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([s]) => s),
      bleedingLikelihood: data.totalDays > 0 ? data.bleedingDays / data.totalDays : 0,
      mucusPatterns: [...new Set(data.mucus)],
    });
  });

  return signatures;
}

/**
 * Calculate cycle patterns from historical data
 */
export function calculateCyclePattern(cycles: Cycle[], entries: JournalEntry[]): CyclePattern {
  const completedCycles = cycles.filter(c => c.length && c.length >= 21 && c.length <= 45);
  
  if (completedCycles.length < 2) {
    // Default pattern for new users
    return {
      averageLength: 28,
      standardDeviation: 0,
      predictedNextStart: null,
      confidence: 0.3,
      phaseBoundaries: {
        winter: [1, 5],
        spring: [6, 11],
        summer: [12, 16],
        autumn: [17, 28],
      },
    };
  }

  const lengths = completedCycles.map(c => c.length!);
  const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance = lengths.reduce((sum, l) => sum + Math.pow(l - avg, 2), 0) / lengths.length;
  const stdDev = Math.sqrt(variance);

  // Weighted average (recent cycles more important)
  const weights = completedCycles.map((_, i) => completedCycles.length - i);
  const weightedSum = completedCycles.reduce((sum, c, i) => sum + (c.length! * weights[i]), 0);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const weightedAvg = Math.round(weightedSum / totalWeight);

  // Calculate confidence based on consistency
  const confidence = Math.max(0.3, Math.min(0.95, 1 - (stdDev / avg)));

  // Calculate adaptive phase boundaries
  const cycleLength = weightedAvg;
  const winterLength = 5;
  const summerLength = 5;
  const autumnLength = Math.round(cycleLength * 0.43);
  const springLength = cycleLength - winterLength - summerLength - autumnLength;

  // Predict next cycle start
  const lastCycle = completedCycles[0];
  const openCycle = cycles.find(c => !c.end_date);
  let predictedNextStart: Date | null = null;
  
  if (openCycle) {
    predictedNextStart = addDays(parseISO(openCycle.start_date), weightedAvg);
  } else if (lastCycle) {
    predictedNextStart = addDays(parseISO(lastCycle.start_date), lastCycle.length! + weightedAvg);
  }

  return {
    averageLength: weightedAvg,
    standardDeviation: stdDev,
    predictedNextStart,
    confidence,
    phaseBoundaries: {
      winter: [1, winterLength],
      spring: [winterLength + 1, winterLength + springLength],
      summer: [winterLength + springLength + 1, winterLength + springLength + summerLength],
      autumn: [winterLength + springLength + summerLength + 1, cycleLength],
    },
  };
}

/**
 * Intelligent phase estimation based on multiple signals
 */
export function estimateCurrentPhase(
  cycleDay: number,
  cycleLength: number,
  todayEntry: JournalEntry | null,
  recentEntries: JournalEntry[],
  phaseFeeling: string | null,
  historicalPatterns: Map<Phase, PhaseSignature> | null
): IntelligentPhaseEstimate {
  const signals: PhaseSignal[] = [];
  const phaseScores: Record<Phase, number> = {
    rest: 0,
    bloom: 0,
    abundance: 0,
    integration: 0,
  };

  // 1. Cycle day position (base calculation)
  const boundaries = calculatePhaseBoundariesFromLength(cycleLength);
  let basePhase: Phase = 'rest';
  
  if (cycleDay >= boundaries.winter[0] && cycleDay <= boundaries.winter[1]) {
    basePhase = 'rest';
    phaseScores.rest += 5;
  } else if (cycleDay >= boundaries.spring[0] && cycleDay <= boundaries.spring[1]) {
    basePhase = 'bloom';
    phaseScores.bloom += 5;
  } else if (cycleDay >= boundaries.summer[0] && cycleDay <= boundaries.summer[1]) {
    basePhase = 'abundance';
    phaseScores.abundance += 5;
  } else {
    basePhase = 'integration';
    phaseScores.integration += 5;
  }

  signals.push({
    type: 'pattern',
    weight: 5,
    value: `Dzień ${cycleDay} cyklu`,
    suggests: basePhase,
  });

  // 2. Bleeding analysis
  if (todayEntry?.bleeding) {
    const bleeding = todayEntry.bleeding;
    if (bleeding === 'heavy' || bleeding === 'medium') {
      phaseScores.rest += SIGNAL_WEIGHTS.bleeding_heavy;
      signals.push({ type: 'bleeding', weight: SIGNAL_WEIGHTS.bleeding_heavy, value: bleeding, suggests: 'rest' });
    } else if (bleeding === 'light') {
      phaseScores.rest += SIGNAL_WEIGHTS.bleeding_light;
      signals.push({ type: 'bleeding', weight: SIGNAL_WEIGHTS.bleeding_light, value: bleeding, suggests: 'rest' });
    } else if (bleeding === 'spotting') {
      // Spotting can occur in late Autumn or early Winter
      phaseScores.rest += 2;
      phaseScores.integration += 2;
      signals.push({ type: 'bleeding', weight: SIGNAL_WEIGHTS.bleeding_spotting, value: bleeding, suggests: 'integration' });
    }
  }

  // 3. Cervical mucus analysis
  if (todayEntry?.cervical_mucus) {
    const mucus = todayEntry.cervical_mucus;
    if (mucus === 'stretchy') {
      phaseScores.abundance += SIGNAL_WEIGHTS.mucus_stretchy;
      signals.push({ type: 'mucus', weight: SIGNAL_WEIGHTS.mucus_stretchy, value: mucus, suggests: 'abundance' });
    } else if (mucus === 'watery') {
      phaseScores.abundance += SIGNAL_WEIGHTS.mucus_watery;
      phaseScores.bloom += 3;
      signals.push({ type: 'mucus', weight: SIGNAL_WEIGHTS.mucus_watery, value: mucus, suggests: 'abundance' });
    } else if (mucus === 'creamy') {
      phaseScores.bloom += 3;
      phaseScores.integration += 2;
      signals.push({ type: 'mucus', weight: SIGNAL_WEIGHTS.mucus_creamy, value: mucus, suggests: 'bloom' });
    } else if (mucus === 'dry') {
      phaseScores.rest += 2;
      phaseScores.integration += 2;
      signals.push({ type: 'mucus', weight: SIGNAL_WEIGHTS.mucus_dry, value: mucus, suggests: 'rest' });
    }
  }

  // 4. Energy level analysis
  if (todayEntry?.energy_level) {
    const energy = todayEntry.energy_level;
    if (energy <= 2) {
      phaseScores.rest += SIGNAL_WEIGHTS.energy_very_low;
      phaseScores.integration += 3;
      signals.push({ type: 'energy', weight: SIGNAL_WEIGHTS.energy_very_low, value: `${energy}/5`, suggests: 'rest' });
    } else if (energy >= 4) {
      phaseScores.abundance += SIGNAL_WEIGHTS.energy_very_high;
      phaseScores.bloom += 4;
      signals.push({ type: 'energy', weight: SIGNAL_WEIGHTS.energy_very_high, value: `${energy}/5`, suggests: 'abundance' });
    }
  }

  // 5. Mood analysis
  if (todayEntry?.mood_score) {
    const mood = todayEntry.mood_score;
    if (mood <= 2) {
      phaseScores.rest += 2;
      phaseScores.integration += 3;
      signals.push({ type: 'mood', weight: SIGNAL_WEIGHTS.mood_low, value: `${mood}/5`, suggests: 'integration' });
    } else if (mood >= 4) {
      phaseScores.bloom += 3;
      phaseScores.abundance += 3;
      signals.push({ type: 'mood', weight: SIGNAL_WEIGHTS.mood_high, value: `${mood}/5`, suggests: 'bloom' });
    }
  }

  // 6. Physical symptoms analysis
  if (todayEntry?.physical_symptoms?.length) {
    const symptoms = todayEntry.physical_symptoms;
    if (symptoms.includes('cramps')) {
      phaseScores.rest += SIGNAL_WEIGHTS.symptom_cramps;
      signals.push({ type: 'symptom', weight: SIGNAL_WEIGHTS.symptom_cramps, value: 'cramps', suggests: 'rest' });
    }
    if (symptoms.includes('bloating')) {
      phaseScores.integration += SIGNAL_WEIGHTS.symptom_bloating;
      signals.push({ type: 'symptom', weight: SIGNAL_WEIGHTS.symptom_bloating, value: 'bloating', suggests: 'integration' });
    }
    if (symptoms.includes('breast_tenderness')) {
      phaseScores.integration += SIGNAL_WEIGHTS.symptom_breast_tenderness;
      signals.push({ type: 'symptom', weight: SIGNAL_WEIGHTS.symptom_breast_tenderness, value: 'breast_tenderness', suggests: 'integration' });
    }
  }

  // 7. User's subjective phase feeling
  if (phaseFeeling) {
    const feelingMap: Record<string, Phase> = {
      approaching_winter: 'rest',
      approaching_spring: 'bloom',
      approaching_summer: 'abundance',
      approaching_autumn: 'integration',
    };
    const suggestedPhase = feelingMap[phaseFeeling];
    if (suggestedPhase) {
      phaseScores[suggestedPhase] += SIGNAL_WEIGHTS.feeling_hint;
      signals.push({ type: 'feeling', weight: SIGNAL_WEIGHTS.feeling_hint, value: phaseFeeling, suggests: suggestedPhase });
    }
  }

  // 8. Historical pattern matching
  if (historicalPatterns && recentEntries.length > 0) {
    const recentAvgEnergy = recentEntries
      .filter(e => e.energy_level)
      .reduce((sum, e) => sum + (e.energy_level || 0), 0) / Math.max(1, recentEntries.filter(e => e.energy_level).length);
    
    historicalPatterns.forEach((signature, phase) => {
      if (Math.abs(recentAvgEnergy - signature.energy.avg) < 0.5) {
        phaseScores[phase] += SIGNAL_WEIGHTS.pattern_match;
      }
    });
  }

  // Calculate final phase and confidence
  const sortedPhases = (Object.entries(phaseScores) as [Phase, number][])
    .sort((a, b) => b[1] - a[1]);
  
  const topPhase = sortedPhases[0][0];
  const topScore = sortedPhases[0][1];
  const secondPhase = sortedPhases[1][0];
  const secondScore = sortedPhases[1][1];
  const totalScore = Object.values(phaseScores).reduce((a, b) => a + b, 0);

  // Confidence is based on how dominant the top phase is
  const confidence = totalScore > 0 ? Math.min(0.95, topScore / totalScore + 0.1) : 0.3;

  // Calculate days in phase and until transition
  const phaseBoundaries = boundaries[phaseToKey(topPhase)];
  const daysInPhase = cycleDay - phaseBoundaries[0] + 1;
  const daysUntilTransition = phaseBoundaries[1] - cycleDay + 1;

  return {
    phase: topPhase,
    confidence,
    daysInPhase: Math.max(1, daysInPhase),
    daysUntilTransition: Math.max(0, daysUntilTransition),
    signals,
    alternativePhase: secondScore > topScore * 0.7 ? secondPhase : undefined,
    alternativeConfidence: secondScore > topScore * 0.7 ? secondScore / totalScore : undefined,
  };
}

function phaseToKey(phase: Phase): 'winter' | 'spring' | 'summer' | 'autumn' {
  switch (phase) {
    case 'rest': return 'winter';
    case 'bloom': return 'spring';
    case 'abundance': return 'summer';
    case 'integration': return 'autumn';
  }
}

function calculatePhaseBoundariesFromLength(cycleLength: number) {
  const winterLength = 5;
  const summerLength = 5;
  const autumnLength = Math.round(cycleLength * 0.43);
  const springLength = cycleLength - winterLength - summerLength - autumnLength;

  return {
    winter: [1, winterLength] as [number, number],
    spring: [winterLength + 1, winterLength + springLength] as [number, number],
    summer: [winterLength + springLength + 1, winterLength + springLength + summerLength] as [number, number],
    autumn: [winterLength + springLength + summerLength + 1, cycleLength] as [number, number],
  };
}

/**
 * Detect potential ovulation based on multiple signals
 */
export function detectOvulationSignals(
  cycleDay: number,
  cycleLength: number,
  todayEntry: JournalEntry | null,
  recentEntries: JournalEntry[]
): {
  likelihood: number; // 0-1
  signals: string[];
  estimatedOvulationDay: number;
} {
  const signals: string[] = [];
  let likelihood = 0;

  // Expected ovulation day (typically 14 days before end of cycle)
  const estimatedOvulationDay = cycleLength - 14;
  const daysFromExpected = Math.abs(cycleDay - estimatedOvulationDay);

  // Base likelihood from cycle position
  if (daysFromExpected <= 2) {
    likelihood += 0.3;
    signals.push('Pozycja w cyklu odpowiada owulacji');
  }

  // Cervical mucus
  if (todayEntry?.cervical_mucus === 'stretchy') {
    likelihood += 0.3;
    signals.push('Rozciągliwy śluz szyjkowy');
  } else if (todayEntry?.cervical_mucus === 'watery') {
    likelihood += 0.2;
    signals.push('Wodnisty śluz szyjkowy');
  }

  // Energy peak
  if (todayEntry?.energy_level && todayEntry.energy_level >= 4) {
    likelihood += 0.15;
    signals.push('Wysoki poziom energii');
  }

  // Check for temperature rise in recent entries
  const temps = recentEntries
    .filter(e => e.basal_temperature)
    .map(e => ({ date: e.entry_date, temp: e.basal_temperature! }))
    .sort((a, b) => a.date.localeCompare(b.date));
  
  if (temps.length >= 3) {
    const recentTemps = temps.slice(-3);
    const avgRecent = recentTemps.reduce((s, t) => s + t.temp, 0) / recentTemps.length;
    const olderTemps = temps.slice(0, -3);
    if (olderTemps.length > 0) {
      const avgOlder = olderTemps.reduce((s, t) => s + t.temp, 0) / olderTemps.length;
      if (avgRecent - avgOlder >= 0.2) {
        likelihood += 0.25;
        signals.push('Wzrost temperatury bazalnej');
      }
    }
  }

  // Ovulation confirmed by user
  if (todayEntry?.is_ovulation_confirmed) {
    likelihood = 1;
    signals.push('Potwierdzona przez użytkowniczkę');
  }

  return {
    likelihood: Math.min(1, likelihood),
    signals,
    estimatedOvulationDay,
  };
}

/**
 * Predict next menstruation start
 */
export function predictNextPeriod(
  currentCycleStart: Date,
  cycleLength: number,
  confidence: number
): {
  predictedDate: Date;
  earliestDate: Date;
  latestDate: Date;
  daysUntil: number;
  confidence: number;
} {
  const predictedDate = addDays(currentCycleStart, cycleLength);
  const margin = Math.round((1 - confidence) * 5); // More confidence = smaller margin
  const earliestDate = subDays(predictedDate, margin);
  const latestDate = addDays(predictedDate, margin);
  const daysUntil = differenceInDays(predictedDate, new Date());

  return {
    predictedDate,
    earliestDate,
    latestDate,
    daysUntil: Math.max(0, daysUntil),
    confidence,
  };
}
