import { cn } from '@/lib/utils';
import { Phase } from '@/lib/cycle-utils';

interface PatternBackgroundProps {
  phase?: Phase;
  className?: string;
}

// Light mode watercolor colors - softer, paler, more blended with background
const lightPhaseColors: Record<Phase, {
  primary: string;
  secondary: string;
  accent: string;
  highlight: string;
  teal: string;
}> = {
  rest: {
    primary: 'rgba(195, 140, 140, 0.45)',
    secondary: 'rgba(210, 160, 150, 0.38)',
    accent: 'rgba(180, 125, 125, 0.42)',
    highlight: 'rgba(225, 185, 175, 0.32)',
    teal: 'rgba(160, 190, 180, 0.38)',
  },
  bloom: {
    primary: 'rgba(160, 190, 175, 0.45)',
    secondary: 'rgba(175, 200, 185, 0.38)',
    accent: 'rgba(145, 175, 160, 0.42)',
    highlight: 'rgba(195, 210, 195, 0.32)',
    teal: 'rgba(150, 185, 170, 0.38)',
  },
  abundance: {
    primary: 'rgba(210, 150, 140, 0.5)',
    secondary: 'rgba(225, 165, 155, 0.42)',
    accent: 'rgba(195, 135, 125, 0.45)',
    highlight: 'rgba(240, 190, 180, 0.35)',
    teal: 'rgba(165, 195, 185, 0.35)',
  },
  integration: {
    primary: 'rgba(190, 165, 155, 0.45)',
    secondary: 'rgba(205, 175, 165, 0.38)',
    accent: 'rgba(175, 150, 140, 0.42)',
    highlight: 'rgba(220, 195, 185, 0.32)',
    teal: 'rgba(160, 188, 178, 0.38)',
  },
};

// Dark mode watercolor colors - deeper, muted, forest-like
const darkPhaseColors: Record<Phase, {
  primary: string;
  secondary: string;
  accent: string;
  highlight: string;
  teal: string;
}> = {
  rest: {
    primary: 'rgba(120, 70, 70, 0.35)',
    secondary: 'rgba(100, 60, 60, 0.30)',
    accent: 'rgba(110, 65, 65, 0.32)',
    highlight: 'rgba(90, 55, 55, 0.25)',
    teal: 'rgba(60, 90, 80, 0.30)',
  },
  bloom: {
    primary: 'rgba(60, 100, 75, 0.35)',
    secondary: 'rgba(70, 110, 85, 0.30)',
    accent: 'rgba(55, 90, 70, 0.32)',
    highlight: 'rgba(80, 115, 90, 0.25)',
    teal: 'rgba(55, 95, 75, 0.30)',
  },
  abundance: {
    primary: 'rgba(130, 75, 65, 0.38)',
    secondary: 'rgba(120, 70, 60, 0.32)',
    accent: 'rgba(115, 65, 55, 0.35)',
    highlight: 'rgba(100, 60, 50, 0.28)',
    teal: 'rgba(65, 95, 85, 0.28)',
  },
  integration: {
    primary: 'rgba(100, 75, 70, 0.35)',
    secondary: 'rgba(95, 70, 65, 0.30)',
    accent: 'rgba(90, 65, 60, 0.32)',
    highlight: 'rgba(85, 60, 55, 0.25)',
    teal: 'rgba(60, 88, 78, 0.30)',
  },
};

export function PatternBackground({ 
  phase = 'rest', 
  className,
}: PatternBackgroundProps) {
  return (
    <div className={cn("fixed inset-0 pointer-events-none overflow-hidden z-0", className)}>
      {/* Base background - uses CSS variable for theme awareness */}
      <div 
        className="absolute inset-0 bg-background"
        style={{
          background: 'linear-gradient(180deg, hsl(var(--background)) 0%, hsl(var(--muted)) 50%, hsl(var(--background)) 100%)',
        }}
      />
      
      {/* Light mode watercolor layers */}
      <div className="dark:hidden contents">
        <WatercolorLayers phase={phase} colors={lightPhaseColors[phase]} />
      </div>
      
      {/* Dark mode watercolor layers */}
      <div className="hidden dark:contents">
        <WatercolorLayers phase={phase} colors={darkPhaseColors[phase]} />
      </div>
      
      {/* Paper texture overlay - adjusted opacity for dark mode */}
      <div 
        className="absolute inset-0 opacity-[0.04] dark:opacity-[0.08]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundSize: '120px 120px',
        }}
      />
    </div>
  );
}

