import { useMemo, useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, animate, useMotionValueEvent } from 'framer-motion';
import { buildPhases, type Phase, type PhaseInfo, getDaysUntilNextPhase, getPhaseForDay as getPhaseForDayUtil } from '@/lib/cycle-utils';
import { cn } from '@/lib/utils';
import { RotateCcw, Lock, Unlock } from 'lucide-react';
import type { IntelligentPhaseEstimate } from '@/lib/cycle-intelligence';

interface CycleWheelProps {
  currentDay: number;
  cycleLength?: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onDayClick?: (day: number) => void;
  /** Intelligent phase estimate from algorithm - enables dynamic color evolution */
  intelligentPhase?: IntelligentPhaseEstimate | null;
}

export function CycleWheel({ 
  currentDay, 
  cycleLength = 28, 
  size = 'md',
  interactive = false,
  onDayClick,
  intelligentPhase
}: CycleWheelProps) {
  const sizeConfig = {
    sm: { 
      container: 'w-[18rem] h-[18rem]',
      innerWheel: 'inset-[8%]',
      dotRadius: 35,
      arcRadius: 35,
      labelRadius: 45,
      dotSize: 6,
      dotSizeActive: 12,
      fontSize: 12,
      centerDay: 'text-4xl',
      centerLabel: 'text-[10px]',
      phaseName: 'text-sm',
      labelFontSize: 4.5,
    },
    md: { 
      container: 'w-[22rem] h-[22rem]',
      innerWheel: 'inset-[6%]',
      dotRadius: 37,
      arcRadius: 37,
      labelRadius: 46,
      dotSize: 8,
      dotSizeActive: 14,
      fontSize: 13,
      centerDay: 'text-5xl',
      centerLabel: 'text-xs',
      phaseName: 'text-base',
      labelFontSize: 5,
    },
    lg: { 
      container: 'w-[26rem] h-[26rem]',
      innerWheel: 'inset-[5%]',
      dotRadius: 39,
      arcRadius: 39,
      labelRadius: 47,
      dotSize: 10,
      dotSizeActive: 16,
      fontSize: 14,
      centerDay: 'text-6xl',
      centerLabel: 'text-sm',
      phaseName: 'text-lg',
      labelFontSize: 5.5,
    },
  };

  const config = sizeConfig[size];

  // Build phases dynamically based on cycle length
  const phases = useMemo(() => buildPhases(cycleLength), [cycleLength]);

  const days = useMemo(() => {
    return Array.from({ length: cycleLength }, (_, i) => i + 1);
  }, [cycleLength]);

  const basePhaseColors = {
    rest: 'hsl(var(--phase-rest))',
    bloom: 'hsl(var(--phase-bloom))',
    abundance: 'hsl(var(--phase-abundance))',
    integration: 'hsl(var(--phase-integration))',
  };

  // Calculate dynamic phase colors based on algorithm confidence
  // When algorithm detects signals suggesting a different phase, blend colors
  const phaseColors = useMemo(() => {
    if (!intelligentPhase || !intelligentPhase.alternativePhase) {
      return basePhaseColors;
    }
    
    // If there's an alternative phase suggestion, create blended colors
    const altPhase = intelligentPhase.alternativePhase;
    const altConfidence = intelligentPhase.alternativeConfidence ?? 0;
    const mainPhase = intelligentPhase.phase;
    
    // The day markers for the main phase will blend toward the alternative
    const result = { ...basePhaseColors };
    
    // Enhance the alternative phase's visibility based on confidence
    if (altConfidence > 0.3) {
      // Create a subtle glow effect for transition
      result[mainPhase] = `hsl(var(--phase-${mainPhase}) / ${1 - altConfidence * 0.3})`;
    }
    
    return result;
  }, [intelligentPhase]);

  // Use the utility function for phase calculation
  const getPhaseForDay = useCallback((day: number): Phase => {
    return getPhaseForDayUtil(day, cycleLength).id;
  }, [cycleLength]);

  const getPhaseInfo = useCallback((day: number): PhaseInfo => {
    return getPhaseForDayUtil(day, cycleLength);
  }, [cycleLength]);
  
  // Dynamic day color based on algorithm signals
  const getDayColor = useCallback((day: number): string => {
    const basePhase = getPhaseForDayUtil(day, cycleLength).id;
    
    // If we have intelligent phase data and this is near the current day
    if (intelligentPhase && Math.abs(day - currentDay) <= 2) {
      const estimatedPhase = intelligentPhase.phase;
      const confidence = intelligentPhase.confidence;
      
      // If algorithm estimates different phase than calendar, show transition
      if (estimatedPhase !== basePhase && confidence > 0.6) {
        // Return estimated phase color with opacity based on confidence
        return basePhaseColors[estimatedPhase];
      }
    }
    
    return basePhaseColors[basePhase];
  }, [cycleLength, intelligentPhase, currentDay]);

  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [currentRotation, setCurrentRotation] = useState(0);
  const [selectedDay, setSelectedDay] = useState(currentDay);
  
  // Derived state for selected day
  const selectedPhase = getPhaseInfo(selectedDay);
  const daysUntilNextFromSelected = getDaysUntilNextPhase(selectedDay, cycleLength);
  const isViewingCurrentDay = selectedDay === currentDay;

  // Rotation state for drag interaction
  const rotation = useMotionValue(0);
  const velocity = useRef(0);
  const lastTime = useRef(0);
  const lastRotation = useRef(0);
  const wheelRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const lastAngle = useRef(0);
  const animationFrame = useRef<number>();

  // Calculate which day is selected based on rotation
  const degreesPerDay = 360 / cycleLength;
  
  // Sync motion value to state for rendering and update selected day
  useMotionValueEvent(rotation, "change", (latest) => {
    setCurrentRotation(latest);
    
    if (!isLocked) {
      // Calculate day offset from rotation (negative because clockwise rotation should go forward)
      const dayOffset = Math.round(-latest / degreesPerDay);
      // Wrap around cycle length
      let newSelectedDay = ((currentDay - 1 + dayOffset) % cycleLength + cycleLength) % cycleLength + 1;
      setSelectedDay(newSelectedDay);
    }
  });

  const getAngleFromEvent = useCallback((clientX: number, clientY: number) => {
    if (!wheelRef.current) return 0;
    const rect = wheelRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return Math.atan2(clientY - centerY, clientX - centerX) * (180 / Math.PI);
  }, []);

  const handleDragStart = useCallback((clientX: number, clientY: number) => {
    if (isLocked) return;
    isDragging.current = true;
    lastAngle.current = getAngleFromEvent(clientX, clientY);
    lastTime.current = performance.now();
    lastRotation.current = rotation.get();
    velocity.current = 0;
    
    // Cancel any ongoing animation
    if (animationFrame.current) {
      cancelAnimationFrame(animationFrame.current);
    }
  }, [getAngleFromEvent, isLocked, rotation]);

  const handleDragMove = useCallback((clientX: number, clientY: number) => {
    if (!isDragging.current || isLocked) return;
    
    const currentAngle = getAngleFromEvent(clientX, clientY);
    let delta = currentAngle - lastAngle.current;
    
    // Handle angle wrap-around
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    
    const newRotation = rotation.get() + delta;
    rotation.set(newRotation);
    
    // Calculate velocity
    const now = performance.now();
    const dt = now - lastTime.current;
    if (dt > 0) {
      velocity.current = (newRotation - lastRotation.current) / dt * 16; // normalize to ~60fps
    }
    
    lastAngle.current = currentAngle;
    lastTime.current = now;
    lastRotation.current = newRotation;
  }, [getAngleFromEvent, isLocked, rotation]);

  const handleDragEnd = useCallback(() => {
    if (!isDragging.current) return;
    isDragging.current = false;
    
    // Apply momentum with spring physics
    const currentVelocity = velocity.current;
    
    if (Math.abs(currentVelocity) > 0.5) {
      // Calculate target based on velocity (with some momentum)
      const momentum = currentVelocity * 8;
      const targetRotation = rotation.get() + momentum;
      
      // Animate with spring for natural wobble effect
      animate(rotation, targetRotation, {
        type: 'spring',
        stiffness: 80,
        damping: 15,
        mass: 1,
        velocity: currentVelocity * 60,
      });
    } else {
      // Small wobble settle
      animate(rotation, rotation.get(), {
        type: 'spring',
        stiffness: 300,
        damping: 20,
      });
    }
  }, [rotation]);

  // Mouse events
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (isLocked) return;
    e.preventDefault();
    handleDragStart(e.clientX, e.clientY);
    
    const onMouseMove = (e: MouseEvent) => handleDragMove(e.clientX, e.clientY);
    const onMouseUp = () => {
      handleDragEnd();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [handleDragStart, handleDragMove, handleDragEnd, isLocked]);

  // Touch events
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (isLocked) return;
    if (e.touches.length === 1) {
      handleDragStart(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, [handleDragStart, isLocked]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (isLocked) return;
    if (e.touches.length === 1) {
      e.preventDefault(); // Prevent scroll while rotating
      handleDragMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, [handleDragMove, isLocked]);

  const onTouchEnd = useCallback(() => {
    handleDragEnd();
  }, [handleDragEnd]);

  // Reset rotation with spring animation - returns to current day
  const resetRotation = useCallback(() => {
    animate(rotation, 0, { 
      type: 'spring', 
      stiffness: 100, 
      damping: 12,
      mass: 0.8,
    });
    setSelectedDay(currentDay);
  }, [rotation, currentDay]);

  // Toggle lock
  const toggleLock = useCallback(() => {
    setIsLocked(prev => !prev);
  }, []);

  // Cleanup animation frame on unmount
  useEffect(() => {
    return () => {
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current);
      }
    };
  }, []);

  // Offset to position current day at 12 o'clock
  const currentDayOffset = -((currentDay - 1) / cycleLength) * 360;

  // Arc path for phase segments
  const calculateArcPath = (startDay: number, endDay: number, radius: number) => {
    const startAngle = ((startDay - 1) / cycleLength) * 360 - 90 + currentDayOffset;
    const endAngle = (endDay / cycleLength) * 360 - 90 + currentDayOffset;
    
    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;
    
    const x1 = 50 + radius * Math.cos(startRad);
    const y1 = 50 + radius * Math.sin(startRad);
    const x2 = 50 + radius * Math.cos(endRad);
    const y2 = 50 + radius * Math.sin(endRad);
    
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`;
  };

  // Build phase arcs dynamically from phases (no season names)
  const phaseArcs = useMemo(() => {
    return phases.map((phase, idx) => ({
      phase: phase.id as Phase,
      start: phase.days[0],
      end: phase.days[1],
      color: phaseColors[phase.id as keyof typeof phaseColors],
      quadrant: idx,
    }));
  }, [phases, phaseColors]);

  // Transform rotation to CSS
  const rotateTransform = useTransform(rotation, (r) => `rotate(${r}deg)`);

  return (
    <div className={cn('relative pt-4', config.container)}>
      {/* Lock button - closer to wheel */}
      <div className="absolute top-6 right-1 z-40">
        <motion.button
          className={cn(
            "p-2 rounded-full backdrop-blur-sm border transition-colors",
            isLocked 
              ? "bg-primary/20 border-primary/30 text-primary" 
              : "bg-card/80 border-border/30 text-muted-foreground hover:text-foreground hover:bg-card"
          )}
          onClick={toggleLock}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          title={isLocked ? "Odblokuj rotację" : "Zablokuj rotację"}
        >
          {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
        </motion.button>
      </div>

      {/* Ambient glow */}
      <div 
        className="absolute inset-0 rounded-full blur-2xl opacity-20 animate-breathe"
        style={{ background: `radial-gradient(circle, ${phaseColors[selectedPhase.id]}, transparent 70%)` }}
      />
      
      {/* Main wheel container - rotatable */}
      <div 
        ref={wheelRef}
        className={cn(
          "absolute rounded-full touch-none select-none transition-none",
          config.innerWheel,
          isLocked ? "cursor-default" : "cursor-grab active:cursor-grabbing"
        )}
        style={{ transform: `rotate(${currentRotation}deg)` }}
        onMouseDown={onMouseDown}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {/* Background ring - transparent, just for event capture */}
        <div className="absolute inset-0 rounded-full" />
        
        {/* SVG for arcs and curved text labels */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100">
          <defs>
            {phaseArcs.map(({ phase, color }) => (
              <linearGradient key={`gradient-${phase}`} id={`arc-gradient-${phase}`}>
                <stop offset="0%" stopColor={color} stopOpacity="0.4" />
                <stop offset="50%" stopColor={color} stopOpacity="0.9" />
                <stop offset="100%" stopColor={color} stopOpacity="0.4" />
              </linearGradient>
            ))}
            
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
            
          </defs>
          
          {/* Background track */}
          <circle
            cx="50"
            cy="50"
            r={config.arcRadius}
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth="5"
            opacity="0.1"
          />
          
          {/* Phase arcs */}
          {phaseArcs.map(({ phase, start, end }) => (
            <path
              key={phase}
              d={calculateArcPath(start, end, config.arcRadius)}
              fill="none"
              stroke={`url(#arc-gradient-${phase})`}
              strokeWidth="4"
              strokeLinecap="round"
            />
          ))}
          
          {/* Selected phase glow */}
          <motion.path
            d={calculateArcPath(selectedPhase.days[0], selectedPhase.days[1], config.arcRadius)}
            fill="none"
            stroke={phaseColors[selectedPhase.id]}
            strokeWidth="6"
            strokeLinecap="round"
            filter="url(#glow)"
            initial={{ opacity: 0.6 }}
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          />
          
          {/* Day markers as SVG circles */}
          {days.map((day) => {
            const angle = ((day - 1) / cycleLength) * 360 - 90 + currentDayOffset;
            const rad = (angle * Math.PI) / 180;
            const x = 50 + config.dotRadius * Math.cos(rad);
            const y = 50 + config.dotRadius * Math.sin(rad);
            const isToday = day === currentDay;
            const isSelected = day === selectedDay;
            const phase = getPhaseForDay(day);
            const isHovered = hoveredDay === day;
            const dotRadius = isToday || isSelected || isHovered ? config.dotSizeActive / 2 : config.dotSize / 2;

            return (
              <g 
                key={day} 
                style={{ cursor: 'pointer' }}
                onMouseEnter={(e) => {
                  e.stopPropagation();
                  setHoveredDay(day);
                }}
                onMouseLeave={() => setHoveredDay(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  // Rotate to show that day at top - selectedDay will be updated via useMotionValueEvent
                  const dayDiff = currentDay - day;
                  const targetRotation = dayDiff * degreesPerDay;
                  animate(rotation, targetRotation, {
                    type: 'spring',
                    stiffness: 100,
                    damping: 15,
                  });
                  if (interactive && onDayClick) {
                    onDayClick(day);
                  }
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                  setHoveredDay(day);
                }}
                onTouchEnd={(e) => {
                  e.stopPropagation();
                  // Rotate to show that day at top - selectedDay will be updated via useMotionValueEvent
                  const dayDiff = currentDay - day;
                  const targetRotation = dayDiff * degreesPerDay;
                  animate(rotation, targetRotation, {
                    type: 'spring',
                    stiffness: 100,
                    damping: 15,
                  });
                  if (interactive && onDayClick) {
                    onDayClick(day);
                  }
                  setTimeout(() => setHoveredDay(null), 2000);
                }}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={dotRadius}
                  fill={getDayColor(day)}
                  opacity={isToday || isSelected || isHovered ? 1 : 0.85}
                  style={{
                    filter: isToday || isSelected || isHovered ? `drop-shadow(0 0 6px ${getDayColor(day)})` : 'none',
                    transition: 'all 0.3s ease',
                  }}
                />
                {/* Day number - only visible on hover/active/selected - counter-rotated to stay upright */}
                {(isToday || isSelected || isHovered) && (
                  <text
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="hsl(var(--background))"
                    fontSize={config.fontSize * 0.35}
                    fontWeight="bold"
                    style={{ pointerEvents: 'none' }}
                    transform={`rotate(${-currentRotation}, ${x}, ${y})`}
                  >
                    {day}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Center content - doesn't rotate, shows selected day */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
        <AnimatePresence mode="wait">
          <motion.div 
            key={`selected-${selectedDay}`}
            className="text-center px-3"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2, type: "spring", stiffness: 300, damping: 25 }}
          >
            <p className={cn(
              "text-muted-foreground font-body uppercase tracking-[0.15em]",
              config.centerLabel
            )}>
              {isViewingCurrentDay ? 'Dzień' : 'Wybrany dzień'}
            </p>
            <motion.p 
              className={cn(
                "font-display font-bold leading-none text-foreground",
                config.centerDay
              )}
              key={selectedDay}
              initial={{ scale: 0.8, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              {selectedDay}
            </motion.p>
            <motion.div 
              className={cn(
                "font-display italic leading-tight mt-1 flex flex-col items-center justify-center gap-1 text-muted-foreground",
                config.phaseName
              )}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <span>{selectedPhase.namePl}</span>
              {/* Algorithm signals indicator */}
              {intelligentPhase && isViewingCurrentDay && (
                <motion.div
                  className="flex items-center gap-1.5 mt-1"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  {intelligentPhase.alternativePhase && (
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-accent/15 text-accent font-body font-medium">
                      → {intelligentPhase.alternativePhase === 'rest' ? 'Odpoczynek' : 
                         intelligentPhase.alternativePhase === 'bloom' ? 'Rozkwit' : 
                         intelligentPhase.alternativePhase === 'abundance' ? 'Pełnia' : 'Integracja'}?
                    </span>
                  )}
                  <span className="text-[8px] text-muted-foreground/60 font-body">
                    {Math.round(intelligentPhase.confidence * 100)}%
                  </span>
                </motion.div>
              )}
            </motion.div>
            {/* Reset button - only show when not viewing current day */}
            {!isViewingCurrentDay && (
              <motion.button
                className="pointer-events-auto mt-3 px-3 py-1.5 rounded-full bg-primary/20 border border-primary/30 text-primary hover:bg-primary/30 transition-colors flex items-center justify-center gap-1.5 mx-auto"
                onClick={resetRotation}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <RotateCcw className="w-3 h-3" />
                <span className={cn(
                  "font-body",
                  size === 'sm' ? 'text-[8px]' : size === 'md' ? 'text-[10px]' : 'text-xs'
                )}>
                  Wróć do dziś
                </span>
              </motion.button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
