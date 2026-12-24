/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { EventCategoryId, PageRoute, SymposiumEvent, ToastMessage } from './types';
import { ALL_EVENTS } from './data/events';
import { AuthProvider, useAuth } from './context/AuthContext';
import { getParticipantRegistrations } from './services/participants';
import { IntroLoader, IntroStage } from './components/IntroLoader';
import { ScrollProgress } from './components/ScrollProgress';
import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Hero } from './components/Hero';
import { WelcomeSection } from './components/WelcomeSection';
import { EventCategory } from './components/EventCategory';
import { WhyTakePart } from './components/WhyTakePart';
import { AboutPage } from './components/AboutPage';
import { HackathonPage } from './components/HackathonPage';
import { EventsPage } from './components/EventsPage';
import { SchedulePreview } from './components/SchedulePreview';
import { SchedulePage } from './components/SchedulePage';
import { ContactForm } from './components/ContactForm';
import { DashboardPage } from './components/DashboardPage';
import { AdminPage } from './components/AdminPage';
import { OrganizerPage } from './components/OrganizerPage';
import { AttendancePage } from './components/AttendancePage';
import { RegistrationModal } from './components/RegistrationModal';
import { AuthModal, type AuthModalMode } from './components/AuthModal';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/Toast';

interface ParsedRoute {
  route: PageRoute;
  category: EventCategoryId;
  organizerEventId: string | null;
  attendanceRegId: string | null;
  canonicalUrl: string;
}

const VALID_EVENT_CATS: EventCategoryId[] = [
  'technical',
  'fiesta',
  'title',
  'online',
];

function parseSegments(
  rawSegment: string,
  rawSub: string | undefined,
  fromHash: boolean
): ParsedRoute {
  const segment = rawSegment.toLowerCase();
  const subLower = rawSub ? rawSub.toLowerCase() : undefined;

  if (segment === 'about') {
    return { route: 'about', category: 'technical', organizerEventId: null, attendanceRegId: null, canonicalUrl: '/about' };
  }
  if (segment === 'hackathon') {
    return { route: 'hackathon', category: 'technical', organizerEventId: null, attendanceRegId: null, canonicalUrl: '/hackathon' };
  }
  if (segment === 'schedule') {
    return { route: 'schedule', category: 'technical', organizerEventId: null, attendanceRegId: null, canonicalUrl: '/schedule' };
  }
  if (segment === 'contact') {
    return { route: 'contact', category: 'technical', organizerEventId: null, attendanceRegId: null, canonicalUrl: '/contact' };
  }
  if (segment === 'dashboard') {
    return { route: 'dashboard', category: 'technical', organizerEventId: null, attendanceRegId: null, canonicalUrl: '/dashboard' };
  }
  // Admin and Super Admin panels are ONLY accessible via /#/admin and /#/super-admin
  if (fromHash && segment === 'super-admin') {
    return { route: 'super-admin', category: 'technical', organizerEventId: null, attendanceRegId: null, canonicalUrl: '/#/super-admin' };
  }
  if (fromHash && segment === 'admin') {
    const eventId = subLower || null;
    return {
      route: 'admin',
      category: 'technical',
      organizerEventId: eventId,
      attendanceRegId: null,
      canonicalUrl: eventId ? `/#/admin/${eventId}` : '/#/admin',
    };
  }
  if (segment === 'attendance') {
    const regId = rawSub ? decodeURIComponent(rawSub.split('?')[0].trim()) : '';
    return {
      route: 'attendance',
      category: 'technical',
      organizerEventId: null,
      attendanceRegId: regId || null,
      canonicalUrl: regId ? `/attendance/${encodeURIComponent(regId)}` : '/attendance',
    };
  }
  if (segment === 'events') {
    const cat = VALID_EVENT_CATS.includes(subLower as EventCategoryId)
      ? (subLower as EventCategoryId)
      : 'technical';
    return {
      route: 'events',
      category: cat,
      organizerEventId: null,
      attendanceRegId: null,
      canonicalUrl: `/events/${cat}`,
    };
  }
  return { route: 'home', category: 'technical', organizerEventId: null, attendanceRegId: null, canonicalUrl: '/' };
}

