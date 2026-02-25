import { Outlet } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { MoonBackground } from '../ui/MoonBackground';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-background relative">
      <MoonBackground />
      <main className="relative z-10 pb-20 safe-top">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
