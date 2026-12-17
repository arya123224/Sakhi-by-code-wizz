import React, { useState, useEffect, useRef } from 'react';
import { Heart, MessageCircle, Sparkles, Moon, Sun, Coffee, Smile, Send, RotateCcw, Watch } from 'lucide-react';
import { formatWristbandContextForMaya, loadSavedWristbandSlot, loadWristbandHistory } from '../../utils/wristbandAdapter';
import { getActiveSession } from '../../utils/authLogic';

const SAKHI_MAYA_CHAT_KEY = 'sakhi_dr_maya_chat_history';

const DEFAULT_MAYA_WELCOME = {
  type: 'therapist',
  text: "Hello! I'm Dr. Maya, your clinical AI wellness companion. I'm here to listen, diagnose symptoms, and support your physical and emotional wellbeing. How are you feeling today?",
  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
};

export const TherapistTab = () => {
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(SAKHI_MAYA_CHAT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load Maya chat history:', e);
    }
    return [DEFAULT_MAYA_WELCOME];
  });
  const [input, setInput] = useState('');
  const [mood, setMood] = useState(null);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);

  const scrollToBottom = (behavior = 'smooth') => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior,
      });
    }
    messagesEndRef.current?.scrollIntoView({ behavior, block: 'nearest' });
  };

  useEffect(() => {
    scrollToBottom('smooth');
    const timer = setTimeout(() => scrollToBottom('smooth'), 120);
    return () => clearTimeout(timer);
  }, [messages, loading]);

  useEffect(() => {
    try {
      localStorage.setItem(SAKHI_MAYA_CHAT_KEY, JSON.stringify(messages));
    } catch (e) {
      console.warn('Failed to save Maya chat history:', e);
    }
  }, [messages]);

  const handleClearChat = () => {
    try {
      localStorage.removeItem(SAKHI_MAYA_CHAT_KEY);
    } catch (e) {}
    setMessages([DEFAULT_MAYA_WELCOME]);
  };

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
      const bandContext = formatWristbandContextForMaya();
      const activeUser = getActiveSession();

      const response = await fetch('/api/chatbot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: bandContext ? `${userText}\n\n${bandContext}` : userText,
          personaPref: 'maya',
          userId: activeUser?.id || activeUser?.email || undefined,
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
      console.warn('Backend call failed, checking direct Groq/LLM connection:', err);
      
      const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
      const groqKey = (env.VITE_GROQ_API_KEY || env.GROQ_API_KEY || '').trim();
      const openRouterKey = (env.VITE_OPENROUTER_API_KEY || env.OPENROUTER_API_KEY || '').trim();
      
      let directReply = null;

      // Try direct Groq Cloud API if key is available in environment
      if (groqKey && !groqKey.includes('your_groq')) {
        try {
          const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${groqKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: 'llama-3.3-70b-versatile',
              messages: [
                {
                  role: 'system',
                  content: "You are Dr. Maya, strictly a calm, board-certified style female clinical doctor and medical advisor for women. Never flirt or use friend chit-chat. Give structured, medically accurate differential insights, concrete home care protocols, red flags, and 1–2 diagnostic follow-up questions." + (formatWristbandContextForMaya() ? `\n\n${formatWristbandContextForMaya()}` : '')
                },
                ...historyPayload.slice(-6),
                { role: 'user', content: userText }
              ],
              temperature: 0.6,
              max_tokens: 1024
            })
          });

          if (groqRes.ok) {
            const groqData = await groqRes.json();
            directReply = groqData.choices?.[0]?.message?.content?.trim();
          }
        } catch (groqErr) {
          console.warn('Direct Groq inference call failed:', groqErr);
        }
      }

      // Try direct OpenRouter if available
      if (!directReply && openRouterKey && !openRouterKey.includes('your_openrouter')) {
        try {
          const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${openRouterKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: 'google/gemini-2.0-flash-exp:free',
              messages: [
                {
                  role: 'system',
                  content: "You are Dr. Maya, strictly a calm female clinical medical doctor and advisor. Give structured symptom evaluation, practical home protocols, red flags, and targeted medical questions."
                },
                ...historyPayload.slice(-6),
                { role: 'user', content: userText }
              ],
              max_tokens: 1024
            })
          });

          if (orRes.ok) {
            const orData = await orRes.json();
            directReply = orData.choices?.[0]?.message?.content?.trim();
          }
        } catch (orErr) {
          console.warn('Direct OpenRouter call failed:', orErr);
        }
      }

      const reply = directReply || getDrMayaDoctorResponse(userText);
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
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white/70 backdrop-blur-md p-5 rounded-3xl border border-purple-100 shadow-sm">
        <div className="space-y-1 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2 text-purple-600 flex-wrap">
            <Heart className="w-6 h-6 text-pink-500" />
            <h2 className="text-2xl font-bold">Dr. Maya AI - Clinical Wellness Doctor</h2>
            {loadSavedWristbandSlot() && loadWristbandHistory()[0] && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200">
                <Watch className="w-3.5 h-3.5" />
                <span>Band HR {loadWristbandHistory()[0].heartRate ?? '--'} bpm</span>
              </span>
            )}
          </div>
          <p className="text-gray-600 text-sm">Evidence-based clinical triage, symptom diagnostics & hormonal support</p>
        </div>
        <button
          type="button"
          onClick={handleClearChat}
          className="text-xs px-4 py-2.5 rounded-2xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold flex items-center gap-2 transition-all shadow-sm hover:shadow cursor-pointer"
          title="Start fresh consultation"
        >
          <RotateCcw className="w-3.5 h-3.5 text-purple-600" />
          <span>New Consultation</span>
        </button>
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
        <div ref={chatContainerRef} className="h-96 overflow-y-auto p-6 space-y-4 scroll-smooth">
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
          <div ref={messagesEndRef} />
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

