import React, { useState } from 'react';
import { ListTodo, Plus, Check, Trash2, Calendar } from 'lucide-react';

export const DayPlannerTab = () => {
  const [tasks, setTasks] = useState([
    { id: 1, text: 'Morning meditation', completed: true, priority: 'high' },
    { id: 2, text: 'Drink 8 glasses of water', completed: false, priority: 'medium' },
    { id: 3, text: 'Evening walk for 30 minutes', completed: false, priority: 'high' },
    { id: 4, text: 'Read for 20 minutes before bed', completed: false, priority: 'low' },
  ]);
  const [newTask, setNewTask] = useState('');

  const addTask = () => {
    if (newTask.trim()) {
      setTasks([...tasks, { id: Date.now(), text: newTask, completed: false, priority: 'medium' }]);
      setNewTask('');
    }
  };

  const toggleTask = (id) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const completedCount = tasks.filter(t => t.completed).length;
  const progress = tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-blue-600">
          <ListTodo className="w-6 h-6" />
          <h2 className="text-2xl font-bold">Day Planner</h2>
        </div>
        <p className="text-gray-600">Organize your day and achieve your goals</p>
      </div>

      {/* Progress Card */}
      <div className="bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-3xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold">Today's Progress</h3>
            <p className="text-sm opacity-90">{completedCount} of {tasks.length} tasks completed</p>
          </div>
          <div className="text-4xl font-bold">{Math.round(progress)}%</div>
        </div>
        <div className="w-full bg-white/20 rounded-full h-3">
          <div
            className="bg-white rounded-full h-3 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Add Task */}
      <div className="bg-white rounded-2xl p-4 shadow-lg border-2 border-blue-200">
        <div className="flex gap-2">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addTask()}
            placeholder="Add a new task..."
            className="flex-1 px-4 py-3 rounded-lg border-2 border-gray-300 focus:border-blue-500 focus:outline-none"
          />
          <button
            onClick={addTask}
            className="bg-blue-600 text-white rounded-lg px-6 py-3 font-bold hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add
          </button>
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {tasks.map((task) => (
          <div
            key={task.id}
            className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
              task.completed
                ? 'bg-green-50 border-green-200'
                : 'bg-white border-gray-200 shadow-sm hover:shadow-md'
            }`}
          >
            <div className="flex items-center gap-4 flex-1">
              <button
                onClick={() => toggleTask(task.id)}
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                  task.completed
                    ? 'bg-green-600 border-green-600'
                    : 'border-gray-300 hover:border-blue-500'
                }`}
              >
                {task.completed && <Check className="w-4 h-4 text-white" />}
              </button>
              <span className={`flex-1 ${task.completed ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                {task.text}
              </span>
            </div>
            <button
              onClick={() => deleteTask(task.id)}
              className="text-red-500 hover:text-red-700 transition-colors p-2"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>

      {tasks.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p>No tasks yet. Add your first task to get started!</p>
        </div>
      )}

      {completedCount === tasks.length && tasks.length > 0 && (
        <div className="bg-gradient-to-r from-green-500 to-teal-500 text-white rounded-2xl p-6 text-center shadow-xl">
          <p className="text-2xl font-bold mb-2">🎉 Great job!</p>
          <p>You've completed all your tasks for today!</p>
        </div>
      )}
    </div>
  );
};