interface WatercolorLayersProps {
  phase: Phase;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    highlight: string;
    teal: string;
  };
}

function WatercolorLayers({ colors }: WatercolorLayersProps) {
  return (
    <>
      {/* Watercolor wash layer 1 - large coral/salmon blobs with animation */}
      <div 
        className="absolute inset-0 animate-[watercolor-drift-1_25s_ease-in-out_infinite]"
        style={{
          background: `
            radial-gradient(ellipse 80% 50% at 0% 40%, ${colors.primary} 0%, ${colors.primary} 20%, transparent 55%),
            radial-gradient(ellipse 70% 45% at 5% 55%, ${colors.accent} 0%, ${colors.accent} 15%, transparent 50%),
            radial-gradient(ellipse 60% 40% at 10% 30%, ${colors.secondary} 0%, transparent 45%)
          `,
        }}
      />
      
      {/* Watercolor wash layer 2 - teal/sage areas with animation */}
      <div 
        className="absolute inset-0 animate-[watercolor-drift-2_30s_ease-in-out_infinite]"
        style={{
          background: `
            radial-gradient(ellipse 90% 60% at 100% 85%, ${colors.teal} 0%, ${colors.teal} 25%, transparent 55%),
            radial-gradient(ellipse 80% 55% at 95% 70%, ${colors.teal} 0%, ${colors.teal} 20%, transparent 50%),
            radial-gradient(ellipse 70% 50% at 85% 95%, ${colors.teal} 0%, transparent 45%)
          `,
        }}
      />
      
      {/* Watercolor wash layer 3 - top right coral hints with animation */}
      <div 
        className="absolute inset-0 animate-[watercolor-drift-3_22s_ease-in-out_infinite]"
        style={{
          background: `
            radial-gradient(ellipse 50% 35% at 90% 5%, ${colors.secondary} 0%, ${colors.secondary} 15%, transparent 50%),
            radial-gradient(ellipse 45% 30% at 100% 15%, ${colors.highlight} 0%, transparent 45%),
            radial-gradient(ellipse 55% 40% at 80% 0%, ${colors.primary} 0%, transparent 40%)
          `,
        }}
      />
      
      {/* Watercolor wash layer 4 - scattered mid patches with animation */}
      <div 
        className="absolute inset-0 animate-[watercolor-drift-4_28s_ease-in-out_infinite]"
        style={{
          background: `
            radial-gradient(ellipse 40% 35% at 15% 80%, ${colors.teal} 0%, ${colors.teal} 20%, transparent 55%),
            radial-gradient(ellipse 35% 30% at 0% 90%, ${colors.teal} 0%, transparent 50%),
            radial-gradient(ellipse 30% 25% at 25% 15%, ${colors.highlight} 0%, transparent 45%)
          `,
        }}
      />
      
      {/* Watercolor wash layer 5 - dense coral left side with animation */}
      <div 
        className="absolute inset-0 animate-[watercolor-drift-5_35s_ease-in-out_infinite]"
        style={{
          background: `
            radial-gradient(ellipse 55% 70% at -5% 50%, ${colors.primary} 0%, ${colors.accent} 30%, transparent 60%),
            radial-gradient(ellipse 45% 55% at 8% 45%, ${colors.secondary} 0%, transparent 50%)
          `,
        }}
      />
      
      {/* Watercolor wash layer 6 - bottom teal blend with animation */}
      <div 
        className="absolute inset-0 animate-[watercolor-drift-6_32s_ease-in-out_infinite]"
        style={{
          background: `
            radial-gradient(ellipse 100% 45% at 50% 105%, ${colors.teal} 0%, ${colors.teal} 20%, transparent 50%),
            radial-gradient(ellipse 80% 35% at 70% 100%, ${colors.teal} 0%, transparent 45%)
          `,
        }}
      />
    </>
  );
}

// Gold accent decorator - simplified
export function GoldAccent({ className }: { className?: string }) {
  return (
    <svg 
      className={cn("w-12 h-12", className)}
      viewBox="0 0 48 48"
    >
      <defs>
        <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: 'hsl(42, 75%, 55%)', stopOpacity: 1 }} />
          <stop offset="50%" style={{ stopColor: 'hsl(42, 80%, 65%)', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'hsl(42, 70%, 50%)', stopOpacity: 1 }} />
        </linearGradient>
      </defs>
      {/* Star/sun motif */}
      <polygon 
        points="24,4 28,18 42,18 31,27 35,42 24,33 13,42 17,27 6,18 20,18" 
        fill="url(#goldGrad)"
      />
    </svg>
  );
}
