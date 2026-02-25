import { NavLink, useLocation } from 'react-router-dom';
import { MessageCircle, Sparkles, Circle, Flame, User, Leaf } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/chat', icon: MessageCircle, label: 'Czat', primary: true },
  { to: '/journal', icon: Sparkles, label: 'Dziennik' },
  { to: '/home', icon: Leaf, label: 'Seasons' },
  { to: '/practices', icon: Flame, label: 'Praktyki' },
  { to: '/profile', icon: User, label: 'Profil' },
];

export function BottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-lg border-t border-border/50 safe-bottom">
      {/* Decorative top pattern */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
      
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {navItems.map(({ to, icon: Icon, label, primary }) => {
          const isActive = location.pathname === to;
          
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex flex-col items-center justify-center w-16 h-full transition-all duration-200',
                isActive 
                  ? 'text-primary' 
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <div className={cn(
                'relative p-2 rounded-xl transition-all duration-200',
                primary && !isActive && 'bg-gradient-ritual',
                primary && isActive && 'bg-primary',
                !primary && isActive && 'bg-primary/10'
              )}>
                <Icon 
                  className={cn(
                    'w-5 h-5 transition-transform duration-200',
                    isActive && 'scale-110',
                    primary && 'text-primary-foreground'
                  )} 
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {isActive && !primary && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-accent" />
                )}
              </div>
              <span className={cn(
                'text-[10px] mt-0.5 font-medium tracking-wide transition-all duration-200',
                isActive ? 'opacity-100' : 'opacity-70',
                primary && !isActive && 'text-primary'
              )}>
                {label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
