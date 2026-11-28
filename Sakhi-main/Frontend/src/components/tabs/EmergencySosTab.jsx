import React, { useState } from 'react';
import { Phone, AlertTriangle, Heart, Shield, MapPin, Bell } from 'lucide-react';

export const EmergencySosTab = () => {
  const [activeAlert, setActiveAlert] = useState(null);

  const emergencyContacts = [
    {
      name: 'Police (National)',
      number: '112',
      icon: '🚨',
      color: 'from-red-500 to-red-600',
      description: 'All emergencies - Police, Fire, Medical'
    },
    {
      name: 'Women Helpline',
      number: '1091',
      icon: '💜',
      color: 'from-pink-500 to-pink-600',
      description: '24x7 support for women in distress'
    },
    {
      name: 'Ambulance',
      number: '108',
      icon: '🚑',
      color: 'from-blue-500 to-blue-600',
      description: 'Medical emergency services'
    },
    {
      name: 'Mother-Child',
      number: '102',
      icon: '👶',
      color: 'from-orange-400 to-orange-500',
      description: 'Mother and child helpline'
    },
    {
      name: 'Tele-MANAS',
      number: '14416',
      icon: '🧠',
      color: 'from-purple-500 to-purple-600',
      description: 'Mental health support'
    },
    {
      name: 'KIRAN Mental',
      number: '1800-599-0019',
      icon: '💚',
      color: 'from-teal-500 to-teal-600',
      description: 'Psychosocial support'
    },
  ];

  const safetyTips = [
    {
      title: 'Share Location',
      description: 'Enable location sharing with trusted contacts',
      icon: MapPin,
      color: 'text-blue-600'
    },
    {
      title: 'Stay Alert',
      description: 'Trust your instincts and stay aware of surroundings',
      icon: Bell,
      color: 'text-orange-600'
    },
    {
      title: 'Emergency Contacts',
      description: 'Keep important numbers saved and accessible',
      icon: Shield,
      color: 'text-green-600'
    },
  ];

  const handleCall = (number, name) => {
    setActiveAlert({ number, name });
    setTimeout(() => setActiveAlert(null), 3000);
    window.location.href = `tel:${number}`;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-red-600">
          <AlertTriangle className="w-6 h-6" />
          <h2 className="text-2xl font-bold">Emergency SOS & Helplines</h2>
        </div>
        <p className="text-gray-600">24x7 Free Indian National Helplines - Help is just a call away</p>
      </div>

      {/* Alert Message */}
      {activeAlert && (
        <div className="rounded-2xl p-4 flex items-center gap-3 animate-pulse" style={{
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(16, 185, 129, 0.08) 100%)',
          backdropFilter: 'blur(16px) saturate(160%)',
          WebkitBackdropFilter: 'blur(16px) saturate(160%)',
          border: '2px solid rgba(16, 185, 129, 0.3)'
        }}>
          <Phone className="w-5 h-5 text-green-600" />
          <p className="text-gray-900 font-medium">
            Calling {activeAlert.name} at {activeAlert.number}...
          </p>
        </div>
      )}

      {/* Emergency Contacts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {emergencyContacts.map((contact, index) => (
          <button
            key={index}
            onClick={() => handleCall(contact.number, contact.name)}
            className="group relative text-gray-900 rounded-2xl p-6 shadow-lg hover:shadow-2xl hover:scale-105 transition-all duration-200 text-left"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.10) 100%)',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px rgba(31, 38, 135, 0.1)'
            }}
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-4xl">{contact.icon}</span>
              <Phone className="w-5 h-5 opacity-80" />
            </div>
            
            <h3 className="text-lg font-bold mb-1">{contact.name}</h3>
            <div className="text-3xl font-bold mb-2">{contact.number}</div>
            <p className="text-sm opacity-70">{contact.description}</p>

            {/* Call button overlay */}
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center">
              <div className="bg-white/90 text-gray-900 px-4 py-2 rounded-full font-semibold text-sm backdrop-blur-sm">
                📞 Tap to Call
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Safety Tips */}
      <div className="rounded-3xl p-8" style={{
        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.10) 100%)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: '1px solid rgba(255, 255, 255, 0.3)'
      }}>
        <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Shield className="w-6 h-6 text-purple-600" />
          Safety Tips & Resources
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {safetyTips.map((tip, index) => {
            const IconComponent = tip.icon;
            return (
              <div key={index} className="rounded-xl p-4" style={{
                background: 'rgba(255, 255, 255, 0.4)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.4)'
              }}>
                <IconComponent className={`w-8 h-8 mb-3 ${tip.color}`} />
                <h4 className="font-bold text-gray-900 mb-1">{tip.title}</h4>
                <p className="text-sm text-gray-600">{tip.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Important Note */}
      <div className="rounded-2xl p-6" style={{
        background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12) 0%, rgba(239, 68, 68, 0.06) 100%)',
        backdropFilter: 'blur(16px) saturate(160%)',
        WebkitBackdropFilter: 'blur(16px) saturate(160%)',
        border: '2px solid rgba(239, 68, 68, 0.2)'
      }}>
        <div className="flex items-start gap-3">
          <Heart className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
          <div>
            <h4 className="font-bold text-gray-900 mb-2">You Are Not Alone</h4>
            <p className="text-gray-800 text-sm leading-relaxed">
              If you're facing any emergency, threat, or need immediate support, please don't hesitate to call these helplines. 
              They are available 24/7 and completely free. Your safety and wellbeing matter.
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-sm text-gray-500 pb-4">
        <p>Built with 💜 for all strong, beautiful, unstoppable women & girls everywhere.</p>
        <p className="mt-1">Sakhi 🌸 - Safe, Empowered & Loved</p>
      </div>
    </div>
  );
};
