import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ArrowUpRight, LayoutDashboard, LogIn } from 'lucide-react';
import { BRAND_ASSETS } from '../config/symposium';
import { EVENT_CATEGORIES } from '../data/events';
import { EventCategoryId, PageRoute } from '../types';

interface NavbarProps {
  activeRoute: PageRoute;
  activeCategory: EventCategoryId;
  onNavigate: (route: PageRoute, category?: EventCategoryId) => void;
  onQuickRegister: () => void;
  isAuthenticated?: boolean;
  userPhotoURL?: string | null;
  onLoginClick?: () => void;
  introHidden?: boolean;
  introNonInteractive?: boolean;
}

export function Navbar({
  activeRoute,
  activeCategory,
  onNavigate,
  onQuickRegister,
  isAuthenticated = false,
  userPhotoURL = null,
  onLoginClick,
  introHidden = false,
  introNonInteractive = false,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileEventsOpen, setMobileEventsOpen] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const handleNavClick = (route: PageRoute, category?: EventCategoryId) => {
    setDropdownOpen(false);
    setMobileOpen(false);
    onNavigate(route, category);
  };

  const openDropdown = () => {
    if (closeTimeoutRef.current) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setDropdownOpen(true);
  };

  const scheduleCloseDropdown = () => {
    closeTimeoutRef.current = window.setTimeout(() => {
      setDropdownOpen(false);
    }, 140);
  };

  const navItems: { id: PageRoute; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'hackathon', label: 'Hackathon' },
    { id: 'events', label: 'Events' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <>
      {/* Compact 56px mobile top bar, 72px desktop bar */}
      <header
        className={`fixed top-0 left-0 right-0 z-[90] transition-all duration-300 ${
          introHidden ? 'opacity-0 pointer-events-none' : introNonInteractive ? 'pointer-events-none' : 'opacity-100'
        } ${
          scrolled
            ? 'bg-[#161616]/94 backdrop-blur-md border-b border-[#2C2C2C] shadow-[0_8px_32px_rgba(0,0,0,0.45)]'
            : 'bg-gradient-to-b from-[#0A0A0A]/85 to-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-[72px] flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Brand Logo + Wordmark */}
          <a
            data-intro-reveal
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('home');
            }}
            className="flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0 group min-h-[44px]"
          >
            <img
              src={BRAND_ASSETS.pinnacleLogo}
              alt="Pinnacle 27"
              className="h-8 md:h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <span className="font-tech text-sm sm:text-base md:text-lg font-bold tracking-[0.12em] text-[#F5F5F5] whitespace-nowrap">
              PINNACLE<span className="text-[#F5B800]">&apos;27</span>
            </span>
          </a>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            data-intro-reveal
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 lg:gap-9 text-sm font-medium"
          >
            {navItems.map((item) => {
              if (item.id === 'events') {
                const isEventsActive = activeRoute === 'events';
                return (
                  <div
                    key={item.id}
                    ref={dropdownRef}
                    className="relative"
                    onMouseEnter={openDropdown}
                    onMouseLeave={scheduleCloseDropdown}
                  >
                    <button
                      type="button"
                      aria-expanded={dropdownOpen}
                      aria-haspopup="menu"
                      onClick={() => setDropdownOpen((prev) => !prev)}
                      data-active={isEventsActive}
                      className={`nav-link-underline inline-flex items-center gap-1.5 py-1 whitespace-nowrap shrink-0 transition-colors duration-200 ${
                        isEventsActive
                          ? 'text-[#F5B800]'
                          : 'text-[#F5F5F5]/85 hover:text-[#F5B800]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          dropdownOpen ? 'rotate-180 text-[#F5B800]' : ''
                        }`}
                      />
                    </button>

                    {/* Events Dropdown */}
                    <div
                      role="menu"
                      aria-label="Event Categories"
                      className={`absolute left-1/2 -translate-x-1/2 top-full pt-3 w-64 transition-all duration-250 ${
                        dropdownOpen
                          ? 'opacity-100 translate-y-0 pointer-events-auto'
                          : 'opacity-0 -translate-y-2 pointer-events-none'
                      }`}
                    >
                      <div className="bg-[#161616] border border-[#2C2C2C] rounded-xl p-2 shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
                        {EVENT_CATEGORIES.map((cat, idx) => {
                          const selected =
                            activeRoute === 'events' && activeCategory === cat.id;
                          return (
                            <button
                              key={cat.id}
                              role="menuitem"
                              type="button"
                              onClick={() => handleNavClick('events', cat.id)}
                              style={{
                                transitionDelay: dropdownOpen ? `${idx * 40}ms` : '0ms',
                              }}
                              className={`w-full text-left px-3.5 py-2.5 rounded-lg flex items-center justify-between gap-3 transition-all duration-200 ${
                                selected
                                  ? 'bg-[#F5B800]/12 text-[#F5B800]'
                                  : 'text-[#F5F5F5] hover:bg-[#0A0A0A] hover:text-[#F5B800]'
                              }`}
                            >
                              <span className="text-sm font-medium whitespace-nowrap">
                                {cat.label}
                              </span>
                              <span className="font-mono-tech text-xs text-[#A8A8A8] tabular-nums">
                                {cat.count} {cat.count === 1 ? 'Event' : 'Events'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              }

              const isActive = activeRoute === item.id;
              return (
                <a
                  key={item.id}
                  href={`#/${item.id === 'home' ? '' : item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }}
                  data-active={isActive}
                  className={`nav-link-underline py-1 whitespace-nowrap shrink-0 transition-colors duration-200 ${
                    isActive
                      ? 'text-[#F5B800]'
                      : 'text-[#F5F5F5]/85 hover:text-[#F5B800]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Auth/Dashboard + Primary Action + Mobile Drawer Trigger */}
          <div data-intro-reveal className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {activeRoute !== 'admin' && activeRoute !== 'super-admin' && (
              <>
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => handleNavClick('dashboard')}
                    className={`hidden sm:inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] md:min-h-[42px] rounded-lg border text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 transition-all duration-180 ${
                      activeRoute === 'dashboard'
                        ? 'border-[#F5B800] bg-[#F5B800]/15 text-[#F5B800]'
                        : 'border-[#2C2C2C] bg-[#161616]/90 text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800]'
                    }`}
                  >
                    {userPhotoURL ? (
                      <img
                        src={userPhotoURL}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 rounded-full object-cover"
                      />
                    ) : (
                      <LayoutDashboard className="w-3.5 h-3.5" />
                    )}
                    <span>Dashboard</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onLoginClick}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] md:min-h-[42px] rounded-lg border border-[#2C2C2C] bg-[#161616]/90 text-[#F5F5F5] text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 hover:border-[#F5B800] hover:text-[#F5B800] transition-all duration-180"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Login</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onQuickRegister}
                  className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-2 md:py-2.5 min-h-[40px] md:min-h-[42px] rounded-lg bg-[#F5B800] text-[#0A0A0A] text-[11px] sm:text-xs font-bold tracking-wider uppercase whitespace-nowrap shrink-0 hover:bg-[#FFD54A] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-6px_rgba(245,184,0,0.45)] active:scale-[0.97] transition-all duration-180"
                >
                  <span>Register</span>
                  <span className="hidden sm:inline">Now</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {/* Animated Hamburger-to-Close Button for Category & Quick Menu on Mobile */}
            <button
              type="button"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden relative w-11 h-11 flex items-center justify-center rounded-lg border border-[#2C2C2C] bg-[#161616]/90 text-[#F5F5F5] hover:border-[#F5B800] transition-colors"
            >
              <span className="sr-only">{mobileOpen ? 'Close navigation' : 'Open navigation'}</span>
              <div className="w-5 h-4 relative flex flex-col justify-between">
                <span
                  className={`block h-0.5 w-full bg-current rounded transition-all duration-300 origin-center ${
                    mobileOpen ? 'translate-y-[7px] rotate-45 bg-[#F5B800]' : ''
                  }`}
                />
                <span
                  className={`block h-0.5 w-full bg-current rounded transition-all duration-200 ${
                    mobileOpen ? 'opacity-0 scale-x-0' : ''
                  }`}
                />
                <span
                  className={`block h-0.5 w-full bg-current rounded transition-all duration-300 origin-center ${
                    mobileOpen ? '-translate-y-[7px] -rotate-45 bg-[#F5B800]' : ''
                  }`}
                />
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Menu (Full Category & Section Directory) */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-[95] md:hidden transition-opacity duration-350 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
        <nav
          aria-label="Mobile Navigation"
          className={`absolute top-0 right-0 bottom-0 w-[86%] max-w-sm bg-[#0A0A0A] border-l border-[#2C2C2C] pt-20 pb-24 px-5 flex flex-col justify-between overflow-y-auto transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="space-y-1">
            {navItems.map((item) => {
              if (item.id === 'events') {
                return (
                  <div key={item.id} className="border-b border-[#2C2C2C]/70 pb-3">
                    <button
                      type="button"
                      onClick={() => setMobileEventsOpen((prev) => !prev)}
                      className={`w-full min-h-[48px] flex items-center justify-between py-2 text-lg font-display font-bold transition-colors ${
                        activeRoute === 'events' ? 'text-[#F5B800]' : 'text-[#F5F5F5]'
                      }`}
                    >
                      <span>Events</span>
                      <ChevronDown
                        className={`w-5 h-5 transition-transform duration-200 ${
                          mobileEventsOpen ? 'rotate-180 text-[#F5B800]' : ''
                        }`}
                      />
                    </button>
                    {mobileEventsOpen && (
                      <div className="pl-2 space-y-1 mt-1">
                        {EVENT_CATEGORIES.map((cat) => {
                          const isCatActive =
                            activeRoute === 'events' && activeCategory === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => handleNavClick('events', cat.id)}
                              className={`w-full min-h-[44px] flex items-center justify-between py-2 px-3 rounded-lg text-sm transition-colors ${
                                isCatActive
                                  ? 'bg-[#F5B800]/12 text-[#F5B800] font-semibold'
                                  : 'text-[#A8A8A8] hover:text-[#F5F5F5]'
                              }`}
                            >
                              <span>{cat.label}</span>
                              <span className="font-mono-tech text-xs tabular-nums">
                                {cat.count} {cat.count === 1 ? 'Event' : 'Events'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              const isActive = activeRoute === item.id;
              return (
                <a
                  key={item.id}
                  href={`#/${item.id === 'home' ? '' : item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }}
                  className={`min-h-[48px] flex items-center py-2 text-lg font-display font-bold border-b border-[#2C2C2C]/70 transition-colors ${
                    isActive ? 'text-[#F5B800]' : 'text-[#F5F5F5] hover:text-[#F5B800]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          <div className="pt-6 space-y-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => handleNavClick('dashboard')}
                className="w-full min-h-[48px] py-3 px-5 rounded-xl border border-[#F5B800]/60 bg-[#F5B800]/10 text-[#F5B800] font-bold text-sm tracking-wider uppercase flex items-center justify-center gap-2 hover:bg-[#F5B800]/20 transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Go to Dashboard</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLoginClick?.();
                }}
                className="w-full min-h-[48px] py-3 px-5 rounded-xl border border-[#2C2C2C] bg-[#161616] text-[#F5F5F5] font-bold text-sm tracking-wider uppercase flex items-center justify-center gap-2 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Login with Google</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onQuickRegister();
              }}
              className="w-full min-h-[48px] py-3.5 px-5 rounded-xl bg-[#F5B800] text-[#0A0A0A] font-bold text-sm tracking-wider uppercase flex items-center justify-center gap-2 hover:bg-[#FFD54A] transition-colors"
            >
              <span>Register Now</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <p className="text-xs text-[#A8A8A8] text-center pt-1">
              Department of IT · Easwari Engineering College
            </p>
          </div>
        </nav>
      </div>
    </>
  );
}
