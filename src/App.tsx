/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { EventCategoryId, PageRoute, SymposiumEvent, ToastMessage } from './types';
import { ALL_EVENTS } from './data/events';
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
import { RegistrationModal } from './components/RegistrationModal';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/Toast';

function parseHashRoute(): { route: PageRoute; category: EventCategoryId } {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  const [segment, sub] = hash.split('/');

  const validCats: EventCategoryId[] = [
    'technical',
    'fiesta',
    'title',
    'online',
  ];

  if (segment === 'about') return { route: 'about', category: 'technical' };
  if (segment === 'hackathon') return { route: 'hackathon', category: 'technical' };
  if (segment === 'schedule') return { route: 'schedule', category: 'technical' };
  if (segment === 'contact') return { route: 'contact', category: 'technical' };
  if (segment === 'events') {
    const cat = validCats.includes(sub as EventCategoryId)
      ? (sub as EventCategoryId)
      : 'technical';
    return { route: 'events', category: cat };
  }
  return { route: 'home', category: 'technical' };
}

export default function App() {
  const initial = parseHashRoute();
  const [route, setRoute] = useState<PageRoute>(initial.route);
  const [activeCategory, setActiveCategory] = useState<EventCategoryId>(initial.category);
  const [introDone, setIntroDone] = useState(false);
  const [introStage, setIntroStage] = useState<IntroStage>(
    initial.route === 'home' ? 'intro' : 'done'
  );
  const [registeringEvent, setRegisteringEvent] = useState<SymposiumEvent | null>(null);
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
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  const handleRegisterEvent = useCallback((event: SymposiumEvent) => {
    if (event.registrationUrl) {
      window.open(event.registrationUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setRegisteringEvent(event);
  }, []);

  const handleQuickRegister = useCallback(() => {
    if (route === 'events') {
      const firstInCat = ALL_EVENTS.find((e) => e.category === activeCategory);
      if (firstInCat) {
        handleRegisterEvent(firstInCat);
        return;
      }
    }
    navigate('events', 'technical');
  }, [route, activeCategory, handleRegisterEvent, navigate]);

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
          introHidden={introHidden}
          introNonInteractive={introHidden || navRevealing}
        />

        <main className="flex-1">
          {route === 'home' && (
            <>
              <Hero
                ready={introDone}
                introStage={introStage}
                onExploreEvents={() => navigate('events', 'technical')}
                onQuickRegister={() => navigate('events', 'technical')}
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
        </main>

        <Footer onNavigate={navigate} />

        <MobileBottomNav
          activeRoute={route}
          onNavigate={navigate}
          introHidden={introHidden || navRevealing}
        />

        <RegistrationModal
          event={registeringEvent}
          onClose={() => setRegisteringEvent(null)}
          onSuccessToast={(title, desc) => pushToast('success', title, desc)}
        />

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  );
}