function parseRoute(): ParsedRoute {
  // Admin and Super Admin panels live under /#/admin and /#/super-admin.
  // Also accept legacy #/<route> URLs so old bookmarks/QR codes keep working.
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
  if (rawHash) {
    const [rawSegment = '', rawSub] = rawHash.split('/');
    return parseSegments(rawSegment, rawSub, true);
  }

  const rawPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (rawPath) {
    const [rawSegment = '', rawSub] = rawPath.split('/');
    return parseSegments(rawSegment, rawSub, false);
  }

  return { route: 'home', category: 'technical', organizerEventId: null, attendanceRegId: null, canonicalUrl: '/' };
}

function getCurrentRouteUrl(): string {
  return `${window.location.pathname}${window.location.hash}`;
}

function buildRouteUrl(nextRoute: PageRoute, category?: EventCategoryId, sub?: string | null): string {
  if (nextRoute === 'super-admin') return '/#/super-admin';
  if (nextRoute === 'admin') return sub ? `/#/admin/${sub}` : '/#/admin';
  if (nextRoute === 'attendance') return sub ? `/attendance/${encodeURIComponent(sub)}` : '/attendance';
  if (nextRoute === 'home') return '/';
  if (nextRoute === 'events') return `/events/${category ?? 'technical'}`;
  return `/${nextRoute}`;
}

