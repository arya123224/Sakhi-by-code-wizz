import { useEffect, useState } from 'react';
import { IntroAnimation } from './pages/IntroAnimation';
import { ChatbotInterface } from './pages/ChatbotInterface';
import { LandingPage } from './components/layout/LandingPage';
import { SakhiDashboard } from './components/layout/SakhiDashboard';
import { OnboardingFlip } from './components/layout/OnboardingFlip';
import { PlatinumCinemaStage } from './components/canvas/PlatinumCinemaStage';
import { SakhiWordmarkReveal } from './components/canvas/SakhiWordmarkReveal';
import { AuthFlowWrapper } from './components/auth/AuthFlowWrapper';
import { signOut, tryRestoreSession, restoreCognitoSession, type SakhiUser } from './utils/authLogic';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play, RotateCcw, MessageCircle, ArrowLeft } from 'lucide-react';

type AppState = 'landing' | 'platinum-auth' | 'main' | 'onboarding' | 'sia-intro' | 'chatbot';

const SAKHI_APP_STATE_KEY = 'sakhi_active_app_state';
const VALID_APP_STATES: AppState[] = ['landing', 'platinum-auth', 'main', 'onboarding', 'sia-intro', 'chatbot'];

function resolveInitialAppState(): AppState {
  try {
    if (typeof window !== 'undefined') {
      const hashState = window.location.hash.replace(/^#\/?/, '').split('/')[0] as AppState;
      if (VALID_APP_STATES.includes(hashState)) return hashState;

      const saved = window.localStorage.getItem(SAKHI_APP_STATE_KEY) as AppState | null;
      if (saved && VALID_APP_STATES.includes(saved)) return saved;
    }
  } catch {}
  return 'landing';
}

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => resolveInitialAppState());
  const [appHistory, setAppHistory] = useState<AppState[]>([]);
  const [fadeOut, setFadeOut] = useState(false);
  const [user, setUser] = useState<SakhiUser | null>(() => tryRestoreSession());
  const [motionPaused, setMotionPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAKHI_APP_STATE_KEY, appState);
    } catch {}
  }, [appState]);

  const navigateTo = (nextState: AppState, recordHistory = true) => {
    setAppState((prevState) => {
      if (recordHistory && prevState !== nextState) {
        setAppHistory((prev) => [...prev, prevState]);
      }
      return nextState;
    });
  };

  // Restore session on browser refresh while keeping the user on their current page
  useEffect(() => {
    const existing = tryRestoreSession();
    if (existing) {
      setUser(existing);
      setAppState((prev) =>
        prev === 'landing' || prev === 'platinum-auth' ? 'main' : prev
      );
      return;
    }

    restoreCognitoSession().then((cognitoUser) => {
      if (cognitoUser) {
        setUser(cognitoUser);
        setAppState((prev) =>
          prev === 'landing' || prev === 'platinum-auth' ? 'main' : prev
        );
      }
    });
  }, []);

  const handleEnterFromLanding = () => {
    console.log('🌸 Enter button clicked! Transitioning to auth...');
    setFadeOut(true);
    setTimeout(() => {
      navigateTo('platinum-auth');
      setFadeOut(false);
      console.log('🌸 Now on platinum-auth page');
    }, 800);
  };

  const handleOpenOnboarding = () => {
    navigateTo('onboarding');
  };

  const handleOnboardingComplete = () => {
    navigateTo('landing');
  };

  const handleAuthSuccess = (loggedInUser: SakhiUser) => {
    setUser(loggedInUser);
    navigateTo('main');
  };

  const handleSignOut = () => {
    signOut();
    try {
      window.localStorage.removeItem(SAKHI_APP_STATE_KEY);
      window.localStorage.removeItem('sakhi_active_dashboard_tab');
    } catch {}
    setUser(null);
    setAppHistory([]);
    setAppState('landing');
  };

  const handleOpenChatbot = () => {
    try {
      const savedSia = localStorage.getItem('sakhi_sia_chat_history');
      if (savedSia) {
        const parsed = JSON.parse(savedSia);
        if (Array.isArray(parsed) && parsed.length > 0) {
          navigateTo('chatbot');
          return;
        }
      }
    } catch (e) {}
    navigateTo('sia-intro');
  };

  const handleSiaIntroComplete = () => {
    setFadeOut(true);
    setTimeout(() => {
      // Advance to chatbot without pushing sia-intro so Back returns cleanly to previous page
      navigateTo('chatbot', false);
      setFadeOut(false);
    }, 800);
  };

  const handleGlobalBack = () => {
    if (appHistory.length > 0) {
      const previous = appHistory[appHistory.length - 1];
      setAppHistory((prev) => prev.slice(0, -1));
      setAppState(previous);
      return;
    }

    if (appState !== 'landing') {
      setAppState('landing');
      return;
    }

    if (typeof window !== 'undefined') {
      const container = document.querySelector('.app-container');
      if (container && container.scrollTop > 0) {
        container.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (window.history.length > 1) {
        window.history.back();
      }
    }
  };

  const autostart = false;

  return (
    <div className={`app-container ${fadeOut ? 'fade-out' : ''}`} style={{ overflow: 'auto', height: '100vh' }}>
      {appState === 'landing' && (
        <LandingPage 
          onEnter={handleEnterFromLanding} 
          onOpenOnboarding={handleOpenOnboarding}
        />
      )}
      
      {appState === 'platinum-auth' && (
        <div className="min-h-screen w-full bg-[#efecef] text-[#18151d]">
          <AnimatePresence mode="wait">
            <motion.main
              key="auth-world"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="relative min-h-screen flex flex-col lg:grid lg:grid-cols-12"
            >
              {/* Full-Viewport Panoramic Background on Desktop */}
              <div className="hidden lg:block lg:fixed lg:inset-0 lg:pointer-events-none lg:z-0">
                <PlatinumCinemaStage
                  paused={motionPaused}
                  skipIntroDrift={autostart}
                  compact={false}
                />
              </div>

              {/* Mobile Cinematic Header */}
              <section
                aria-label="S.A.K.H.I Platinum Rose Introduction"
                className="relative z-10 h-[290px] sm:h-[340px] lg:h-auto lg:min-h-screen lg:col-span-7 overflow-hidden border-b lg:border-b-0 border-[#e3cdd6]"
              >
                {/* Mobile-only clipped stage */}
                <div className="lg:hidden">
                  <PlatinumCinemaStage
                    paused={motionPaused}
                    skipIntroDrift={autostart}
                    compact={true}
                  />
                </div>

                {/* Wordmark & Editorial Narrative Overlay */}
                <div className="relative z-10 h-full flex flex-col justify-between p-5 sm:p-10 lg:p-14">
                  {/* Top Minimal Brand Signature */}
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[12.5px] font-medium tracking-[0.04em] text-[#3a2530]">
                      Platinum Rose Edition
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReplayKey((k) => k + 1)}
                        aria-label="Replay S.A.K.H.I reveal"
                        className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-[9px] bg-white/85 border border-[#e3cdd6] text-[12px] font-medium text-[#2b2026] hover:bg-white transition-colors cursor-pointer shadow-xs"
                      >
                        <RotateCcw aria-hidden="true" className="w-3.5 h-3.5 text-[#9e4f68]" />
                        <span className="hidden sm:inline">Replay</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMotionPaused((p) => !p)}
                        aria-label={motionPaused ? 'Resume motion' : 'Pause motion'}
                        className="inline-flex items-center justify-center w-[34px] h-[34px] rounded-[9px] bg-white/85 border border-[#e3cdd6] text-[#2b2026] hover:bg-white transition-colors cursor-pointer shadow-xs"
                      >
                        {motionPaused ? (
                          <Play aria-hidden="true" className="w-3.5 h-3.5" />
                        ) : (
                          <Pause aria-hidden="true" className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Lower Editorial Focal Anchor */}
                  <div className="mt-auto lg:pb-4">
                    <SakhiWordmarkReveal
                      instant={autostart}
                      replayKey={replayKey}
                      size="hero"
                    />
                  </div>

                  {/* Desktop Footer Metadata */}
                  <div className="hidden lg:flex items-center gap-3 pt-4 text-[12.5px] font-medium text-[#4a323e]">
                    <span>Private Space</span>
                    <span aria-hidden="true">·</span>
                    <span>Reflective Design</span>
                    <span aria-hidden="true">·</span>
                    <span>Crafted for Women</span>
                  </div>
                </div>
              </section>

              {/* Right Authentication Experience */}
              <section
                aria-label="Member Authentication"
                className="relative z-10 flex-1 lg:col-span-5 flex flex-col justify-center px-5 py-8 sm:px-10 sm:py-12 lg:px-12 bg-gradient-to-b from-[#fdf7f9] via-[#f9eff3] to-[#f5e1e9] lg:bg-none lg:bg-gradient-to-l lg:from-[#f9edf2]/88 lg:via-[#f9edf2]/62 lg:to-transparent overflow-y-auto max-h-screen"
              >
                <div className="w-full my-auto">
                  <AuthFlowWrapper onSuccess={handleAuthSuccess} />
                  <p className="mt-7 text-center text-[12px] font-medium text-[#523945]">
                    S.A.K.H.I Sanctuary · Encrypted local session
                  </p>
                </div>
              </section>
            </motion.main>
          </AnimatePresence>
        </div>
      )}
      
      {appState === 'main' && (
        <div className="relative">
          <SakhiDashboard 
            user={user}
            onSignOut={handleSignOut}
            onOpenAuth={() => navigateTo('platinum-auth')}
            onOpenChatbot={handleOpenChatbot}
          />
          
          {/* Floating Sia Chatbot Button */}
          <button
            onClick={handleOpenChatbot}
            className="fixed bottom-8 right-8 z-50 group flex items-center gap-3 px-6 py-4 bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 text-white rounded-full shadow-2xl hover:shadow-purple-500/50 hover:scale-110 transition-all duration-300 animate-bounce"
          >
            <MessageCircle className="w-6 h-6" />
            <div className="flex flex-col items-start">
              <span className="text-sm font-bold">Chat with Sia</span>
              <span className="text-xs opacity-90">Your AI Companion</span>
            </div>
          </button>
        </div>
      )}

      {appState === 'onboarding' && (
        <OnboardingFlip
          onComplete={handleOnboardingComplete}
          onBackToLanding={handleGlobalBack}
        />
      )}
      
      {appState === 'sia-intro' && (
        <IntroAnimation onComplete={handleSiaIntroComplete} />
      )}
      
      {appState === 'chatbot' && (
        <div className="relative min-h-screen">
          <ChatbotInterface />
        </div>
      )}

      {/* Permanent Back Button visible across all pages (including onboarding flip page) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleGlobalBack();
        }}
        aria-label="Go back"
        className={`fixed z-[100] inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900/80 text-white text-sm font-semibold backdrop-blur-xl border border-white/25 shadow-xl hover:bg-slate-900 hover:scale-105 active:scale-95 transition-all cursor-pointer ${
          appState === 'chatbot'
            ? 'top-[68px] left-4 sm:top-auto sm:bottom-6 sm:left-6'
            : 'bottom-6 left-6'
        }`}
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{appState === 'chatbot' ? 'Back to Dashboard' : 'Back'}</span>
      </button>
      
      <style>{`
        .app-container {
          width: 100%;
          height: 100vh;
          overflow-y: auto;
          overflow-x: hidden;
          transition: opacity 0.8s ease-out;
        }
        
        .fade-out {
          opacity: 0;
        }

        @keyframes bounce {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-10px);
          }
        }

        .animate-bounce {
          animation: bounce 2s infinite;
        }

        /* Ensure scrolling on all major elements */
        body, html, #root {
          overflow-y: auto !important;
          height: 100%;
        }
      `}</style>
    </div>
  );
}