export function getDrMayaDoctorResponse(userText) {
  const query = (userText || '').toLowerCase().trim();

  // Emergency / Urgent red flags
  if (/\b(chest pain|heart attack|stroke|can't breathe|cannot breathe|severe bleeding|suicid|kill myself)\b/i.test(query)) {
    return "🚨 **URGENT CLINICAL ALERT**\n\nBased on the severe symptoms you described, immediate emergency medical attention is strongly advised:\n\n1. **Call Emergency Services immediately (112 / 108 in India, or 911)**.\n2. **Do NOT drive yourself** — alert a family member or neighbor right now.\n3. **Activate SAKHI 1-Click SOS** from the SOS tab to broadcast your live location to your trusted emergency contacts.\n\nPlease seek urgent emergency hospital care right away. Your safety and health are paramount.";
  }

  // 1. Fever & Temperature
  if (/\b(fever|temperature|chills|shivering|pyrexia|hot body|burning up|febrile)\b/i.test(query)) {
    return "Hello, I'm Dr. Maya. A fever is an active physiological immune response—your body produces pyrogens to fight off an underlying viral or bacterial pathogen.\n\n🩺 **Doctor's Immediate Care Protocol:**\n1. **Aggressive Hydration:** Drink at least 2.5–3 liters of fluids (warm water, electrolyte solution / ORS, coconut water, or clear broth) to prevent dehydration caused by elevated core temperature.\n2. **Tepid Surface Cooling:** Rest in light, breathable cotton clothing in a well-ventilated room. Place a cool/lukewarm damp washcloth on your forehead, back of neck, and wrists. *Avoid ice-cold baths*, as shivering spikes internal body temperature.\n3. **Rest & Vital Tracking:** Check your temperature with a digital thermometer every 4 hours and note the trend.\n\n⚠️ **When to Seek Immediate Medical Attention:**\n• Temperature rising above 103°F (39.4°C) or not responding to antipyretics.\n• Accompanied by stiff neck, shortness of breath, confusion, extreme lethargy, or persistent vomiting.\n\nHow many days have you had this fever, and what is your current temperature reading?";
  }

  // 2. Headache & Migraine
  if (/\b(headache|migraine|head pain|throbbing head|head hurts|head ache|temple pain|sinus pain)\b/i.test(query)) {
    return "Hello, I'm Dr. Maya. Headaches can stem from multiple clinical root causes: tension/muscular contraction, dehydration, screen fatigue, cervical strain, or hormonal fluctuations (such as the drop in estrogen right before your period).\n\n🩺 **Doctor's Immediate Relief Protocol:**\n1. **Hydration First:** Dehydration is the #1 acute trigger. Slowly drink 500ml of room-temperature water with a pinch of electrolytes or lemon.\n2. **Sensory Dark Therapy:** Rest in a quiet, dark room for 20 minutes with your eyes closed to decompress the optic nerve and trigeminal pathways.\n3. **Thermal Contrast:** Apply a cool compress to your forehead/temples if throbbing (migraine), or a warm towel to the back of your neck if stiff (tension headache).\n4. **Gentle Acupressure:** Gently massage the LI-4 pressure point (the muscular webbing between your thumb and index finger) in small circles for 60 seconds.\n\n⚠️ **Red Flags:** Seek emergency evaluation if this is a sudden, explosive \"thunderclap\" headache, or if accompanied by visual loss, fever with neck stiffness, or limb numbness.\n\nIs your headache a pulsing/throbbing pain on one side of your head, or a tight squeezing band around your forehead?";
  }

  // 3. Stomach Ache, Nausea, Acidity & Digestion
  if (/\b(stomach|nausea|vomit|puking|acid|heartburn|indigestion|bloat|diarrhea|loose motion|belly|cramps in stomach|gastric)\b/i.test(query)) {
    return "Hello, I'm Dr. Maya. Gastrointestinal distress can result from acute gastroenteritis, dietary irritation, acid reflux, or hormonal sensitivity.\n\n🩺 **Clinical Gastrointestinal Care:**\n1. **Oral Rehydration Therapy:** Sip small mouthfuls of ORS or water with electrolytes every 15 minutes. Avoid drinking large quantities at once if feeling nauseated.\n2. **Digestive Rest & BRAT Diet:** Give your gut a break. When appetite returns, stick to Bananas, Rice, Applesauce, and Toast. Avoid dairy, high-fat, caffeine, and spicy foods.\n3. **Natural Antiemetics:** Sipping warm ginger or peppermint tea helps soothe gastric mucosal spasms.\n\n⚠️ **Red Flags:** Seek urgent in-person medical care if you experience severe localized right lower quadrant pain, high fever, inability to keep liquids down for 12 hours, or blood in stool/vomit.\n\nAre you experiencing any nausea, diarrhea, or fever alongside the stomach discomfort?";
  }

  // 4. Cough, Cold, Sore Throat & Respiratory
  if (/\b(cough|cold|throat|sore throat|congestion|runny nose|sneezing|phlegm|mucus|chest congestion|flu)\b/i.test(query)) {
    return "Hello, I'm Dr. Maya. Upper respiratory tract symptoms are typically viral and benefit greatly from targeted airway comfort.\n\n🩺 **Clinical Recovery Protocol:**\n1. **Saline Gargling:** Gargle with warm salt water (1/2 tsp salt in 1 glass of warm water) 3 to 4 times daily to reduce pharyngeal inflammation and kill surface bacteria.\n2. **Steam Inhalation:** Inhale steam from a bowl of hot water for 8–10 minutes to loosen mucous in nasal and bronchial passages.\n3. **Warm Demulcents:** Warm water with honey (1-2 tsp) and turmeric acts as a natural soothing coat for your vocal cords and suppresses cough reflexes.\n4. **Elevate Your Head:** Sleep with an extra pillow to prevent post-nasal drip from triggering nighttime coughing fits.\n\n⚠️ **Red Flags:** Consult a doctor if you experience wheezing, chest tightness, difficulty catching your breath, or symptoms lasting over 10 days.\n\nIs your cough dry and scratchy, or are you coughing up colored phlegm?";
  }

  // 5. Dizziness, Weakness & Fatigue
  if (/\b(dizzy|dizziness|lightheaded|vertigo|faint|weak|weakness|fatigue|exhausted|no energy|low bp)\b/i.test(query)) {
    return "Hello, I'm Dr. Maya. Dizziness and sudden fatigue often point to postural hypotension (sudden blood pressure drop), dehydration, low blood glucose, or iron deficiency (anemia), which is very common during menstrual blood loss.\n\n🩺 **Doctor's Immediate Safety Steps:**\n1. **Sit or Lie Down Immediately:** Prevent fainting (syncope) and head injury. Lie flat with your legs elevated slightly above heart level for 10 minutes.\n2. **Rapid Hydration & Glucose:** Drink a glass of water with a pinch of salt and a spoonful of honey or fruit juice to restore electrolyte and glycemic balance.\n3. **Avoid Sudden Posture Changes:** Rise very slowly from sitting or lying down.\n\n⚠️ **Red Flags:** Seek emergency evaluation if dizziness is accompanied by chest pain, irregular heartbeat, loss of consciousness, or difficulty speaking.\n\nDid the dizziness happen suddenly when standing up, and have you had adequate food and water today?";
  }

  // 6. Period, Menstrual Cramps, PMS & Hormones
  if (/\b(period|cramp|bleed|flow|pms|pelvic|endometrio|pcos|menstrual|ovary|ovulation|spotting)\b/i.test(query)) {
    return "Hello, I'm Dr. Maya. As a physician specializing in women's health, I want to assure you that menstrual pain (dysmenorrhea) is clinically real and mediated by elevated inflammatory prostaglandins (PGF2α) that contract uterine smooth muscle.\n\n🩺 **Evidence-Based Relief Protocol:**\n1. **Targeted Heat Therapy:** Place a heating pad (around 40°C / 104°F) on your lower abdomen and lower back. Clinical trials show sustained warmth is as effective as first-line NSAIDs for relaxing myometrial tension.\n2. **Magnesium & Anti-Inflammatory Support:** 250–300mg of Magnesium Glycinate alongside warm ginger tea helps suppress prostaglandin synthesis.\n3. **Pelvic Release Postures:** The 'Child's Pose' (Balasana) and 'Reclined Butterfly' gently decompress the sacral nerve plexus.\n\n⚠️ **Red Flags:** If your pain is debilitating, radiates down both legs, causes vomiting, or you saturate a sanitary pad every hour, please schedule a gynecological exam.\n\nWhat day of your cycle are you on, and how would you rate your pain on a scale from 1 to 10?";
  }

  // 7. Anxiety, Panic, Heart Racing & Stress
  if (/\b(anxi|panic|stress|overwhelm|scared|nervous|racing heart|palpitation|trembling)\b/i.test(query)) {
    return "Hello, I'm Dr. Maya. I hear how intense this feels right now. When you experience acute anxiety or panic, your sympathetic nervous system triggers a surge of adrenaline and cortisol, speeding up your heart rate and tightening your chest.\n\n🩺 **Somatic Vagus Nerve Reset:**\n• **4-7-8 Respiratory Pacing:** Breathe in slowly through your nose for 4 seconds... hold gently for 7 seconds... and exhale with a soft whoosh for 8 seconds. This mechanically activates your parasympathetic brake.\n• **Cold Water Face Splash:** Splashing cold water on your temples and closed eyes triggers the mammalian dive reflex, immediately slowing your heart rate.\n• **5-4-3-2-1 Grounding:** Name 5 things you can see right now, 4 you can touch, 3 sounds you hear, 2 things you can smell, and 1 positive truth about yourself.\n\nYou are in a safe space in our sanctuary. This surge will pass. What is your physical body feeling most strongly right now?";
  }

  // 8. Sleep, Insomnia & Rest
  if (/\b(sleep|insomnia|can't sleep|cannot sleep|nightmare|awake|tossing and turning)\b/i.test(query)) {
    return "Hello, I'm Dr. Maya. Chronic insomnia and difficulty falling asleep are directly related to delayed melatonin release and elevated nocturnal cortisol.\n\n🩺 **Doctor's Sleep Hygiene Protocol:**\n1. **Digital Sunset:** Power down phones and blue-light screens 45 minutes before sleep—blue light signals your suprachiasmatic nucleus that it is midday, halting melatonin.\n2. **Thermoregulation:** Keep your bedroom slightly cool (~18–20°C / 65–68°F), which facilitates the core body temperature drop required for deep stage 3 slow-wave sleep.\n3. **Cognitive Brain Dump:** Take 3 minutes to write down whatever is racing through your head on paper so your prefrontal cortex can let it go.\n4. **4-7-8 Breathing:** Inhale 4 counts, hold 7, exhale 8 counts for 4 cycles.\n\nClose your eyes, relax your jaw, and let your shoulders drop away from your ears. I'm right here with you.";
  }

  // 9. Default Clinical Physician Response
  return `Hello, I'm Dr. Maya, your clinical AI medical and wellness companion. I've carefully noted your symptom: "${userText}".\n\n🩺 **Clinical Assessment & First Steps:**\nTo help me evaluate this accurately and provide you with targeted, evidence-based medical advice:\n1. **Onset & Duration:** When did this first start, and has it gotten progressively worse or remained steady?\n2. **Associated Symptoms:** Are you noticing any fever, nausea, dizziness, or localized pain alongside this?\n3. **Severity:** On a scale of 1 to 10, how intense is the discomfort right now?\n\nPlease share any additional details, and I will guide you through clinical relief steps and safety checks.`;
}
