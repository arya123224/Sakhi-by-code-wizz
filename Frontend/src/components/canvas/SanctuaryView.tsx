import { motion } from 'motion/react';
import { LogOut, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  loadReflections,
  saveReflection,
  type SakhiReflection,
  type SakhiUser,
} from '../../utils/authLogic';

interface SanctuaryViewProps {
  user: SakhiUser;
  onSignOut: () => void;
}

const PORTRAIT_IMAGE =
  '/src/assets/images/sakhi_sanctuary_portrait_1795790828488.jpg';
const PAVILION_IMAGE =
  '/assets/aistudio/8BMPZ5nVRWHw57y4LKgCYteUf68w35KhkP-2nrxoDwVlzWi8KaHdgOaTLahvxJ0QNA8ll2mZc2NUhPNuVzhjA7XnSwTiGhu2_L2VMhhk_L6SNpDLanTNjp0oYIdBI8mRUDuuc8kjnDhG3Nmh76WNHe8D_iF4bNH1sbeX5Jxtezc3RLwAdamAxzT0KT5zOS7K_437b91af.jpg';

const MOODS: SakhiReflection['mood'][] = ['Serene', 'Focused', 'Restorative', 'Radiant'];

export function SanctuaryView({ user, onSignOut }: SanctuaryViewProps) {
  const [activeTab, setActiveTab] = useState<'sanctuary' | 'reflections' | 'rhythm'>(
    'sanctuary'
  );
  const [reflections, setReflections] = useState<SakhiReflection[]>(() =>
    loadReflections()
  );
  const [entryText, setEntryText] = useState('');
  const [selectedMood, setSelectedMood] =
    useState<SakhiReflection['mood']>('Serene');
  const [entryError, setEntryError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const firstName = user.fullName.trim().split(/\s+/)[0] || user.fullName;

  const handleSaveReflection = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = entryText.trim();
    if (trimmed.length < 4) {
      setEntryError('Write a brief intention before saving.');
      return;
    }
    setEntryError(null);
    const updated = saveReflection({
      prompt: 'How will you make tomorrow meaningful?',
      entry: trimmed,
      mood: selectedMood,
    });
    setReflections(updated);
    setEntryText('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-screen bg-gradient-to-br from-[#fdf8fa] via-[#f8ecf1] to-[#f4dde6] text-[#261b21]"
      data-testid="sakhi-sanctuary-view"
    >
      {/* Top Bar Contract: Brand Wordmark — 3 Navigation Links — 1 Primary Action */}
      <header className="relative z-10 border-b border-[#e4cfd7]/80 bg-white/85">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#sanctuary"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('sanctuary');
            }}
            className="font-display text-[22px] font-semibold tracking-[0.18em] sakhi-platinum-text whitespace-nowrap shrink-0"
          >
            S.A.K.H.I
          </a>

          <nav
            aria-label="Sanctuary sections"
            className="hidden sm:flex items-center gap-7 text-[14px] font-medium"
          >
            {(
              [
                ['sanctuary', 'Sanctuary'],
                ['reflections', 'Reflections'],
                ['rhythm', 'Rhythm'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeTab === id
                    ? 'text-[#18151d] border-[#995368]'
                    : 'text-[#625b6d] border-transparent hover:text-[#18151d]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-[10px] border border-[#d0cad8] bg-white text-[13px] font-medium text-[#2b2633] hover:border-[#b66e83] hover:bg-[#faf6f8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut aria-hidden="true" className="w-3.5 h-3.5 text-[#8f4c60]" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Mobile Section Tabs */}
        <div className="sm:hidden flex items-center gap-2 px-6 pb-3">
          {(
            [
              ['sanctuary', 'Sanctuary'],
              ['reflections', 'Reflections'],
              ['rhythm', 'Rhythm'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-[8px] text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === id
                  ? 'bg-[#26222d] text-white'
                  : 'bg-[#ebe8ef] text-[#5c5567]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-6 py-8 sm:py-12">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#dcd7e3]">
          <div>
            <p className="text-[13px] text-[#6d6579]">
              Private Member Sanctuary · {user.email}
            </p>
            <h1 className="mt-2 font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold tracking-tight text-[#18151d] leading-tight">
              Good morning, {firstName}.
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-[#b8b0c2] via-[#ffffff] to-[#dfb5c3] shadow-sm shrink-0">
              <img
                src={PORTRAIT_IMAGE}
                alt={`${user.fullName} portrait`}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover bg-[#e7e4ec]"
              />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-[#18151d]">{user.fullName}</p>
              <p className="text-[12.5px] text-[#685f74]">Platinum Rose Membership</p>
            </div>
          </div>
        </div>

        {/* Spatial Grid Inspired by Reference 01 */}
        {activeTab === 'sanctuary' && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Column: Daily Intention Journal */}
            <section className="lg:col-span-5 rounded-[22px] border border-[#d8d3df] bg-white/85 p-6 sm:p-7 flex flex-col justify-between shadow-[0_18px_40px_-24px_rgba(32,24,42,0.14)]">
              <div>
                <p className="text-[12.5px] font-medium text-[#8f4c60]">Daily Intention</p>
                <h2 className="mt-2 font-display text-[26px] font-semibold text-[#18151d] leading-snug">
                  How will you make tomorrow meaningful?
                </h2>

                <form onSubmit={handleSaveReflection} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="daily-reflection" className="sr-only">
                      Write your reflection
                    </label>
                    <textarea
                      id="daily-reflection"
                      rows={3}
                      value={entryText}
                      onChange={(e) => {
                        setEntryText(e.target.value);
                        if (entryError) setEntryError(null);
                      }}
                      placeholder="Write a calm intention for your next day…"
                      className="w-full rounded-[14px] border border-[#d6d1dd] bg-[#faf9fb] p-3.5 text-[14px] text-[#18151d] placeholder:text-[#968fa1] focus:outline-none focus:border-[#b66e83] focus:ring-3 focus:ring-[#f2d5df]/50 resize-none"
                    />
                    {entryError && (
                      <p role="alert" className="mt-1.5 text-[12px] text-[#99455c]">
                        {entryError}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {MOODS.map((mood) => (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => setSelectedMood(mood)}
                        className={`min-h-[34px] px-3 rounded-[8px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                          selectedMood === mood
                            ? 'bg-[#26222d] text-white'
                            : 'bg-[#f1eef4] text-[#564f62] hover:bg-[#e6e1ec]'
                        }`}
                      >
                        {mood}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-[10px] bg-[#26222d] text-white text-[13px] font-medium hover:bg-[#383141] transition-colors cursor-pointer"
                    >
                      <Plus aria-hidden="true" className="w-4 h-4 text-[#e9c4cf]" />
                      <span>Save Entry</span>
                    </button>
                    {savedNotice && (
                      <span role="status" className="text-[12.5px] font-medium text-[#8f4c60]">
                        Saved to your journal
                      </span>
                    )}
                  </div>
                </form>
              </div>

              <div className="mt-6 pt-5 border-t border-[#e5e1eb]">
                <p className="text-[12px] text-[#6d6579]">Latest note</p>
                <p className="mt-1 text-[13.5px] text-[#2b2633] leading-relaxed">
                  “{reflections[0]?.entry}”
                </p>
              </div>
            </section>

            {/* Center Column: Sculptural Platinum Balance Ring (Reference 01 Echo) */}
            <section className="lg:col-span-4 rounded-[22px] border border-[#e3cdd6] bg-gradient-to-b from-white/92 to-[#f7e7ee]/90 p-6 sm:p-7 flex flex-col items-center justify-between text-center shadow-[0_18px_40px_-24px_rgba(140,68,94,0.16)]">
              <div className="w-full flex items-center justify-between text-[12.5px] text-[#6d515f]">
                <span>Balance Ring</span>
                <span className="font-mono tabular-nums text-[#9b4d67]">84%</span>
              </div>

              <div className="my-6 relative w-48 h-48 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full"
                  style={{
                    background:
                      'conic-gradient(from 210deg, #e5d2da 0deg, #ffffff 65deg, #e6a9be 155deg, #c6b6c2 245deg, #fbf4f7 320deg, #e5d2da 360deg)',
                    boxShadow:
                      '0 20px 38px -14px rgba(179, 92, 119, 0.28), inset 0 2px 6px rgba(255,255,255,0.92)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="relative w-32 h-32 rounded-full bg-gradient-to-b from-[#faf9fb] to-[#efeaee] border border-white shadow-[inset_0_4px_14px_rgba(32,24,42,0.08)] flex flex-col items-center justify-center"
                >
                  <span className="font-display text-[32px] font-semibold text-[#18151d] leading-none tabular-nums">
                    7.4
                  </span>
                  <span className="mt-1 text-[12px] text-[#6d6579]">hours rested</span>
                </div>
              </div>

              <div className="w-full grid grid-cols-3 gap-3 pt-4 border-t border-[#e5e1eb] text-left">
                <div>
                  <p className="text-[11.5px] text-[#6d6579]">Walk</p>
                  <p className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#18151d]">
                    4.2 km
                  </p>
                </div>
                <div>
                  <p className="text-[11.5px] text-[#6d6579]">Calm</p>
                  <p className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#18151d]">
                    18 min
                  </p>
                </div>
                <div>
                  <p className="text-[11.5px] text-[#6d6579]">Heart</p>
                  <p className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#18151d]">
                    68 bpm
                  </p>
                </div>
              </div>
            </section>

            {/* Right Column: Pavilion Atmosphere */}
            <section className="lg:col-span-3 rounded-[22px] border border-[#d8d3df] bg-white/85 overflow-hidden flex flex-col shadow-[0_18px_40px_-24px_rgba(32,24,42,0.14)]">
              <div className="relative h-56 lg:h-full min-h-[210px] bg-[#e9e5ed]">
                <img
                  src={PAVILION_IMAGE}
                  alt="Platinum and frosted glass architectural gallery bathed in soft rose morning light"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#18151d]/75 via-[#18151d]/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <p className="text-[12px] text-[#f2d5df]">Evening Atmosphere</p>
                  <p className="mt-1 font-display text-[22px] font-semibold leading-snug">
                    Quiet Platinum Pavilion
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'reflections' && (
          <section className="mt-8 space-y-4">
            <h2 className="font-display text-[26px] font-semibold text-[#18151d]">
              Saved Reflections ({reflections.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {reflections.map((item) => (
                <article
                  key={item.id}
                  className="rounded-[18px] border border-[#d8d3df] bg-white/88 p-6 shadow-[0_12px_30px_-22px_rgba(32,24,42,0.14)]"
                >
                  <div className="flex items-center justify-between text-[12px] text-[#6d6579]">
                    <span>{item.mood}</span>
                    <span className="tabular-nums">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-3 text-[15px] text-[#18151d] leading-relaxed">
                    {item.entry}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'rhythm' && (
          <section className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { title: 'Restorative Sleep', value: '7h 24m', detail: 'Consistent cadence across 5 mornings' },
              { title: 'Mindful Movement', value: '4.2 km', detail: 'Evening walk along soft-lit paths' },
              { title: 'Stillness Practice', value: '18 min', detail: 'Uninterrupted breath and journaling' },
            ].map((metric) => (
              <div
                key={metric.title}
                className="rounded-[18px] border border-[#d8d3df] bg-white/88 p-6"
              >
                <p className="text-[13px] text-[#6d6579]">{metric.title}</p>
                <p className="mt-2 font-display text-[36px] font-semibold text-[#18151d] tabular-nums">
                  {metric.value}
                </p>
                <p className="mt-2 text-[13px] text-[#5c5567]">{metric.detail}</p>
              </div>
            ))}
          </section>
        )}
      </main>
    </motion.div>
  );
}
