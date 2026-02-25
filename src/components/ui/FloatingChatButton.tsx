import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function FloatingChatButton() {
  const location = useLocation();
  
  // Don't show on chat page
  if (location.pathname === '/chat') return null;
  
  // Don't show on auth or onboarding
  if (location.pathname === '/auth' || location.pathname === '/onboarding' || location.pathname === '/') {
    return null;
  }

  return (
    <Link to="/chat">
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={cn(
          'fixed bottom-20 right-4 z-40',
          'w-14 h-14 rounded-full',
          'bg-gradient-sacred shadow-sacred',
          'flex items-center justify-center',
          'transition-shadow hover:shadow-xl'
        )}
      >
        <MessageCircle className="w-6 h-6 text-primary-foreground" />
      </motion.button>
    </Link>
  );
}
