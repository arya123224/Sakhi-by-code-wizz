import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Check,
  Flame,
  Link2,
  Plus,
  RefreshCw,
  Target,
  TrendingUp,
  Wifi,
  X,
} from 'lucide-react';
import {
  fetchRestWearableFitness,
  loadRestWearableConfig,
  saveRestWearableConfig,
} from '../../utils/wristbandAdapter';

export const FitnessJournalTab = ({ onOpenWristband }) => {
  const [restConfig, setRestConfig] = useState(() => loadRestWearableConfig());
  const [urlInput, setUrlInput] = useState(() => loadRestWearableConfig().endpointUrl || '');
  const [apiKeyInput, setApiKeyInput] = useState(() => loadRestWearableConfig().apiKey || '');
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState('');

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

  const performSync = async (targetUrl, targetKey) => {
    const synced = await fetchRestWearableFitness(targetUrl, targetKey);
    const nextConfig = {
      endpointUrl: targetUrl.trim(),
      apiKey: targetKey.trim(),
      connected: true,
      lastSyncedAt: synced.syncedAt,
      spo2: synced.spo2,
      steps: synced.steps,
      calories: synced.calories,
      streak: synced.streak,
      heartRate: synced.heartRate,
    };
    saveRestWearableConfig(nextConfig);
    setRestConfig(nextConfig);
    setConnectError('');
    return nextConfig;
  };

  // Auto-poll live connected REST API every 10 seconds
  useEffect(() => {
    if (!restConfig.connected || !restConfig.endpointUrl) return;
    let active = true;

    const tick = async () => {
      try {
        const synced = await fetchRestWearableFitness(restConfig.endpointUrl, restConfig.apiKey);
        if (!active) return;
        const nextConfig = {
          ...restConfig,
          lastSyncedAt: synced.syncedAt,
          spo2: synced.spo2 ?? restConfig.spo2,
          steps: synced.steps ?? restConfig.steps,
          calories: synced.calories ?? restConfig.calories,
          streak: synced.streak ?? restConfig.streak,
          heartRate: synced.heartRate ?? restConfig.heartRate,
        };
        saveRestWearableConfig(nextConfig);
        setRestConfig(nextConfig);
      } catch {
        // Keep last synced numbers if a background poll drops
      }
    };

    const timer = window.setInterval(tick, 10000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [restConfig.connected, restConfig.endpointUrl, restConfig.apiKey]);

  const handleConnectRestApi = async (e) => {
    if (e) e.preventDefault();
    const targetUrl = urlInput.trim();
    if (!targetUrl) {
      setConnectError('Please paste your wearable REST API URL.');
      return;
    }

    setConnecting(true);
    setConnectError('');
    try {
      await performSync(targetUrl, apiKeyInput);
    } catch (err) {
      setConnectError(
        `${err?.message || 'Could not reach API'}. Check CORS or endpoint URL and try again.`
      );
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectReset = () => {
    const resetConfig = {
      endpointUrl: '',
      apiKey: '',
      connected: false,
      lastSyncedAt: null,
      spo2: null,
      steps: null,
      calories: null,
      streak: null,
      heartRate: null,
    };
    saveRestWearableConfig(resetConfig);
    setRestConfig(resetConfig);
    setUrlInput('');
    setApiKeyInput('');
    setConnectError('');
  };

  const handleAddWorkout = () => {
    if (newWorkout.type && newWorkout.duration) {
      setWorkouts([
        {
          id: workouts.length + 1,
          type: newWorkout.type,
          duration: parseInt(newWorkout.duration, 10),
          calories: parseInt(newWorkout.calories, 10) || 0,
          date: 'Today',
          completed: false,
        },
        ...workouts,
      ]);
      setNewWorkout({ type: '', duration: '', calories: '' });
      setShowAddWorkout(false);
    }
  };

  const toggleComplete = (id) => {
    setWorkouts(workouts.map((w) => (w.id === id ? { ...w, completed: !w.completed } : w)));
  };

  const displaySpo2 = restConfig.spo2 != null ? `${restConfig.spo2}%` : '--%';
  const displaySteps = restConfig.steps != null ? restConfig.steps.toLocaleString() : '2,329';
  const displayCalories = restConfig.calories != null ? restConfig.calories.toLocaleString() : '93';
  const displayStreak = restConfig.streak != null ? restConfig.streak : 1;

  const syncedTimeLabel = restConfig.lastSyncedAt
    ? new Date(restConfig.lastSyncedAt).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      })
    : '';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Connect SAKHI Wearable (REST API) Box — Exact Clean Layout */}
      <div className="bg-white rounded-3xl p-6 shadow-xl border border-pink-100/70 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link2 className="w-5 h-5 text-purple-600" />
            <h3 className="text-lg font-bold text-slate-900">
              Connect SAKHI Wearable (REST API)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {restConfig.connected ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <Wifi className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
                <span>
                  Live Connected{syncedTimeLabel ? ` • Last synced ${syncedTimeLabel}` : ''}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold">
                <span>Ready to Connect</span>
              </span>
            )}
            {onOpenWristband && (
              <button
                type="button"
                onClick={onOpenWristband}
                className="text-xs font-semibold text-purple-600 hover:text-purple-800 px-2.5 py-1 rounded-lg hover:bg-purple-50 cursor-pointer"
              >
                Band Hardware Slot →
              </button>
            )}
          </div>
        </div>

        {restConfig.connected ? (
          <>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3.5 space-y-1">
              <div className="text-xs font-medium text-slate-500">Connected to:</div>
              <div className="font-mono text-sm font-bold text-slate-900 break-all">
                {restConfig.endpointUrl}
              </div>
              {restConfig.apiKey && (
                <div className="text-xs font-mono text-slate-500 pt-1">
                  API Key: {restConfig.apiKey.slice(0, 10)}••••••
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleDisconnectReset}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Disconnect / Reset</span>
            </button>
          </>
        ) : (
          <form onSubmit={handleConnectRestApi} className="space-y-3">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Wearable / Fitness REST API URL:
                </label>
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://your-wearable-api.app/health/fitness"
                  className="w-full font-mono text-sm text-slate-900 bg-white rounded-xl px-3.5 py-2.5 border border-slate-300 focus:border-pink-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  API Key / Bearer Token (Optional):
                </label>
                <input
                  type="text"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste API key if required by your endpoint (e.g. sk_band_...)"
                  className="w-full font-mono text-xs text-slate-800 bg-white rounded-xl px-3.5 py-2 border border-slate-300 focus:border-pink-500 focus:outline-none"
                />
              </div>
            </div>

            {connectError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700">
                {connectError}
              </div>
            )}

            <button
              type="submit"
              disabled={connecting}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {connecting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4" />
                  <span>Connect Wearable API</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* 4 Vibrant Stats Cards Matching Screenshot */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-purple-500 to-pink-500 text-white rounded-2xl p-4 shadow-lg">
          <TrendingUp className="w-6 h-6 mb-2 opacity-80" />
          <div className="text-3xl font-bold mb-1">{displaySpo2}</div>
          <div className="text-sm opacity-90">SpO2 Level</div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white rounded-2xl p-4 shadow-lg">
          <Target className="w-6 h-6 mb-2 opacity-80" />
          <div className="text-3xl font-bold mb-1">{displaySteps}</div>
          <div className="text-sm opacity-90">Total Steps Count</div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-red-500 text-white rounded-2xl p-4 shadow-lg">
          <Flame className="w-6 h-6 mb-2 opacity-80" />
          <div className="text-3xl font-bold mb-1">{displayCalories}</div>
          <div className="text-sm opacity-90">Calories Burned</div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-teal-500 text-white rounded-2xl p-4 shadow-lg">
          <Award className="w-6 h-6 mb-2 opacity-80" />
          <div className="text-3xl font-bold mb-1">{displayStreak}</div>
          <div className="text-sm opacity-90">Day Streak 🔥</div>
        </div>
      </div>

      {/* Quick Start Workout */}
      <div className="bg-white rounded-3xl p-6 shadow-lg border border-purple-100">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Start Workout</h3>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {workoutTypes.map((type, index) => (
            <button
              key={index}
              onClick={() => setNewWorkout({ ...newWorkout, type: type.name })}
              className={`bg-gray-50 hover:bg-purple-50 hover:scale-105 transition-all rounded-xl p-3 text-center shadow-sm border-2 ${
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
          className="w-full bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-2xl py-4 font-bold shadow-lg hover:shadow-xl hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer"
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
                className="flex-1 bg-green-600 text-white rounded-lg py-2 font-bold hover:bg-green-700 transition-colors cursor-pointer"
              >
                Save Workout
              </button>
              <button
                onClick={() => {
                  setShowAddWorkout(false);
                  setNewWorkout({ type: '', duration: '', calories: '' });
                }}
                className="flex-1 bg-gray-200 text-gray-700 rounded-lg py-2 font-bold hover:bg-gray-300 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workout History */}
      <div className="bg-white rounded-3xl shadow-lg p-6 border border-gray-200">
        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-green-600" />
          <span>Recent Workouts</span>
        </h3>
        <div className="space-y-3">
          {workouts.map((workout) => (
            <div
              key={workout.id}
              className={`flex items-center justify-between p-4 rounded-xl border-2 ${
                workout.completed ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className="flex items-center gap-4">
                <button
                  onClick={() => toggleComplete(workout.id)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    workout.completed ? 'bg-green-600 text-white' : 'bg-white border-2 border-gray-300'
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