function AppContent() {
  const { user, profileComplete } = useAuth();
  const initial = parseRoute();
  const [route, setRoute] = useState<PageRoute>(initial.route);
  const [activeCategory, setActiveCategory] = useState<EventCategoryId>(initial.category);
  const [organizerEventId, setOrganizerEventId] = useState<string | null>(initial.organizerEventId);
  const [attendanceRegId, setAttendanceRegId] = useState<string | null>(initial.attendanceRegId);
  const [introDone, setIntroDone] = useState(false);
  const [introStage, setIntroStage] = useState<IntroStage>(
    initial.route === 'home' ? 'intro' : 'done'
  );
  const [registeringEvent, setRegisteringEvent] = useState<SymposiumEvent | null>(null);
  const [pendingRegisterEvent, setPendingRegisterEvent] = useState<SymposiumEvent | null>(null);
  const [registeredEventIds, setRegisteredEventIds] = useState<Set<string>>(() => new Set());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleCloseRegistration = useCallback(() => {
    setRegisteringEvent(null);
  }, []);

  const handleRegistrationSuccessToast = useCallback((title: string, desc: string) => {
    pushToast('success', title, desc);
  }, [pushToast]);

  const handleEventRegistered = useCallback((eventId: string) => {
    setRegisteredEventIds((prev) => {
      if (prev.has(eventId)) return prev;
      const next = new Set(prev);
      next.add(eventId);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setRegisteredEventIds(new Set());
      return;
    }
    let cancelled = false;
    void getParticipantRegistrations(user.uid, user.email)
      .then((regs) => {
        if (cancelled) return;
        setRegisteredEventIds(new Set(regs.map((r) => r.eventId).filter(Boolean)));
      })
      .catch(() => {
        // Non-fatal: server-side duplicate check still runs on submit
      });
    return () => {
      cancelled = true;
    };
  }, [user?.uid, user?.email]);

  const navigate = useCallback((nextRoute: PageRoute, category?: EventCategoryId) => {
    const nextCat = category ?? 'technical';
    setRoute(nextRoute);
    if (category) {
      setActiveCategory(category);
    }

    const nextUrl = buildRouteUrl(nextRoute, nextCat);
    if (getCurrentRouteUrl() !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const current = parseRoute();
    if (getCurrentRouteUrl() !== current.canonicalUrl) {
      window.history.replaceState(null, '', current.canonicalUrl);
    }

    const onHashOrPop = () => {
      const parsed = parseRoute();
      setRoute(parsed.route);
      setActiveCategory(parsed.category);
      setOrganizerEventId(parsed.organizerEventId);
      setAttendanceRegId(parsed.attendanceRegId);
      if (getCurrentRouteUrl() !== parsed.canonicalUrl) {
        window.history.replaceState(null, '', parsed.canonicalUrl);
      }
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  const openAuthModal = useCallback((mode: AuthModalMode) => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleRegisterEvent = useCallback(
    (event: SymposiumEvent) => {
      if (event.registrationUrl) {
        window.open(event.registrationUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      // Require Google login + completed profile before registering for any event
      if (!user || !profileComplete) {
        setPendingRegisterEvent(event);
        setAuthModalMode('register');
        setAuthModalOpen(true);
        return;
      }
      if (registeredEventIds.has(event.id)) {
        pushToast(
          'info',
          'Already Registered',
          `You are already registered for ${event.name}. View your entry on the dashboard.`
        );
        navigate('dashboard');
        return;
      }
      setRegisteringEvent(event);
    },
    [user, profileComplete, registeredEventIds, pushToast, navigate]
  );

  const handleQuickRegister = useCallback(() => {
    if (!user || !profileComplete) {
      setPendingRegisterEvent(null);
      setAuthModalMode('register');
      setAuthModalOpen(true);
      return;
    }
    if (route === 'events') {
      const firstInCat = ALL_EVENTS.find((e) => e.category === activeCategory);
      if (firstInCat) {
        handleRegisterEvent(firstInCat);
        return;
      }
    }
    navigate('events', 'technical');
  }, [user, profileComplete, route, activeCategory, handleRegisterEvent, navigate]);

  const handleAuthComplete = useCallback(() => {
    setAuthModalOpen(false);
    // If login/profile was triggered while registering for a specific event, continue into that modal
    // unless the user is already registered for it.
    if (pendingRegisterEvent) {
      const nextEvent = pendingRegisterEvent;
      setPendingRegisterEvent(null);
      if (registeredEventIds.has(nextEvent.id)) {
        pushToast(
          'info',
          'Already Registered',
          `You are already registered for ${nextEvent.name}. View your entry on the dashboard.`
        );
        navigate('dashboard');
        return;
      }
      setRegisteringEvent(nextEvent);
    }
  }, [pendingRegisterEvent, registeredEventIds, pushToast, navigate]);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  const introHidden = route === 'home' && introStage === 'intro';
  const navRevealing = route === 'home' && introStage === 'impact';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-[#F5F5F5]">
        <ScrollProgress />
        <IntroLoader
          enabled={route === 'home'}
          onStageChange={setIntroStage}
          onComplete={handleIntroComplete}
        />

        <Navbar
          activeRoute={route}
          activeCategory={activeCategory}
          onNavigate={navigate}
          onQuickRegister={handleQuickRegister}
          isAuthenticated={Boolean(user)}
          userPhotoURL={user?.photoURL ?? null}
          onLoginClick={() => {
            setPendingRegisterEvent(null);
            openAuthModal('login');
          }}
          introHidden={introHidden}
          introNonInteractive={introHidden || navRevealing}
        />

        <main className="flex-1">
          {route === 'home' && (
            <>
              <Hero
                ready={introDone}
                introStage={introStage}
                isAuthenticated={Boolean(user)}
                onExploreEvents={() => navigate('events', 'technical')}
                onQuickRegister={handleQuickRegister}
                onLoginClick={() => {
                  setPendingRegisterEvent(null);
                  openAuthModal('login');
                }}
                onGoToDashboard={() => navigate('dashboard')}
                onNavigate={navigate}
              />
              <WelcomeSection />
              <EventCategory
                onSelectCategory={(cat) => navigate('events', cat)}
              />
              <WhyTakePart
                onExploreEvents={() => navigate('events', 'technical')}
                onGoHackathon={() => navigate('hackathon')}
              />
              <SchedulePreview onViewFullSchedule={() => navigate('schedule')} />
            </>
          )}

          {route === 'about' && (
            <AboutPage onExploreEvents={() => navigate('events', 'technical')} />
          )}

          {route === 'hackathon' && (
            <HackathonPage onRegisterHackathon={handleRegisterEvent} />
          )}

          {route === 'events' && (
            <EventsPage
              activeCategory={activeCategory}
              onSelectCategory={(cat) => navigate('events', cat)}
              onRegisterEvent={handleRegisterEvent}
              registeredEventIds={registeredEventIds}
              onGoToDashboard={() => navigate('dashboard')}
            />
          )}

          {route === 'schedule' && (
            <SchedulePage onRegisterEvent={handleRegisterEvent} />
          )}

          {route === 'contact' && <ContactForm />}

          {route === 'dashboard' && (
            <DashboardPage
              onExploreEvents={() => navigate('events', 'technical')}
              onGoHome={() => navigate('home')}
              onOpenLogin={() => {
                setPendingRegisterEvent(null);
                openAuthModal('login');
              }}
              onEditProfile={() => {
                setPendingRegisterEvent(null);
                openAuthModal('edit-profile');
              }}
              onToast={pushToast}
            />
          )}

          {route === 'super-admin' && (
            <AdminPage
              onExit={() => navigate('home')}
              onToast={pushToast}
            />
          )}

          {route === 'admin' && (
            <OrganizerPage
              initialEventId={organizerEventId}
              onExit={() => navigate('home')}
              onSelectEventHash={(eventId) => {
                setOrganizerEventId(eventId);
                const nextUrl = buildRouteUrl('admin', undefined, eventId);
                if (getCurrentRouteUrl() !== nextUrl) {
                  window.history.pushState(null, '', nextUrl);
                }
              }}
              onOpenAttendance={(regId) => {
                setAttendanceRegId(regId);
                setRoute('attendance');
                const nextUrl = buildRouteUrl('attendance', undefined, regId);
                if (getCurrentRouteUrl() !== nextUrl) {
                  window.history.pushState(null, '', nextUrl);
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onToast={pushToast}
            />
          )}

          {route === 'attendance' && (
            <AttendancePage
              registrationId={attendanceRegId}
              onScanNavigate={(nextRegId) => {
                setAttendanceRegId(nextRegId);
                const nextUrl = buildRouteUrl('attendance', undefined, nextRegId);
                if (getCurrentRouteUrl() !== nextUrl) {
                  window.history.pushState(null, '', nextUrl);
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenAdminHub={(eventId) => {
                setOrganizerEventId(eventId ?? null);
                setRoute('admin');
                const nextUrl = buildRouteUrl('admin', undefined, eventId ?? null);
                if (getCurrentRouteUrl() !== nextUrl) {
                  window.history.pushState(null, '', nextUrl);
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onToast={pushToast}
            />
          )}
        </main>

        {route !== 'super-admin' && route !== 'admin' && route !== 'attendance' && <Footer onNavigate={navigate} />}

        {route !== 'super-admin' && route !== 'admin' && route !== 'attendance' && (
          <MobileBottomNav
            activeRoute={route}
            onNavigate={navigate}
            introHidden={introHidden || navRevealing}
          />
        )}

        <AuthModal
          open={authModalOpen}
          mode={authModalMode}
          pendingEventName={pendingRegisterEvent?.name ?? null}
          onClose={() => {
            setAuthModalOpen(false);
            setPendingRegisterEvent(null);
          }}
          onComplete={handleAuthComplete}
          onToast={pushToast}
        />

        <RegistrationModal
          event={registeringEvent}
          onClose={handleCloseRegistration}
          onSuccessToast={handleRegistrationSuccessToast}
          onRegistered={handleEventRegistered}
          onGoToDashboard={() => navigate('dashboard')}
        />

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
