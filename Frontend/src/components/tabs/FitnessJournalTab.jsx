import React, { useState } from 'react';
import { Activity, TrendingUp, Flame, Target, Award, Plus, Check } from 'lucide-react';

export const FitnessJournalTab = () => {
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
