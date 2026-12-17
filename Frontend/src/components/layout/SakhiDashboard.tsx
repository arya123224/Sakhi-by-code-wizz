import React, { useEffect, useState } from 'react';
import { 
  Calendar, AlertTriangle, BookOpen, Scale, 
  Heart, Activity, CalendarDays, Palette, User, MessageCircle
} from 'lucide-react';
import { PeriodTrackerTab } from '../tabs/PeriodTrackerTab';
import { EmergencySosTab } from '../tabs/EmergencySosTab';
import { TherapistTab } from '../tabs/TherapistTab';
import { FitnessJournalTab } from '../tabs/FitnessJournalTab';
import { DayPlannerTab } from '../tabs/DayPlannerTab';
import { WelfareSchemesTab } from '../tabs/WelfareSchemesTab';
import { LawBookTab } from '../tabs/LawBookTab';
import { ResourceHubTab } from '../tabs/ResourceHubTab';
import { ProfileTab } from '../tabs/ProfileTab';
import { WristbandTab } from '../tabs/WristbandTab';
import { useTheme } from '../../context/ThemeContext';
import { ThemeSelector } from './ThemeSelector';
import type { SakhiUser } from '../../utils/authLogic';

type TabId = 'period' | 'sos' | 'wristband' | 'resources' | 'law' | 'welfare' | 'therapist' | 'fitness' | 'planner' | 'profile';

const SAKHI_ACTIVE_TAB_KEY = 'sakhi_active_dashboard_tab';
const VALID_TABS: TabId[] = ['period', 'sos', 'wristband', 'resources', 'law', 'welfare', 'therapist', 'fitness', 'planner', 'profile'];

function resolveInitialTab(): TabId {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(SAKHI_ACTIVE_TAB_KEY) as TabId | null;
      if (saved && VALID_TABS.includes(saved)) return saved;
    }
  } catch {}
  return 'period';
}

interface SakhiDashboardProps {
  user?: SakhiUser | null;
  onSignOut?: () => void;
  onOpenAuth?: () => void;
  onOpenChatbot?: () => void;
}

