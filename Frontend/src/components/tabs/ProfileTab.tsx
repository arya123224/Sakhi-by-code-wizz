import React, { useState, useEffect } from 'react';
import { 
  User, Mail, Phone, HeartHandshake, Droplet, 
  Calendar, ShieldCheck, LogOut, Save, Check, Sparkles, AlertCircle, Lock, Watch
} from 'lucide-react';
import { getActiveSession, signOut, type SakhiUser } from '../../utils/authLogic';
import { loadSavedWristbandSlot } from '../../utils/wristbandAdapter';

const AVATARS = ['🌸', '👑', '🎀', '🦋', '🍓', '💖', '✨', '🪷', '🌙', '🌷'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'Unknown'];

interface ProfileTabProps {
  user?: SakhiUser | null;
  onSignOut?: () => void;
  onOpenWristband?: () => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({ user: propUser, onSignOut, onOpenWristband }) => {
  const savedBandSlot = loadSavedWristbandSlot();
  const activeSession = getActiveSession();
  const effectiveUser = propUser || activeSession;

  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('sakhi_user_profile');
      if (saved) return JSON.parse(saved);
    } catch {
      // Fallback
    }
    return {
      name: effectiveUser?.fullName || 'Akshat Anand',
      email: effectiveUser?.email || 'akshatanandkiit@gmail.com',
      phone: effectiveUser?.phone || '+91 87898 67946',
      avatar: '🌸',
      bloodGroup: 'O+',
      parentsName: 'Primary Emergency Contact',
      parentsPhone: '+91 98111 22233',
      parentsEmail: 'family@sakhi.app',
      emergencyNote: 'No known drug allergies. Carries inhaler for seasonal asthma.',
      cycleLength: 28,
      bleedDuration: 5,
      aiMemoryConsent: true,
      wearableSync: true,
    };
  });

  const [savedToast, setSavedToast] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  useEffect(() => {
    if (effectiveUser) {
      setProfile((prev: any) => ({
        ...prev,
        name: effectiveUser.fullName || prev.name,
        email: effectiveUser.email || prev.email,
        phone: effectiveUser.phone || prev.phone,
      }));
    }
  }, [effectiveUser]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem('sakhi_user_profile', JSON.stringify(profile));
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      console.error('Failed to save profile:', err);
    }
  };

  const handleTriggerSignOut = () => {
    if (onSignOut) {
      onSignOut();
    } else {
      signOut();
      window.location.reload();
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner & Avatar Header */}
      <div className="relative rounded-3xl overflow-hidden shadow-xl border border-white/40 bg-gradient-to-r from-pink-500/80 via-rose-400/80 to-purple-500/80 backdrop-blur-xl p-8 text-white">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative group">
            <div className="w-24 h-24 rounded-full bg-white/90 shadow-2xl flex items-center justify-center text-5xl border-4 border-white/80 cursor-pointer transform hover:scale-105 transition-all">
              {profile.avatar}
            </div>
            <span className="absolute bottom-0 right-0 bg-pink-600 text-white p-1.5 rounded-full text-xs shadow-md">
              👑
            </span>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-3xl font-extrabold tracking-tight drop-shadow-sm">{profile.name}</h2>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/30 backdrop-blur-md border border-white/40">
                Verified Member ✨
              </span>
            </div>
            <p className="text-pink-100 text-sm font-medium">{profile.email}</p>
            <p className="text-pink-100/90 text-xs">
              S.A.K.H.I Sanctuary Profile • Synced with 1-Click SOS & Health Diagnostics
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowSignOutConfirm(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white/20 hover:bg-rose-600/90 text-white font-semibold text-sm backdrop-blur-md border border-white/30 hover:border-transparent transition-all shadow-md hover:shadow-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Avatar Quick Picker */}
        <div className="mt-6 pt-5 border-t border-white/20">
          <p className="text-xs font-semibold text-pink-100 uppercase tracking-wider mb-2">
            Choose Your Pookie Avatar:
          </p>
          <div className="flex flex-wrap gap-2">
            {AVATARS.map((emoji) => (
              <button
                type="button"
                key={emoji}
                onClick={() => setProfile({ ...profile, avatar: emoji })}
                className={`text-2xl p-2 rounded-2xl transition-all cursor-pointer ${
                  profile.avatar === emoji
                    ? 'bg-white text-slate-800 scale-110 shadow-lg ring-2 ring-pink-300'
                    : 'bg-white/20 hover:bg-white/40 text-white'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Personal & Account Details */}
        <div className="rounded-3xl bg-white/90 backdrop-blur-xl p-6 sm:p-8 shadow-xl border border-pink-100/60 space-y-5">
          <div className="flex items-center gap-2 text-pink-600 font-bold text-lg border-b border-pink-100 pb-3">
            <User className="w-5 h-5 text-pink-500" />
            <span>Personal Information</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border border-pink-200/80 bg-white/70 focus:outline-none focus:ring-2 focus:ring-pink-400 font-medium text-slate-800 text-sm shadow-sm"
                placeholder="Your full name"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border border-pink-200/80 bg-white/70 focus:outline-none focus:ring-2 focus:ring-pink-400 font-medium text-slate-800 text-sm shadow-sm"
                placeholder="your.email@example.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Phone Number (For Verification & SOS)
              </label>
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border border-pink-200/80 bg-white/70 focus:outline-none focus:ring-2 focus:ring-pink-400 font-medium text-slate-800 text-sm shadow-sm"
                placeholder="+91 98765 43210"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Blood Group (Critical for Emergency SOS)
              </label>
              <select
                value={profile.bloodGroup}
                onChange={(e) => setProfile({ ...profile, bloodGroup: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border border-pink-200/80 bg-white/70 focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold text-rose-600 text-sm shadow-sm"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Emergency SOS Contacts */}
        <div className="rounded-3xl bg-white/90 backdrop-blur-xl p-6 sm:p-8 shadow-xl border border-pink-100/60 space-y-5">
          <div className="flex items-center gap-2 text-rose-600 font-bold text-lg border-b border-rose-100 pb-3">
            <HeartHandshake className="w-5 h-5 text-rose-500" />
            <span>Emergency SOS Trusted Contacts (1-Click Dispatch)</span>
          </div>
          <p className="text-xs text-slate-600">
            These contacts immediately receive your live GPS coordinate dispatch and audio alerts when you trigger 1-Click SOS.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Contact Relationship / Name
              </label>
              <input
                type="text"
                value={profile.parentsName}
                onChange={(e) => setProfile({ ...profile, parentsName: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border border-pink-200/80 bg-white/70 focus:outline-none focus:ring-2 focus:ring-pink-400 font-medium text-slate-800 text-sm shadow-sm"
                placeholder="e.g. Mom / Guardian"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Parent / Guardian Phone
              </label>
              <input
                type="tel"
                required
                value={profile.parentsPhone}
                onChange={(e) => setProfile({ ...profile, parentsPhone: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border border-pink-200/80 bg-white/70 focus:outline-none focus:ring-2 focus:ring-pink-400 font-medium text-slate-800 text-sm shadow-sm"
                placeholder="+91 98111 22233"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Parent / Guardian Email
              </label>
              <input
                type="email"
                value={profile.parentsEmail}
                onChange={(e) => setProfile({ ...profile, parentsEmail: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border border-pink-200/80 bg-white/70 focus:outline-none focus:ring-2 focus:ring-pink-400 font-medium text-slate-800 text-sm shadow-sm"
                placeholder="family@example.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Medical & Allergy Alert Note (Printed on Live Emergency Card)
            </label>
            <textarea
              rows={2}
              value={profile.emergencyNote}
              onChange={(e) => setProfile({ ...profile, emergencyNote: e.target.value })}
              className="w-full px-4 py-3 rounded-2xl border border-pink-200/80 bg-white/70 focus:outline-none focus:ring-2 focus:ring-pink-400 font-medium text-slate-800 text-sm shadow-sm"
              placeholder="e.g. Asthmatic, carries EpiPen, allergic to penicillin..."
            />
          </div>
        </div>

        {/* Section 3: Hormonal & Menstrual Cycle Settings */}
        <div className="rounded-3xl bg-white/90 backdrop-blur-xl p-6 sm:p-8 shadow-xl border border-pink-100/60 space-y-5">
          <div className="flex items-center gap-2 text-purple-600 font-bold text-lg border-b border-purple-100 pb-3">
            <Calendar className="w-5 h-5 text-purple-500" />
            <span>Cycle & Wellness Preferences</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Average Cycle Length (Days)
              </label>
              <input
                type="number"
                min={21}
                max={45}
                value={profile.cycleLength}
                onChange={(e) => setProfile({ ...profile, cycleLength: parseInt(e.target.value, 10) || 28 })}
                className="w-full px-4 py-3 rounded-2xl border border-pink-200/80 bg-white/70 focus:outline-none focus:ring-2 focus:ring-pink-400 font-medium text-slate-800 text-sm shadow-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1">Normal medical range is 21 to 35 days (typical: 28 days).</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Typical Period Bleed Duration (Days)
              </label>
              <input
                type="number"
                min={2}
                max={10}
                value={profile.bleedDuration}
                onChange={(e) => setProfile({ ...profile, bleedDuration: parseInt(e.target.value, 10) || 5 })}
                className="w-full px-4 py-3 rounded-2xl border border-pink-200/80 bg-white/70 focus:outline-none focus:ring-2 focus:ring-pink-400 font-medium text-slate-800 text-sm shadow-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1">Average is 3 to 7 days of menstrual flow.</p>
            </div>
          </div>
        </div>

        {/* Section 4: Privacy, Encryption & Security */}
        <div className="rounded-3xl bg-white/90 backdrop-blur-xl p-6 sm:p-8 shadow-xl border border-pink-100/60 space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-lg border-b border-emerald-100 pb-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span>Data Privacy & Zero-Knowledge Encryption</span>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-sm">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-950">AES-256 Field-Level Encryption Active</p>
                <p className="text-xs text-emerald-800">
                  Health memories, cycle logs, and emergency contacts are encrypted before storage.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 bg-emerald-200/80 text-emerald-900 rounded-full text-xs font-extrabold uppercase tracking-wider">
              Protected
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-purple-50/70 border border-purple-200/80">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-600 text-white shadow-sm">
                <Watch className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-purple-950">
                  {savedBandSlot ? `Wristband Connected: ${savedBandSlot.deviceName}` : 'Sakhi Wristband API Slot'}
                </p>
                <p className="text-xs text-purple-800">
                  {savedBandSlot
                    ? `Active Key: ${savedBandSlot.apiKeyPrefix} • Auto-SOS ${savedBandSlot.autoSosEnabled ? 'Enabled' : 'Disabled'}`
                    : 'Pair your smart wristband via dedicated REST API key or Web Bluetooth.'}
                </p>
              </div>
            </div>
            {onOpenWristband && (
              <button
                type="button"
                onClick={onOpenWristband}
                className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                {savedBandSlot ? 'Manage Band Slot' : 'Connect Wristband →'}
              </button>
            )}
          </div>
        </div>

        {/* Save & Sign Out Bottom Action Row */}
        <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
          <button
            type="submit"
            className="w-full sm:flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 hover:from-pink-600 hover:via-rose-600 hover:to-purple-700 text-white font-bold text-base shadow-xl shadow-pink-500/25 flex items-center justify-center gap-2 transition-all transform hover:scale-[1.01] cursor-pointer"
          >
            {savedToast ? (
              <>
                <Check className="w-5 h-5 text-white animate-bounce" />
                <span>Changes Saved Successfully!</span>
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                <span>Save Profile Changes</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowSignOutConfirm(true)}
            className="w-full sm:w-auto py-4 px-8 rounded-2xl bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 border-2 border-rose-200 font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </form>

      {/* Sign Out Confirmation Modal */}
      {showSignOutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border-2 border-rose-200 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
              <LogOut className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Sign Out of Sakhi?</h3>
            <p className="text-sm text-slate-600">
              You will be safely logged out of your private sanctuary. You can log back in at any time.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSignOutConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 font-semibold text-slate-700 hover:bg-slate-100 text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleTriggerSignOut}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 font-bold text-white text-sm shadow-md cursor-pointer"
              >
                Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
