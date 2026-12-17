import React, { useState, useEffect } from 'react';
import {
  Phone, AlertTriangle, Heart, Shield, MapPin, Bell,
  Users, UserPlus, Edit, Trash2, Save, X, AlertCircle,
  Navigation, MessageCircle, CheckCircle, Loader, Watch
} from 'lucide-react';
import { loadPendingBandSos, savePendingBandSos } from '../../utils/wristbandAdapter';

const SAKHI_SOS_CONTACTS_KEY = 'sakhi_emergency_contacts';

const getInitialContacts = () => {
  try {
    const raw = localStorage.getItem(SAKHI_SOS_CONTACTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Failed to parse saved emergency contacts:', e);
  }

  // Fallback to Profile SOS if available
  try {
    const profileRaw = localStorage.getItem('sakhi_user_profile');
    if (profileRaw) {
      const p = JSON.parse(profileRaw);
      if (p.parentsName && p.parentsPhone) {
        return [{
          id: 'primary-profile-contact',
          name: p.parentsName,
          relationship: 'Emergency Contact',
          phone: p.parentsPhone.startsWith('+91') ? p.parentsPhone : `+91${p.parentsPhone.replace(/\D/g, '')}`,
          email: p.parentsEmail || null,
          isPrimary: true
        }];
      }
    }
  } catch (e) {}

  return [];
};

export const EmergencySosTab = () => {
  const [contacts, setContacts] = useState(() => getInitialContacts());
  const [loading, setLoading] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(() => getInitialContacts().length === 0);
  const [showEditMode, setShowEditMode] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [sosActive, setSOSActive] = useState(false);
  const [locationStatus, setLocationStatus] = useState('idle');
  const [locationData, setLocationData] = useState(null);
  const [userName, setUserName] = useState('User');
  const [emergencyMessage, setEmergencyMessage] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [alertsSent, setAlertsSent] = useState(new Set());
  const [formData, setFormData] = useState({ name: '', relationship: '', phone: '', email: '' });
  const [formErrors, setFormErrors] = useState({});
  const [bandSosEvent, setBandSosEvent] = useState(() => loadPendingBandSos());

  useEffect(() => {
    fetchContacts();
    loadUserName();
    const syncBandSos = () => setBandSosEvent(loadPendingBandSos());
    window.addEventListener('sakhi-wristband-sos', syncBandSos);
    return () => window.removeEventListener('sakhi-wristband-sos', syncBandSos);
  }, []);

  const loadUserName = () => {
    try {
      const profileRaw = localStorage.getItem('sakhi_user_profile');
      if (profileRaw) {
        const p = JSON.parse(profileRaw);
        if (p.name && p.name.trim()) { setUserName(p.name.trim()); return; }
      }
      const sessionRaw = localStorage.getItem('sakhi_session');
      if (sessionRaw) {
        const s = JSON.parse(sessionRaw);
        if (s.fullName && s.fullName.trim()) { setUserName(s.fullName.trim()); return; }
      }
      const storedName = localStorage.getItem('userName') || localStorage.getItem('userEmail')?.split('@')[0];
      if (storedName) setUserName(storedName);
    } catch (e) {}
  };

  const fetchContacts = async () => {
    try {
      const local = getInitialContacts();
      if (local.length > 0) {
        setContacts(local);
        setShowOnboarding(false);
      }

      // Try background sync with backend if available
      const response = await fetch('/api/sos/contacts', { credentials: 'include' });
      if (response.ok) {
        const data = await response.json();
        const remoteContacts = Array.isArray(data) ? data : data?.contacts;
        if (Array.isArray(remoteContacts) && remoteContacts.length > 0) {
          setContacts(remoteContacts);
          localStorage.setItem(SAKHI_SOS_CONTACTS_KEY, JSON.stringify(remoteContacts));
          setShowOnboarding(false);
        }
      }
    } catch (error) {
      // Backend is offline or static hosting - keep local contacts
      console.log('Backend sync offline, using local emergency contacts.');
    } finally {
      setLoading(false);
    }
  };
  const cleanPhoneDigits = (phone) => {
    let digits = (phone || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    return digits;
  };

  const validatePhone = (phone) => cleanPhoneDigits(phone).length === 10;

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Name is required';
    if (!formData.relationship.trim()) errors.relationship = 'Relationship is required';
    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required';
    } else if (!validatePhone(formData.phone)) {
      errors.phone = 'Please enter a valid 10-digit mobile number';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (formErrors[name]) setFormErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleSaveContact = async () => {
    if (!validateForm()) {
      const errList = [];
      if (!formData.name.trim()) errList.push('Name is required');
      if (!formData.relationship.trim()) errList.push('Relationship is required');
      if (!formData.phone.trim() || !validatePhone(formData.phone)) errList.push('Valid 10-digit phone number is required');
      alert('Please check the form:\n• ' + errList.join('\n• '));
      return;
    }

    if (contacts.length >= 4 && !editingContact) {
      alert('Maximum 4 emergency contacts allowed');
      return;
    }

    const cleanedDigits = cleanPhoneDigits(formData.phone);
    const contactData = {
      id: editingContact ? editingContact.id : `sos_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: formData.name.trim(),
      relationship: formData.relationship.trim(),
      phone: `+91${cleanedDigits}`,
      email: formData.email.trim() || null,
      isPrimary: editingContact ? Boolean(editingContact.isPrimary) : contacts.length === 0
    };

    // 1. Immediately persist to localStorage and local state (fail-safe)
    let updatedContacts;
    if (editingContact) {
      updatedContacts = contacts.map(c => c.id === editingContact.id ? contactData : c);
    } else {
      updatedContacts = [...contacts, contactData];
    }
    setContacts(updatedContacts);
    try {
      localStorage.setItem(SAKHI_SOS_CONTACTS_KEY, JSON.stringify(updatedContacts));
    } catch (e) {
      console.warn('Storage save failed:', e);
    }

    // Also sync to Profile
    try {
      const profileRaw = localStorage.getItem('sakhi_user_profile');
      if (profileRaw) {
        const p = JSON.parse(profileRaw);
        p.parentsName = contactData.name;
        p.parentsPhone = contactData.phone;
        if (contactData.email) p.parentsEmail = contactData.email;
        localStorage.setItem('sakhi_user_profile', JSON.stringify(p));
      }
    } catch (e) {}

    // Reset UI state smoothly
    setFormData({ name: '', relationship: '', phone: '', email: '' });
    setEditingContact(null);
    setShowOnboarding(false);
    setShowEditMode(false);
    alert('✅ Emergency contact saved successfully!');

    // 2. Background sync to backend if API is running
    try {
      if (editingContact) {
        await fetch(`/api/sos/contacts/${editingContact.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(contactData)
        });
      } else {
        const postRes = await fetch('/api/sos/contacts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(contactData)
        });
        if (postRes.ok) {
          const saved = await postRes.json();
          if (saved?.contact?.id) {
            const synced = updatedContacts.map(c =>
              c.id === contactData.id ? { ...c, id: saved.contact.id } : c
            );
            setContacts(synced);
            localStorage.setItem(SAKHI_SOS_CONTACTS_KEY, JSON.stringify(synced));
          }
        }
      }
    } catch (backendError) {
      // Backend is optional on static web deployments
      console.log('Saved to local storage, backend sync optional.');
    }
  };

  const handleEditContact = (contact) => {
    setEditingContact(contact);
    setFormData({
      name: contact.name,
      relationship: contact.relationship,
      phone: contact.phone.replace('+91', ''),
      email: contact.email || ''
    });
    setShowEditMode(true);
  };

  const handleDeleteContact = async (contactId) => {
    if (!confirm('Are you sure you want to delete this contact?')) return;
    const updated = contacts.filter(c => c.id !== contactId);
    setContacts(updated);
    try {
      localStorage.setItem(SAKHI_SOS_CONTACTS_KEY, JSON.stringify(updated));
    } catch (e) {}
    if (updated.length === 0) setShowOnboarding(true);

    try {
      await fetch(`/api/sos/contacts/${contactId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
    } catch (error) {
      console.log('Deleted locally, backend sync optional.');
    }
  };

  const handleSkipOnboarding = () => {
    setShowOnboarding(false);
    setFormData({ name: '', relationship: '', phone: '', email: '' });
  };
  const fetchIpLocation = async () => {
    try {
      const res = await fetch('https://ipwho.is/');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.latitude && data.longitude) {
          return {
            latitude: data.latitude,
            longitude: data.longitude,
            accuracy: 500,
            city: data.city,
            region: data.region || data.country
          };
        }
      }
    } catch (e) {
      console.warn('IP location fetch failed:', e);
    }
    try {
      const res2 = await fetch('https://ipapi.co/json/');
      if (res2.ok) {
        const data2 = await res2.json();
        if (data2.latitude && data2.longitude) {
          return {
            latitude: data2.latitude,
            longitude: data2.longitude,
            accuracy: 500,
            city: data2.city,
            region: data2.region || data2.country_name
          };
        }
      }
    } catch (e2) {}
    return null;
  };

  const getLocation = () => {
    return new Promise((resolve) => {
      setLocationStatus('fetching');

      if (!navigator.geolocation) {
        fetchIpLocation().then(ipLoc => {
          if (ipLoc) {
            setLocationData(ipLoc);
            setLocationStatus('success');
            resolve(ipLoc);
          } else {
            setLocationStatus('error');
            resolve(null);
          }
        });
        return;
      }

      let finished = false;

      // Try browser geolocation with standard accuracy (Wi-Fi/IP triangulation works instantly on laptops)
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (finished) return;
          finished = true;
          const loc = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          };
          setLocationData(loc);
          setLocationStatus('success');
          resolve(loc);
        },
        async (error) => {
          console.warn('Browser geolocation failed, switching to IP geolocation:', error);
          if (finished) return;
          finished = true;

          const ipLoc = await fetchIpLocation();
          if (ipLoc) {
            setLocationData(ipLoc);
            setLocationStatus('success');
            resolve(ipLoc);
          } else {
            if (error.code === error.PERMISSION_DENIED) {
              setLocationStatus('denied');
            } else {
              setLocationStatus('error');
            }
            resolve(null);
          }
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
      );
    });
  };

  const generateEmergencyMessage = (location = null) => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-IN');
    const timeStr = now.toLocaleTimeString('en-IN');
    let message = `🚨 SAKHI EMERGENCY ALERT 🚨\n\nI need immediate assistance.\n\nName: ${userName}\n`;
    if (location && location.latitude && location.longitude) {
      const mapsLink = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
      message += `Current Location: ${mapsLink}${location.city ? ` (${location.city}, ${location.region || ''})` : ''}\n`;
    } else {
      message += `Current Location: Unable to retrieve location\n`;
    }
    message += `Date: ${dateStr}\nTime: ${timeStr}\n\nPlease contact me immediately and help me.\n\nThis emergency notification was prepared using the SAKHI SOS system.`;
    return message;
  };

  const normalizePhoneForWhatsApp = (phone) => phone.replace(/[\+\s\-]/g, '');

  const generateWhatsAppLink = (phone, message) => {
    const normalizedPhone = normalizePhoneForWhatsApp(phone);
    const encodedMessage = encodeURIComponent(message);
    return `https://wa.me/${normalizedPhone}?text=${encodedMessage}`;
  };

  const handleSOSActivation = () => {
    if (contacts.length === 0) {
      alert('Please add at least one emergency contact before activating SOS');
      return;
    }
    setShowConfirmDialog(true);
  };

  const confirmSOSActivation = async () => {
    setShowConfirmDialog(false);
    setSOSActive(true);
    setAlertsSent(new Set());
    const location = await getLocation();
    const message = generateEmergencyMessage(location);
    setEmergencyMessage(message);
  };

  const handleRetryLocation = async () => {
    const location = await getLocation();
    if (location) {
      const message = generateEmergencyMessage(location);
      setEmergencyMessage(message);
    }
  };

  const handleSendWhatsApp = (contact) => {
    const whatsappLink = generateWhatsAppLink(contact.phone, emergencyMessage);
    window.open(whatsappLink, '_blank');
    setAlertsSent(prev => new Set(prev).add(contact.id));
  };

  const handleCancelSOS = () => {
    if (confirm('Are you sure you want to cancel the emergency alert?')) {
      setSOSActive(false);
      setLocationStatus('idle');
      setLocationData(null);
      setEmergencyMessage('');
      setAlertsSent(new Set());
    }
  };

  const emergencyHelplines = [
    { name: 'Police (National)', number: '112', icon: '🚨', color: 'from-red-500 to-red-600', description: 'All emergencies - Police, Fire, Medical' },
    { name: 'Women Helpline', number: '1091', icon: '💜', color: 'from-pink-500 to-pink-600', description: '24x7 support for women in distress' },
    { name: 'Ambulance', number: '108', icon: '🚑', color: 'from-blue-500 to-blue-600', description: 'Medical emergency services' },
    { name: 'Mother-Child', number: '102', icon: '👶', color: 'from-orange-400 to-orange-500', description: 'Mother and child helpline' },
    { name: 'Tele-MANAS', number: '14416', icon: '🧠', color: 'from-purple-500 to-purple-600', description: 'Mental health support' },
    { name: 'KIRAN Mental', number: '1800-599-0019', icon: '💚', color: 'from-teal-500 to-teal-600', description: 'Psychosocial support' },
  ];

  const safetyTips = [
    { title: 'Share Location', description: 'Enable location sharing with trusted contacts', icon: MapPin, color: 'text-blue-600' },
    { title: 'Stay Alert', description: 'Trust your instincts and stay aware of surroundings', icon: Bell, color: 'text-orange-600' },
    { title: 'Emergency Contacts', description: 'Keep important numbers saved and accessible', icon: Shield, color: 'text-green-600' },
  ];

  const handleCall = (number) => {
    window.location.href = `tel:${number}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }
  if (sosActive) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="rounded-3xl p-6 animate-pulse" style={{
          background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(220, 38, 38, 0.15) 100%)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '2px solid rgba(239, 68, 68, 0.3)'
        }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-red-600" />
              <div>
                <h2 className="text-2xl font-bold text-gray-900">🚨 EMERGENCY SOS ACTIVE</h2>
                <p className="text-gray-700">Send alerts to your emergency contacts</p>
              </div>
            </div>
            <button onClick={handleCancelSOS} className="px-4 py-2 rounded-xl bg-white/80 hover:bg-white text-gray-900 font-semibold transition-all">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl p-5" style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.10) 100%)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.3)'
        }}>
          <div className="flex items-center gap-3 flex-wrap">
            {locationStatus === 'fetching' && (<><Loader className="w-5 h-5 animate-spin text-blue-600" /><span className="text-gray-900 font-medium">Fetching your precise location...</span></>)}
            {locationStatus === 'success' && (<><CheckCircle className="w-5 h-5 text-green-600" /><span className="text-gray-900 font-medium">Location retrieved successfully {locationData?.city ? `(${locationData.city})` : ''}</span>{locationData && (<a href={`https://www.google.com/maps?q=${locationData.latitude},${locationData.longitude}`} target="_blank" rel="noopener noreferrer" className="ml-auto text-blue-600 hover:text-blue-700 text-sm font-semibold underline">View on Google Maps →</a>)}</>)}
            {locationStatus === 'denied' && (<><AlertCircle className="w-5 h-5 text-orange-600" /><span className="text-gray-900 font-medium">Location permission blocked in browser</span><button onClick={handleRetryLocation} className="ml-auto px-3 py-1 bg-white/80 hover:bg-white text-xs font-semibold text-gray-800 rounded-lg shadow-sm border border-gray-200">Retry</button></>)}
            {locationStatus === 'error' && (<><AlertCircle className="w-5 h-5 text-orange-600" /><span className="text-gray-900 font-medium">Unable to get GPS, using network location</span><button onClick={handleRetryLocation} className="ml-auto px-3 py-1 bg-white/80 hover:bg-white text-xs font-semibold text-gray-800 rounded-lg shadow-sm border border-gray-200">Retry</button></>)}
          </div>
        </div>

        <div className="rounded-2xl p-5" style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.10) 100%)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.3)'
        }}>
          <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            Emergency Message
          </h3>
          <div className="bg-white/40 rounded-xl p-4 text-sm text-gray-800 whitespace-pre-line font-mono">
            {emergencyMessage}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-6 h-6" />
            Send Alerts to Your Contacts
          </h3>
          {contacts.map((contact) => (
            <div key={contact.id} className="rounded-2xl p-5 flex items-center justify-between" style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.10) 100%)',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              border: '1px solid rgba(255, 255, 255, 0.3)'
            }}>
              <div className="flex-1">
                <h4 className="font-bold text-gray-900 text-lg">{contact.name}</h4>
                <p className="text-gray-600 text-sm">{contact.relationship} • {contact.phone}</p>
                {contact.isPrimary && (<span className="inline-block mt-1 px-2 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded-full">Primary Contact</span>)}
              </div>
              <button onClick={() => handleSendWhatsApp(contact)} disabled={alertsSent.has(contact.id)} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white transition-all ${alertsSent.has(contact.id) ? 'bg-green-500 cursor-default' : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 hover:scale-105 shadow-lg'}`}>
                {alertsSent.has(contact.id) ? (<><CheckCircle className="w-5 h-5" />WhatsApp Opened</>) : (<><MessageCircle className="w-5 h-5" />Open WhatsApp</>)}
              </button>
            </div>
          ))}
        </div>

        <div className="rounded-2xl p-5" style={{
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12) 0%, rgba(59, 130, 246, 0.06) 100%)',
          backdropFilter: 'blur(16px) saturate(160%)',
          WebkitBackdropFilter: 'blur(16px) saturate(160%)',
          border: '2px solid rgba(59, 130, 246, 0.2)'
        }}>
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-gray-800">
              <p className="font-semibold mb-1">How it works:</p>
              <p>Clicking "Open WhatsApp" will open WhatsApp with the emergency message pre-filled. You'll need to click "Send" in WhatsApp to deliver the message to each contact.</p>
            </div>
          </div>
        </div>

        <button onClick={handleCancelSOS} className="w-full py-3 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold transition-all">
          Cancel Emergency Alert
        </button>
      </div>
    );
  }
  if (showOnboarding) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2 text-purple-600">
            <Users className="w-6 h-6" />
            <h2 className="text-2xl font-bold">Setup Emergency Contacts</h2>
          </div>
          <p className="text-gray-600">Add up to 4 trusted contacts who can help in emergencies</p>
        </div>
        <div className="rounded-3xl p-8" style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.10) 100%)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.3)'
        }}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Name <span className="text-red-500">*</span></label>
              <input type="text" name="name" value={formData.name} onChange={handleInputChange} placeholder="e.g., Mom, Dad, Best Friend" className="w-full px-4 py-3 rounded-xl border-2 border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all" />
              {formErrors.name && (<p className="text-red-500 text-sm mt-1">{formErrors.name}</p>)}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Relationship <span className="text-red-500">*</span></label>
              <input type="text" name="relationship" value={formData.relationship} onChange={handleInputChange} placeholder="e.g., Mother, Father, Friend" className="w-full px-4 py-3 rounded-xl border-2 border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all" />
              {formErrors.relationship && (<p className="text-red-500 text-sm mt-1">{formErrors.relationship}</p>)}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Phone Number <span className="text-red-500">*</span></label>
              <div className="flex gap-2">
                <div className="px-4 py-3 bg-gray-100 rounded-xl font-semibold text-gray-700 border-2 border-gray-200">+91</div>
                <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} placeholder="10-digit mobile number" maxLength="14" className="flex-1 px-4 py-3 rounded-xl border-2 border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all" />
              </div>
              {formErrors.phone && (<p className="text-red-500 text-sm mt-1">{formErrors.phone}</p>)}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Email (Optional)</label>
              <input type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="contact@example.com" className="w-full px-4 py-3 rounded-xl border-2 border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all" />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={handleSaveContact} className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-3 px-6 rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all shadow-lg hover:shadow-xl">
              <Save className="w-5 h-5" />Save Contact
            </button>
            {contacts.length > 0 && (<button onClick={handleSkipOnboarding} className="px-6 py-3 rounded-xl bg-white/50 hover:bg-white/70 text-gray-900 font-semibold transition-all">Done</button>)}
          </div>
          {contacts.length === 0 && (<button onClick={handleSkipOnboarding} className="w-full mt-3 py-3 rounded-xl bg-white/30 hover:bg-white/50 text-gray-700 font-medium transition-all">Skip for Now</button>)}
          <p className="text-center text-sm text-gray-600 mt-4">{contacts.length === 0 ? 'Add your first contact' : `${contacts.length} of 4 contacts added`}</p>
        </div>
      </div>
    );
  }

  if (showEditMode) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-purple-600">
            <Edit className="w-6 h-6" />
            <h2 className="text-2xl font-bold">{editingContact ? 'Edit Contact' : 'Add New Contact'}</h2>
          </div>
          <button onClick={() => { setShowEditMode(false); setEditingContact(null); setFormData({ name: '', relationship: '', phone: '', email: '' }); }} className="p-2 rounded-xl hover:bg-gray-100 transition-all">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="rounded-3xl p-8" style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.10) 100%)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.3)'
        }}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Name <span className="text-red-500">*</span></label>
              <input type="text" name="name" value={formData.name} onChange={handleInputChange} placeholder="e.g., Mom, Dad, Best Friend" className="w-full px-4 py-3 rounded-xl border-2 border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all" />
              {formErrors.name && (<p className="text-red-500 text-sm mt-1">{formErrors.name}</p>)}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Relationship <span className="text-red-500">*</span></label>
              <input type="text" name="relationship" value={formData.relationship} onChange={handleInputChange} placeholder="e.g., Mother, Father, Friend" className="w-full px-4 py-3 rounded-xl border-2 border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all" />
              {formErrors.relationship && (<p className="text-red-500 text-sm mt-1">{formErrors.relationship}</p>)}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Phone Number <span className="text-red-500">*</span></label>
              <div className="flex gap-2">
                <div className="px-4 py-3 bg-gray-100 rounded-xl font-semibold text-gray-700 border-2 border-gray-200">+91</div>
                <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} placeholder="10-digit mobile number" maxLength="14" className="flex-1 px-4 py-3 rounded-xl border-2 border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all" />
              </div>
              {formErrors.phone && (<p className="text-red-500 text-sm mt-1">{formErrors.phone}</p>)}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Email (Optional)</label>
              <input type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="contact@example.com" className="w-full px-4 py-3 rounded-xl border-2 border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all" />
            </div>
          </div>
          <button onClick={handleSaveContact} className="w-full mt-6 flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-3 px-6 rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all shadow-lg hover:shadow-xl">
            <Save className="w-5 h-5" />{editingContact ? 'Update Contact' : 'Save Contact'}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-red-600">
          <AlertTriangle className="w-6 h-6" />
          <h2 className="text-2xl font-bold">Emergency SOS & Helplines</h2>
        </div>
        <p className="text-gray-600">Your safety network is ready • Help is just one tap away</p>
      </div>

      {bandSosEvent && (
        <div className="rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 text-white p-5 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Watch className="w-7 h-7 shrink-0 animate-bounce" />
            <div>
              <h3 className="font-bold text-lg">Wristband Hardware SOS Received ({bandSosEvent.deviceName})</h3>
              <p className="text-sm text-white/90">
                {bandSosEvent.reason}
                {bandSosEvent.heartRate ? ` • HR ${bandSosEvent.heartRate} bpm` : ''}
                {bandSosEvent.spo2 ? ` • SpO₂ ${bandSosEvent.spo2}%` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                savePendingBandSos(null);
                setBandSosEvent(null);
                if (contacts.length > 0) void confirmSOSActivation();
              }}
              className="px-4 py-2 rounded-xl bg-white text-red-700 font-bold text-sm hover:bg-rose-50 cursor-pointer"
            >
              Dispatch Contacts Now
            </button>
            <button
              type="button"
              onClick={() => {
                savePendingBandSos(null);
                setBandSosEvent(null);
              }}
              className="px-3 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <button onClick={handleSOSActivation} disabled={contacts.length === 0} className={`w-full rounded-3xl p-8 font-bold text-white text-2xl transition-all ${contacts.length === 0 ? 'bg-gray-300 cursor-not-allowed' : 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 hover:scale-105 shadow-2xl animate-pulse'}`} style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)', }}>
        <div className="flex items-center justify-center gap-4">
          <AlertTriangle className="w-10 h-10" />
          <span>🚨 ACTIVATE EMERGENCY SOS 🚨</span>
          <AlertTriangle className="w-10 h-10" />
        </div>
        {contacts.length === 0 && (<p className="text-sm mt-2 opacity-80">Add emergency contacts first</p>)}
      </button>

      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="max-w-md w-full rounded-3xl p-8 shadow-2xl" style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.90) 100%)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          }}>
            <div className="text-center space-y-4">
              <AlertTriangle className="w-16 h-16 text-red-600 mx-auto" />
              <h3 className="text-2xl font-bold text-gray-900">Activate Emergency SOS?</h3>
              <p className="text-gray-700">This will prepare emergency alerts for all your contacts with your current location.</p>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowConfirmDialog(false)} className="flex-1 py-3 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold transition-all">Cancel</button>
                <button onClick={confirmSOSActivation} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold transition-all shadow-lg">Activate SOS</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-purple-600" />
            My Emergency Contacts ({contacts.length}/4)
          </h3>
          {contacts.length < 4 && (
            <button onClick={() => setShowEditMode(true)} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:from-purple-600 hover:to-pink-600 transition-all shadow-md">
              <UserPlus className="w-5 h-5" />Add Contact
            </button>
          )}
        </div>

        {contacts.length === 0 ? (
          <div className="rounded-3xl p-8 text-center" style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.10) 100%)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
            border: '1px solid rgba(255, 255, 255, 0.3)'
          }}>
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h4 className="font-bold text-gray-900 mb-2">No Emergency Contacts Yet</h4>
            <p className="text-gray-600 mb-4">Add trusted contacts who can help you in emergencies</p>
            <button onClick={() => setShowOnboarding(true)} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:from-purple-600 hover:to-pink-600 transition-all shadow-lg">
              <UserPlus className="w-5 h-5" />Add First Contact
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {contacts.map((contact) => (
              <div key={contact.id} className="rounded-2xl p-5 relative group" style={{
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.10) 100%)',
                backdropFilter: 'blur(20px) saturate(180%)',
                WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                border: '1px solid rgba(255, 255, 255, 0.3)'
              }}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 text-lg">{contact.name}</h4>
                    <p className="text-gray-600 text-sm">{contact.relationship}</p>
                    <p className="text-gray-700 font-mono text-sm mt-1">{contact.phone}</p>
                    {contact.email && (<p className="text-gray-600 text-xs mt-1">{contact.email}</p>)}
                    {contact.isPrimary && (<span className="inline-block mt-2 px-2 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded-full">Primary Contact</span>)}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEditContact(contact)} className="p-2 rounded-lg hover:bg-white/50 text-gray-700 hover:text-purple-600 transition-all">
                      <Edit className="w-5 h-5" />
                    </button>
                    <button onClick={() => handleDeleteContact(contact.id)} className="p-2 rounded-lg hover:bg-white/50 text-gray-700 hover:text-red-600 transition-all">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Phone className="w-6 h-6 text-red-600" />
          24x7 National Emergency Helplines
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {emergencyHelplines.map((contact, index) => (
            <button key={index} onClick={() => handleCall(contact.number)} className="group relative text-gray-900 rounded-2xl p-6 shadow-lg hover:shadow-2xl hover:scale-105 transition-all duration-200 text-left" style={{
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.10) 100%)',
                backdropFilter: 'blur(20px) saturate(180%)',
                WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 8px 32px rgba(31, 38, 135, 0.1)'
              }}>
              <div className="flex items-start justify-between mb-3">
                <span className="text-4xl">{contact.icon}</span>
                <Phone className="w-5 h-5 opacity-80" />
              </div>
              <h3 className="text-lg font-bold mb-1">{contact.name}</h3>
              <div className="text-3xl font-bold mb-2">{contact.number}</div>
              <p className="text-sm opacity-70">{contact.description}</p>
              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center">
                <div className="bg-white/90 text-gray-900 px-4 py-2 rounded-full font-semibold text-sm backdrop-blur-sm">📞 Tap to Call</div>
              </div>
            </button>
          ))}
        </div>
      </div>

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
              If you're facing any emergency, threat, or need immediate support, please don't hesitate to use the SOS button or call these helplines.
              They are available 24/7 and completely free. Your safety and wellbeing matter.
            </p>
          </div>
        </div>
      </div>

      <div className="text-center text-sm text-gray-500 pb-4">
        <p>Built with 💜 for all strong, beautiful, unstoppable women & girls everywhere.</p>
        <p className="mt-1">Sakhi 🌸 - Safe, Empowered & Loved</p>
      </div>
    </div>
  );
};
