import React, { useState } from 'react';
import { Heart, MessageCircle, Sparkles, Moon, Sun, Coffee, Smile, Send } from 'lucide-react';

export const TherapistTab = () => {
  const [messages, setMessages] = useState([
    {
      type: 'therapist',
      text: "Hello! I'm Dr. Maya, your AI wellness companion. I'm here to listen and support you. How are you feeling today?",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [mood, setMood] = useState(null);
  const [loading, setLoading] = useState(false);

  const moodOptions = [
    { emoji: '😊', label: 'Happy', color: 'bg-yellow-100 hover:bg-yellow-200 border-yellow-300' },
    { emoji: '😌', label: 'Calm', color: 'bg-blue-100 hover:bg-blue-200 border-blue-300' },
    { emoji: '😔', label: 'Sad', color: 'bg-gray-100 hover:bg-gray-200 border-gray-300' },
    { emoji: '😰', label: 'Anxious', color: 'bg-purple-100 hover:bg-purple-200 border-purple-300' },
    { emoji: '😤', label: 'Frustrated', color: 'bg-red-100 hover:bg-red-200 border-red-300' },
    { emoji: '🥱', label: 'Tired', color: 'bg-indigo-100 hover:bg-indigo-200 border-indigo-300' },
  ];

  const supportResources = [
    {
      title: 'Breathing Exercise',
      description: '5-minute guided breathing',
      icon: '🫁',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      title: 'Meditation',
      description: 'Calm your mind',
      icon: '🧘‍♀️',
      color: 'from-purple-500 to-pink-500'
    },
    {
      title: 'Journaling',
      description: 'Write your thoughts',
      icon: '📝',
      color: 'from-orange-500 to-red-500'
    },
    {
      title: 'Sleep Tips',
      description: 'Better rest tonight',
      icon: '💤',
      color: 'from-indigo-500 to-purple-500'
    },
  ];

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userText = input.trim();
    const userMessage = {
      type: 'user',
      text: userText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = newMessages.map(m => ({
        role: m.type === 'user' ? 'user' : 'assistant',
        content: m.text
      }));

      const response = await fetch('/api/chatbot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          personaPref: 'maya',
          history: historyPayload.slice(-8)
        })
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      const aiMessage = {
        type: 'therapist',
        text: data.reply || "I'm here with you. How can I support you right now?",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      console.warn('Backend call failed, using graceful clinical fallback:', err);
      const query = userText.toLowerCase();
      let reply = "I hear you, and your feelings are completely valid. It takes courage to open up. What would help you feel supported right now?";
      if (/\b(anxi|panic|stress|overwhelm|scared|nervous)\b/i.test(query)) {
        reply = "Anxiety can feel deeply overwhelming in your body. Let's do a quick somatic ground together: Take a slow breath in for 4 seconds, hold for 4, and sigh out for 6 seconds. You are safe here in our sanctuary. What is feeling heaviest on your mind right now?";
      } else if (/\b(period|cramp|bleed|flow|pms|pain)\b/i.test(query)) {
        reply = "Menstrual cramps and hormonal shifts can be physically and emotionally draining. Applying gentle heat to your lower abdomen, hydrating with warm water, and resting your pelvic muscles can offer genuine relief. How intense is the discomfort right now on a scale of 1 to 10?";
      } else if (/\b(sad|depress|crying|lonely|heartbreak)\b/i.test(query)) {
        reply = "I'm holding space for you. It is completely okay to feel sad, and you don't have to carry this burden alone. Please be gentle with yourself today. Would you like to talk more about what triggered these feelings?";
      } else if (/\b(sleep|tired|insomnia|exhausted)\b/i.test(query)) {
        reply = "Restorative sleep is vital for your emotional and hormonal balance. Try dimming screens 30 minutes before bed, practicing gentle progressive relaxation, and letting your mind release today's worries. What usually helps you unwind?";
      }
      const aiMessage = {
        type: 'therapist',
        text: reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, aiMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleMoodSelect = (selectedMood) => {
    setMood(selectedMood);
    const moodMessage = {
      type: 'user',
      text: `I'm feeling ${selectedMood.label.toLowerCase()} ${selectedMood.emoji}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages([...messages, moodMessage]);

    setTimeout(() => {
      const moodResponses = {
        'Happy': "That's wonderful! I'm so glad you're feeling happy. What's bringing you joy today?",
        'Calm': "It's beautiful that you're feeling calm. This is a great time to practice mindfulness.",
        'Sad': "I'm sorry you're feeling sad. It's okay to feel this way. Would you like to talk about what's troubling you?",
        'Anxious': "Anxiety can be overwhelming. Let's take a moment together. Try taking three deep breaths with me.",
        'Frustrated': "Frustration is a valid emotion. Let's work through this together. What's causing these feelings?",
        'Tired': "Rest is so important. Have you been taking care of yourself? Let's talk about your sleep and self-care."
      };

      const aiMessage = {
        type: 'therapist',
        text: moodResponses[selectedMood.label] || "Thank you for sharing how you're feeling.",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, aiMessage]);
    }, 1000);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-purple-600">
          <Heart className="w-6 h-6" />
          <h2 className="text-2xl font-bold">Dr. Maya AI - Your Wellness Companion</h2>
        </div>
        <p className="text-gray-600">A safe, confidential space for your mental wellbeing</p>
      </div>

      {/* Mood Check-in */}
      {!mood && (
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl p-6 border border-purple-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            How are you feeling right now?
          </h3>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {moodOptions.map((moodOpt, index) => (
              <button
                key={index}
                onClick={() => handleMoodSelect(moodOpt)}
                className={`${moodOpt.color} border-2 rounded-2xl p-4 text-center transition-all hover:scale-105`}
              >
                <div className="text-3xl mb-1">{moodOpt.emoji}</div>
                <div className="text-xs font-medium text-gray-700">{moodOpt.label}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Interface */}
      <div className="bg-white rounded-3xl shadow-lg border border-gray-200 overflow-hidden">
        {/* Chat Messages */}
        <div className="h-96 overflow-y-auto p-6 space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-md ${message.type === 'user' ? 'order-2' : 'order-1'}`}>
                <div
                  className={`rounded-2xl px-4 py-3 ${
                    message.type === 'user'
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{message.text}</p>
                </div>
                <p className="text-xs text-gray-500 mt-1 px-2">{message.time}</p>
              </div>
              {message.type === 'therapist' && (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold mr-2 order-0 flex-shrink-0">
                  M
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex justify-start items-center">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold mr-2 order-0 flex-shrink-0">
                M
              </div>
              <div className="bg-gray-100 rounded-2xl px-4 py-3 text-xs text-gray-500 italic">
                Dr. Maya is thinking...
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-200 p-4 bg-gray-50">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Share your thoughts..."
              disabled={loading}
              className="flex-1 px-4 py-3 rounded-full border-2 border-gray-300 focus:border-purple-500 focus:outline-none text-sm"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full p-3 hover:scale-105 transition-all disabled:opacity-50 disabled:scale-100"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Wellness Resources */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {supportResources.map((resource, index) => (
          <button
            key={index}
            className="bg-white rounded-2xl p-4 shadow-md hover:shadow-xl transition-all hover:scale-105 text-center group"
          >
            <div className="text-4xl mb-2">{resource.icon}</div>
            <h4 className="font-bold text-gray-900 text-sm mb-1">{resource.title}</h4>
            <p className="text-xs text-gray-600">{resource.description}</p>
          </button>
        ))}
      </div>

      {/* Disclaimer */}
      <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-4 text-center">
        <p className="text-xs text-blue-900">
          <strong>Note:</strong> Dr. Maya provides supportive guidance but is not a replacement for professional mental health care. 
          If you're experiencing a crisis, please contact emergency services or a mental health professional.
        </p>
      </div>
    </div>
  );
};
