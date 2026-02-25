import { useEffect, useState } from 'react';

export function MoonBackground() {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {/* Sacred geometry circles */}
      <div 
        className="absolute -top-1/4 -right-1/4 w-[600px] h-[600px] rounded-full opacity-[0.03] border border-primary animate-spin-slow"
        style={{ transform: `translateY(${scrollY * 0.1}px)` }}
      />
      <div 
        className="absolute -top-1/3 -right-1/3 w-[800px] h-[800px] rounded-full opacity-[0.02] border border-accent animate-spin-slow"
        style={{ 
          transform: `translateY(${scrollY * 0.05}px)`,
          animationDirection: 'reverse',
          animationDuration: '120s'
        }}
      />
      
      {/* Moon glow */}
      <div 
        className="absolute top-20 right-10 md:top-32 md:right-32 w-24 h-24 md:w-32 md:h-32 rounded-full bg-gradient-to-br from-accent/20 to-secondary/10 blur-xl animate-breathe"
        style={{ transform: `translateY(${scrollY * 0.15}px)` }}
      />
      
      {/* Floating orbs */}
      <div 
        className="absolute bottom-1/4 left-10 w-16 h-16 rounded-full bg-phase-bloom/10 blur-lg animate-float"
        style={{ animationDelay: '0s' }}
      />
      <div 
        className="absolute top-1/3 left-1/4 w-8 h-8 rounded-full bg-phase-abundance/15 blur-md animate-float"
        style={{ animationDelay: '2s' }}
      />
      <div 
        className="absolute bottom-1/3 right-1/4 w-12 h-12 rounded-full bg-phase-rest/10 blur-lg animate-float"
        style={{ animationDelay: '4s' }}
      />
      
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/50" />
    </div>
  );
}