export function SakhiDashboard({ user, onSignOut, onOpenAuth, onOpenChatbot }: SakhiDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabId>(() => resolveInitialTab());
  const { theme } = useTheme();

  useEffect(() => {
    try {
      window.localStorage.setItem(SAKHI_ACTIVE_TAB_KEY, activeTab);
    } catch {}
  }, [activeTab]);

  console.log('🌸 SAKHI DASHBOARD - PURE GLASS TASKBAR! 🌸');

  const tabs = [
    { id: 'period' as TabId, text: 'Period' },
    { id: 'sos' as TabId, text: 'SOS' },
    { id: 'wristband' as TabId, text: 'Wristband' },
    { id: 'resources' as TabId, text: 'Resources' },
    { id: 'law' as TabId, text: 'Law Book' },
    { id: 'welfare' as TabId, text: 'Welfare' },
    { id: 'therapist' as TabId, text: 'Dr. Maya' },
    { id: 'fitness' as TabId, text: 'Fitness' },
    { id: 'planner' as TabId, text: 'Planner' },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'period':
        return <PeriodTrackerTab />;
      case 'sos':
        return <EmergencySosTab />;
      case 'wristband':
        return <WristbandTab user={user} onNavigateTab={(tab) => setActiveTab(tab)} />;
      case 'resources':
        return <ResourceHubTab />;
      case 'law':
        return <LawBookTab />;
      case 'welfare':
        return <WelfareSchemesTab />;
      case 'therapist':
        return <TherapistTab />;
      case 'fitness':
        return <FitnessJournalTab onOpenWristband={() => setActiveTab('wristband')} />;
      case 'planner':
        return <DayPlannerTab />;
      case 'profile':
        return <ProfileTab user={user} onSignOut={onSignOut} onOpenWristband={() => setActiveTab('wristband')} />;
      default:
        return <PeriodTrackerTab />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      {/* Fixed 4K Sanctuary Photographic Backdrop with Dynamic Theme Backdrops & Mood Filter */}
      <div 
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          backgroundImage: `url(${theme?.backdropImage || '/assets/sanctuary-soft-sophisticated.jpg'})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          transform: 'scale(1.04)',
          filter: theme?.mood?.backdropFilter || 'saturate(1.25) contrast(1.08) brightness(0.96)',
          transition: 'all 0.7s ease',
          pointerEvents: 'none',
        }}
      />

      {/* Dynamic Theme Atmospheric Mood Gradient Collaboration */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1,
          background: theme?.mood?.ambientGradient || 'radial-gradient(ellipse at 75% 25%, rgba(217, 166, 177, 0.45) 0%, rgba(183, 110, 121, 0.3) 45%, rgba(42, 25, 45, 0.7) 100%)',
          mixBlendMode: 'multiply',
          opacity: 0.75,
          transition: 'all 0.7s ease',
          pointerEvents: 'none',
        }}
      />

      {/* Dynamic Theme Atmospheric Tint Overlay */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 2,
          backgroundColor: theme?.mood?.overlayTint || 'rgba(247, 243, 239, 0.22)',
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)',
          transition: 'all 0.7s ease',
          pointerEvents: 'none',
        }}
      />

      {/* Main Content */}
      <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        {/* GLASS TASKBAR */}
        <header style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(255, 255, 255, 0.25)',
          backdropFilter: 'blur(25px)',
          WebkitBackdropFilter: 'blur(25px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.35)',
          boxShadow: '0 4px 20px rgba(255, 255, 255, 0.1)',
          padding: '1rem 2rem'
        }}>
          <div style={{
            maxWidth: '100%',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '2rem'
          }}>
            {/* Logo Section */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              minWidth: 'fit-content'
            }}>
              <img 
                src="/assets/sakhi_logo_official.png" 
                alt="Sakhi"
                style={{
                  height: '2rem',
                  width: '2rem',
                  objectFit: 'contain'
                }}
              />
              <h1 style={{
                fontSize: '1rem',
                fontWeight: '700',
                color: '#2a2a2a',
                margin: 0,
                whiteSpace: 'nowrap'
              }}>
                Sakhi
              </h1>
            </div>

            {/* Tab Navigation - Center */}
            <nav
              className="sakhi-dashboard-nav"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                flex: 1,
                justifyContent: 'center',
                flexWrap: 'wrap',
                overflow: 'visible',
                background: 'transparent',
                border: 'none',
                boxShadow: 'none',
              }}
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      padding: '0.42rem 0.82rem',
                      borderRadius: '0.55rem',
                      border: isActive 
                        ? `1.5px solid ${theme?.mid || 'rgba(255, 255, 255, 0.65)'}` 
                        : '1px solid rgba(255, 255, 255, 0.28)',
                      background: isActive 
                        ? 'rgba(255, 255, 255, 0.34)' 
                        : 'rgba(255, 255, 255, 0.14)',
                      backdropFilter: 'blur(14px)',
                      WebkitBackdropFilter: 'blur(14px)',
                      color: '#ffffff',
                      fontSize: '0.84rem',
                      fontWeight: '500',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      whiteSpace: 'nowrap',
                      boxShadow: isActive
                        ? `0 4px 14px rgba(${theme?.vars?.['--sakhi-shadow'] || '183, 110, 121'}, 0.35)`
                        : 'none',
                      outline: 'none',
                      textShadow: 'none'
                    }}
                  >
                    {tab.text}
                  </button>
                );
              })}
            </nav>

            {/* Right Section */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              minWidth: 'fit-content'
            }}>
              {/* Theme Selector */}
              <ThemeSelector />

              {/* Profile & Member Button */}
              <button 
                type="button"
                onClick={() => setActiveTab('profile')}
                title="Open Profile & Settings"
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '0.5rem',
                  border: activeTab === 'profile' ? '1px solid rgba(255, 255, 255, 0.8)' : '1px solid rgba(255, 255, 255, 0.4)',
                  background: activeTab === 'profile' ? 'rgba(255, 255, 255, 0.35)' : 'rgba(255, 255, 255, 0.2)',
                  backdropFilter: 'blur(15px)',
                  WebkitBackdropFilter: 'blur(15px)',
                  color: '#ffffff',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  whiteSpace: 'nowrap',
                  boxShadow: 'none',
                  outline: 'none',
                  textShadow: 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                <span>🌸</span>
                <span>Profile</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main style={{ flex: 1, overflowY: 'auto', paddingBottom: '2rem' }}>
          <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '1.5rem 1.5rem' }}>
            {renderTabContent()}
          </div>
        </main>
      </div>
    </div>
  );
}

export default SakhiDashboard;
