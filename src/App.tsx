/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { EventCategoryId, PageRoute, SymposiumEvent, ToastMessage } from './types';
import { ALL_EVENTS } from './data/events';
import { AuthProvider, useAuth } from './context/AuthContext';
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

function parseHashRoute(): {
  route: PageRoute;
  category: EventCategoryId;
  organizerEventId: string | null;
  attendanceRegId: string | null;
} {
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  const [rawSegment = '', rawSub] = rawHash.split('/');
  const segment = rawSegment.toLowerCase();
  const subLower = rawSub ? rawSub.toLowerCase() : undefined;

  const validCats: EventCategoryId[] = [
    'technical',
    'fiesta',
    'title',
    'online',
  ];

  if (segment === 'about') return { route: 'about', category: 'technical', organizerEventId: null, attendanceRegId: null };
  if (segment === 'hackathon') return { route: 'hackathon', category: 'technical', organizerEventId: null, attendanceRegId: null };
  if (segment === 'schedule') return { route: 'schedule', category: 'technical', organizerEventId: null, attendanceRegId: null };
  if (segment === 'contact') return { route: 'contact', category: 'technical', organizerEventId: null, attendanceRegId: null };
  if (segment === 'dashboard') return { route: 'dashboard', category: 'technical', organizerEventId: null, attendanceRegId: null };
  if (segment === 'super-admin') return { route: 'super-admin', category: 'technical', organizerEventId: null, attendanceRegId: null };
  if (segment === 'admin') {
    return { route: 'admin', category: 'technical', organizerEventId: subLower || null, attendanceRegId: null };
  }
  if (segment === 'attendance') {
    const regId = rawSub ? decodeURIComponent(rawSub.split('?')[0].trim()) : '';
    return { route: 'attendance', category: 'technical', organizerEventId: null, attendanceRegId: regId || null };
  }
  if (segment === 'events') {
    const cat = validCats.includes(subLower as EventCategoryId)
      ? (subLower as EventCategoryId)
      : 'technical';
    return { route: 'events', category: cat, organizerEventId: null, attendanceRegId: null };
  }
  return { route: 'home', category: 'technical', organizerEventId: null, attendanceRegId: null };
}

function AppContent() {
  const { user, profileComplete } = useAuth();
  const initial = parseHashRoute();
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

  const navigate = useCallback((nextRoute: PageRoute, category?: EventCategoryId) => {
    const nextCat = category ?? 'technical';
    setRoute(nextRoute);
    if (category) {
      setActiveCategory(category);
    }

    const nextHash =
      nextRoute === 'home'
        ? '#/'
        : nextRoute === 'events'
          ? `#/events/${nextCat}`
          : `#/${nextRoute}`;

    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashOrPop = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      setActiveCategory(parsed.category);
      setOrganizerEventId(parsed.organizerEventId);
      setAttendanceRegId(parsed.attendanceRegId);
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
      setRegisteringEvent(event);
    },
    [user, profileComplete]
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
    // If login/profile was triggered while registering for a specific event, continue into that modal.
    // Otherwise DO NOT auto-redirect to dashboard — the Hero shows "Go to Dashboard".
    if (pendingRegisterEvent) {
      const nextEvent = pendingRegisterEvent;
      setPendingRegisterEvent(null);
      setRegisteringEvent(nextEvent);
    }
  }, [pendingRegisterEvent]);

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
                const nextHash = eventId ? `#/admin/${eventId}` : '#/admin';
                if (window.location.hash !== nextHash) {
                  window.history.pushState(null, '', nextHash);
                }
              }}
              onOpenAttendance={(regId) => {
                setAttendanceRegId(regId);
                setRoute('attendance');
                const nextHash = `#/attendance/${encodeURIComponent(regId)}`;
                if (window.location.hash !== nextHash) {
                  window.history.pushState(null, '', nextHash);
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
                const nextHash = `#/attendance/${encodeURIComponent(nextRegId)}`;
                if (window.location.hash !== nextHash) {
                  window.history.pushState(null, '', nextHash);
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenAdminHub={(eventId) => {
                setOrganizerEventId(eventId ?? null);
                setRoute('admin');
                const nextHash = eventId ? `#/admin/${eventId}` : '#/admin';
                if (window.location.hash !== nextHash) {
                  window.history.pushState(null, '', nextHash);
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
          onClose={() => setRegisteringEvent(null)}
          onSuccessToast={(title, desc) => pushToast('success', title, desc)}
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
