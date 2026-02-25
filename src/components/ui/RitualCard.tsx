import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader } from './card';
import { ReactNode } from 'react';

interface RitualCardProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'accent' | 'elevated' | 'bordered';
  pattern?: 'none' | 'corner' | 'full';
}

export function RitualCard({ 
  children, 
  className,
  variant = 'default',
  pattern = 'corner'
}: RitualCardProps) {
  return (
    <Card 
      className={cn(
        "relative overflow-hidden transition-all duration-300",
        variant === 'default' && "bg-card border-border/50",
        variant === 'accent' && "bg-gradient-to-br from-card to-accent/10 border-accent/20",
        variant === 'elevated' && "bg-card shadow-ritual border-0",
        variant === 'bordered' && "bg-card/80 border-2 border-primary/20",
        className
      )}
    >
      {/* Decorative corner pattern */}
      {pattern === 'corner' && (
        <svg 
          className="absolute -top-2 -right-2 w-20 h-20 opacity-[0.08]"
          viewBox="0 0 80 80"
        >
          <defs>
            <pattern id="cornerPattern" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
              <path 
                d="M0 8 Q4 4, 8 8 T16 8" 
                fill="none" 
                className="stroke-primary"
                strokeWidth="1.5"
              />
            </pattern>
          </defs>
          <rect width="80" height="80" fill="url(#cornerPattern)" />
        </svg>
      )}
      
      {pattern === 'full' && (
        <div className="absolute inset-0 opacity-[0.03]">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="fullPattern" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="10" cy="10" r="1.5" className="fill-primary"/>
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#fullPattern)" />
          </svg>
        </div>
      )}
      
      {children}
    </Card>
  );
}

// Styled card header with decorative element
export function RitualCardHeader({ 
  children, 
  icon,
  className 
}: { 
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <CardHeader className={cn("relative pb-2", className)}>
      <div className="flex items-center gap-3">
        {icon && (
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center">
            {icon}
          </div>
        )}
        <div className="flex-1">{children}</div>
      </div>
    </CardHeader>
  );
}

// Styled card content
export function RitualCardContent({ 
  children,
  className 
}: { 
  children: ReactNode;
  className?: string;
}) {
  return (
    <CardContent className={cn("relative", className)}>
      {children}
    </CardContent>
  );
}
