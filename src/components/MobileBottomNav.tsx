import { Home, Info, Terminal, Layers, Mail } from 'lucide-react';
import { PageRoute, EventCategoryId } from '../types';

interface MobileBottomNavProps {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute, category?: EventCategoryId) => void;
  introHidden?: boolean;
}

const MOBILE_TABS: { id: PageRoute; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'about', label: 'About', icon: Info },
  { id: 'hackathon', label: 'Hackathon', icon: Terminal },
  { id: 'events', label: 'Events', icon: Layers },
  { id: 'contact', label: 'Contact', icon: Mail },
];

export function MobileBottomNav({
  activeRoute,
  onNavigate,
  introHidden = false,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className={`md:hidden fixed bottom-0 left-0 right-0 z-[88] bg-[#161616]/95 backdrop-blur-md border-t border-[#2C2C2C] pb-safe shadow-[0_-8px_30px_rgba(0,0,0,0.65)] transition-opacity duration-700 ${
        introHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="grid grid-cols-5 h-14 items-center">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeRoute === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id, tab.id === 'events' ? 'technical' : undefined)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
                isActive ? 'text-[#F5B800]' : 'text-[#A8A8A8] hover:text-[#F5F5F5]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-3 right-3 h-[2px] bg-[#F5B800] rounded-full"
                />
              )}
              <Icon
                className="w-[19px] h-[19px]"
                strokeWidth={isActive ? 2.4 : 1.75}
              />
              <span className="text-[10px] font-medium tracking-tight leading-none">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
