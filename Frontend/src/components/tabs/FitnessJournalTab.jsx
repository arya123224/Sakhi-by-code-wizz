import React, { useEffect, useState } from 'react';
import {
  Activity, TrendingUp, Flame, Target, Award, Plus, Check,
  Watch, KeyRound, Copy, Eye, EyeOff, RefreshCw, Footprints, Heart, ExternalLink
} from 'lucide-react';
import { getActiveSession } from '../../utils/authLogic';
import {
  buildWristbandEndpoints,
  loadSavedWristbandSlot,
  loadWristbandHistory,
  provisionWristbandSlot,
  pushWristbandTelemetry,
} from '../../utils/wristbandAdapter';

export const FitnessJournalTab = ({ onOpenWristband }) => {
  const [bandSlot, setBandSlot] = useState(() => loadSavedWristbandSlot());
  const [bandLatest, setBandLatest] = useState(() => loadWristbandHistory()[0] || null);
  const [showBandKey, setShowBandKey] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const [provisioningBand, setProvisioningBand] = useState(false);
  const [syncingBand, setSyncingBand] = useState(false);
  const [bandToast, setBandToast] = useState('');

  useEffect(() => {
    const sync = () => {
      setBandSlot(loadSavedWristbandSlot());
      setBandLatest(loadWristbandHistory()[0] || null);
    };
    window.addEventListener('sakhi-wristband-update', sync);
    return () => window.removeEventListener('sakhi-wristband-update', sync);
  }, []);

  const bandEndpoints = buildWristbandEndpoints(bandSlot?.apiBaseUrl);

  const handleCopyBand = async (field, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {}
  };

  const handleProvisionBandKey = async () => {
    setProvisioningBand(true);
    try {
      const user = getActiveSession();
      const created = await provisionWristbandSlot({
        ownerKey: user?.id || user?.email || 'sakhi-member',
        deviceName: bandSlot?.deviceName || 'Sakhi Fitness Wristband',
      });
      setBandSlot(created);
      setShowBandKey(true);
      setBandToast('Wristband API key generated and ready to use!');
      setTimeout(() => setBandToast(''), 3500);
    } finally {
      setProvisioningBand(false);
    }
  };

  const handleSyncBandSteps = async () => {
    if (!bandSlot) return;
    setSyncingBand(true);
    try {
      const res = await pushWristbandTelemetry(bandSlot, {
        heartRate: bandLatest?.heartRate || 82,
        spo2: bandLatest?.spo2 || 98,
        skinTemp: bandLatest?.skinTemp || 36.7,
        steps: (bandLatest?.steps || 4200) + 650,
        battery: bandLatest?.battery || 88,
      });
      setBandLatest(res.reading);
      setBandToast(`Synced ${res.reading.steps?.toLocaleString() || '--'} steps & ${res.reading.heartRate || '--'} bpm from band!`);
      setTimeout(() => setBandToast(''), 3500);
    } finally {
      setSyncingBand(false);
    }
  };
  const [workouts, setWorkouts] = useState([
    { id: 1, type: 'Yoga', duration: 30, calories: 120, date: 'Today', completed: true },
    { id: 2, type: 'Cardio', duration: 45, calories: 350, date: 'Yesterday', completed: true },
    { id: 3, type: 'Strength', duration: 40, calories: 280, date: '2 days ago', completed: true },
  ]);

  const [showAddWorkout, setShowAddWorkout] = useState(false);
  const [newWorkout, setNewWorkout] = useState({ type: '', duration: '', calories: '' });

  const workoutTypes = [
    { name: 'Yoga', icon: '🧘‍♀️', color: 'from-purple-500 to-pink-500' },
    { name: 'Cardio', icon: '🏃‍♀️', color: 'from-red-500 to-orange-500' },
    { name: 'Strength', icon: '💪', color: 'from-blue-500 to-cyan-500' },
    { name: 'Pilates', icon: '🤸‍♀️', color: 'from-green-500 to-teal-500' },
    { name: 'Dance', icon: '💃', color: 'from-pink-500 to-rose-500' },
    { name: 'Walking', icon: '🚶‍♀️', color: 'from-orange-500 to-yellow-500' },
  ];

  const stats = {
    weeklyWorkouts: 5,
    totalMinutes: 165,
    caloriesBurned: 870,
    streak: 7,
  };

  const handleAddWorkout = () => {
    if (newWorkout.type && newWorkout.duration) {
      setWorkouts([
        {
          id: workouts.length + 1,
          type: newWorkout.type,
          duration: parseInt(newWorkout.duration),
          calories: parseInt(newWorkout.calories) || 0,
          date: 'Today',
          completed: false
        },
        ...workouts
      ]);
      setNewWorkout({ type: '', duration: '', calories: '' });
      setShowAddWorkout(false);
    }
  };

  const toggleComplete = (id) => {
    setWorkouts(workouts.map(w => 
      w.id === id ? { ...w, completed: !w.completed } : w
    ));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-green-600">
          <Activity className="w-6 h-6" />
          <h2 className="text-2xl font-bold">Fitness Journal</h2>
        </div>
        <p className="text-gray-600">Track your workouts and stay motivated</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-purple-500 to-pink-500 text-white rounded-2xl p-4 shadow-lg">
          <TrendingUp className="w-6 h-6 mb-2 opacity-80" />
          <div className="text-3xl font-bold mb-1">{stats.weeklyWorkouts}</div>
          <div className="text-sm opacity-90">Workouts This Week</div>
        </div>
        
        <div className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white rounded-2xl p-4 shadow-lg">
          <Target className="w-6 h-6 mb-2 opacity-80" />
          <div className="text-3xl font-bold mb-1">{stats.totalMinutes}</div>
          <div className="text-sm opacity-90">Minutes Exercised</div>
        </div>
        
        <div className="bg-gradient-to-br from-orange-500 to-red-500 text-white rounded-2xl p-4 shadow-lg">
          <Flame className="w-6 h-6 mb-2 opacity-80" />
          <div className="text-3xl font-bold mb-1">{stats.caloriesBurned}</div>
          <div className="text-sm opacity-90">Calories Burned</div>
        </div>
        
        <div className="bg-gradient-to-br from-green-500 to-teal-500 text-white rounded-2xl p-4 shadow-lg">
          <Award className="w-6 h-6 mb-2 opacity-80" />
          <div className="text-3xl font-bold mb-1">{stats.streak}</div>
          <div className="text-sm opacity-90">Day Streak 🔥</div>
        </div>
      </div>

      {/* Dedicated Wristband API Key Block on Fitness */}
      <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-6 shadow-xl border border-purple-200/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 text-white flex items-center justify-center shadow-md">
              <Watch className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-gray-900">Wristband Connection & API Key</h3>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${bandSlot ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                  {bandSlot ? 'Key Active' : 'Not Connected'}
                </span>
              </div>
              <p className="text-xs text-gray-600">
                Use this API key inside your fitness wristband firmware to stream steps, heart rate & workouts directly here.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {bandLatest && (
              <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-xs font-bold text-purple-900">
                <span className="inline-flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-rose-500" /> {bandLatest.heartRate ?? '--'} bpm</span>
                <span className="inline-flex items-center gap-1"><Footprints className="w-3.5 h-3.5 text-emerald-600" /> {bandLatest.steps?.toLocaleString() ?? '--'} steps</span>
              </div>
            )}
            {onOpenWristband && (
              <button
                type="button"
                onClick={onOpenWristband}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Full Band Setup</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {bandToast && (
          <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            ✅ {bandToast}
          </div>
        )}

        {bandSlot ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-pink-300 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  Wristband API Key (Header: X-Sakhi-Band-Key)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowBandKey((prev) => !prev)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                    title={showBandKey ? 'Hide key' : 'Show key'}
                  >
                    {showBandKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyBand('key', bandSlot.apiKey)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-500 text-xs font-bold cursor-pointer"
                  >
                    {copiedField === 'key' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === 'key' ? 'Copied' : 'Copy Key'}</span>
                  </button>
                </div>
              </div>
              <div className="font-mono text-xs text-emerald-300 break-all bg-black/30 rounded-xl px-3 py-2 border border-white/10">
                {showBandKey
                  ? bandSlot.apiKey
                  : `${bandSlot.apiKey.slice(0, 14)}••••••••••••••••••••${bandSlot.apiKey.slice(-6)}`}
              </div>
            </div>

            <div className="rounded-2xl bg-purple-50/70 border border-purple-200 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purple-800">
                    POST Telemetry Endpoint
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyBand('url', bandEndpoints.telemetry)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 hover:text-purple-900 cursor-pointer"
                  >
                    {copiedField === 'url' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === 'url' ? 'Copied URL' : 'Copy URL'}</span>
                  </button>
                </div>
                <p className="mt-1 font-mono text-xs text-slate-700 break-all bg-white/80 rounded-lg px-2.5 py-1.5 border border-purple-200/70">
                  {bandEndpoints.telemetry}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSyncBandSteps}
                  disabled={syncingBand}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingBand ? 'animate-spin' : ''}`} />
                  <span>Test Band Sync</span>
                </button>
                <button
                  type="button"
                  onClick={handleProvisionBandKey}
                  disabled={provisioningBand}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${provisioningBand ? 'animate-spin' : ''}`} />
                  <span>Rotate Key</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 p-4">
            <div className="text-sm text-gray-800">
              Generate your dedicated <strong>Wristband API Key</strong> to sync live heart rate, steps, sleep, and SOS alerts with Sakhi Fitness.
            </div>
            <button
              type="button"
              onClick={handleProvisionBandKey}
              disabled={provisioningBand}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-95 text-white text-sm font-bold shadow-md shrink-0 cursor-pointer disabled:opacity-60"
            >
              <KeyRound className="w-4 h-4" />
              <span>{provisioningBand ? 'Generating...' : 'Generate Wristband API Key'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Quick Add Workout Types */}
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl p-6 border border-purple-200">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Start Workout</h3>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {workoutTypes.map((type, index) => (
            <button
              key={index}
              onClick={() => setNewWorkout({ ...newWorkout, type: type.name })}
              className={`bg-white hover:scale-105 transition-all rounded-xl p-3 text-center shadow-sm border-2 ${
                newWorkout.type === type.name ? 'border-purple-500 shadow-lg' : 'border-transparent'
              }`}
            >
              <div className="text-3xl mb-1">{type.icon}</div>
              <div className="text-xs font-medium text-gray-700">{type.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Add Workout Button */}
      {!showAddWorkout ? (
        <button
          onClick={() => setShowAddWorkout(true)}
          className="w-full bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-2xl py-4 font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Log New Workout
        </button>
      ) : (
        <div className="bg-white rounded-2xl p-6 shadow-lg border-2 border-green-500">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Log Your Workout</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Workout Type</label>
              <input
                type="text"
                value={newWorkout.type}
                onChange={(e) => setNewWorkout({ ...newWorkout, type: e.target.value })}
                placeholder="e.g., Yoga, Running, Swimming"
                className="w-full px-4 py-2 rounded-lg border-2 border-gray-300 focus:border-green-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Duration (min)</label>
                <input
                  type="number"
                  value={newWorkout.duration}
                  onChange={(e) => setNewWorkout({ ...newWorkout, duration: e.target.value })}
                  placeholder="30"
                  className="w-full px-4 py-2 rounded-lg border-2 border-gray-300 focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Calories</label>
                <input
                  type="number"
                  value={newWorkout.calories}
                  onChange={(e) => setNewWorkout({ ...newWorkout, calories: e.target.value })}
                  placeholder="150"
                  className="w-full px-4 py-2 rounded-lg border-2 border-gray-300 focus:border-green-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleAddWorkout}
                className="flex-1 bg-green-600 text-white rounded-lg py-2 font-bold hover:bg-green-700 transition-colors"
              >
                Save Workout
              </button>
              <button
                onClick={() => {
                  setShowAddWorkout(false);
                  setNewWorkout({ type: '', duration: '', calories: '' });
                }}
                className="flex-1 bg-gray-200 text-gray-700 rounded-lg py-2 font-bold hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workout History */}
      <div className="bg-white rounded-3xl shadow-lg p-6 border border-gray-200">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Workouts</h3>
        <div className="space-y-3">
          {workouts.map((workout) => (
            <div
              key={workout.id}
              className={`flex items-center justify-between p-4 rounded-xl border-2 ${
                workout.completed 
                  ? 'bg-green-50 border-green-200' 
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className="flex items-center gap-4">
                <button
                  onClick={() => toggleComplete(workout.id)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    workout.completed
                      ? 'bg-green-600 text-white'
                      : 'bg-white border-2 border-gray-300'
                  }`}
                >
                  {workout.completed && <Check className="w-5 h-5" />}
                </button>
                <div>
                  <h4 className="font-bold text-gray-900">{workout.type}</h4>
                  <p className="text-sm text-gray-600">{workout.date}</p>
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-gray-900">{workout.duration} min</div>
                <div className="text-sm text-orange-600">{workout.calories} cal</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Motivation Quote */}
      <div className="bg-gradient-to-r from-pink-500 to-purple-600 rounded-2xl p-6 text-center text-white shadow-xl">
        <p className="text-xl font-bold mb-2">"Strong women lift each other up!"</p>
        <p className="text-sm opacity-90">Keep going, you're doing amazing! 💪✨</p>
      </div>
    </div>
  );
};
