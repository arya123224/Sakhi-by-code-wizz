import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Battery,
  Bluetooth,
  Check,
  Code2,
  Copy,
  Eye,
  EyeOff,
  Footprints,
  Heart,
  KeyRound,
  Moon,
  Radio,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Thermometer,
  Trash2,
  Watch,
  Wind,
} from 'lucide-react';
import { getActiveSession, type SakhiUser } from '../../utils/authLogic';
import {
  buildCurlSnippet,
  buildEsp32Snippet,
  buildPythonSnippet,
  buildWristbandEndpoints,
  loadPendingBandSos,
  loadSavedWristbandSlot,
  loadWristbandHistory,
  provisionWristbandSlot,
  pushWristbandTelemetry,
  saveEditableWristbandConfig,
  savePendingBandSos,
  saveWristbandHistory,
  saveWristbandSlot,
  type CustomWristbandEndpointOverrides,
  type WristbandSlotConfig,
  type WristbandTelemetryPoint,
} from '../../utils/wristbandAdapter';

interface WristbandTabProps {
  user?: SakhiUser | null;
  onNavigateTab?: (tab: 'sos' | 'therapist' | 'profile') => void;
}

type CodeTab = 'esp32' | 'curl' | 'python';

export const WristbandTab: React.FC<WristbandTabProps> = ({ user, onNavigateTab }) => {
  const effectiveUser = user || getActiveSession();
  const ownerKey = effectiveUser?.id || effectiveUser?.email || 'sakhi-member';

  const [slot, setSlot] = useState<WristbandSlotConfig | null>(() => loadSavedWristbandSlot());
  const [history, setHistory] = useState<WristbandTelemetryPoint[]>(() => loadWristbandHistory());
  const [pendingSos, setPendingSos] = useState(() => loadPendingBandSos());

  const [deviceName, setDeviceName] = useState(() => loadSavedWristbandSlot()?.deviceName || 'Sakhi Pulse Band v1');
  const [deviceId, setDeviceId] = useState(() => loadSavedWristbandSlot()?.deviceId || '');
  const [apiBaseUrl, setApiBaseUrl] = useState(() => loadSavedWristbandSlot()?.apiBaseUrl || '');
  const [editableApiKey, setEditableApiKey] = useState(() => loadSavedWristbandSlot()?.apiKey || '');
  const [customEndpoints, setCustomEndpoints] = useState<CustomWristbandEndpointOverrides>(
    () => loadSavedWristbandSlot()?.customEndpoints || {}
  );

  const [autoSosEnabled, setAutoSosEnabled] = useState(() => loadSavedWristbandSlot()?.autoSosEnabled ?? true);
  const [hrHighThreshold, setHrHighThreshold] = useState(() => loadSavedWristbandSlot()?.hrHighThreshold ?? 145);
  const [hrLowThreshold, setHrLowThreshold] = useState(() => loadSavedWristbandSlot()?.hrLowThreshold ?? 45);
  const [spo2LowThreshold, setSpo2LowThreshold] = useState(() => loadSavedWristbandSlot()?.spo2LowThreshold ?? 92);
  const [tempHighThreshold, setTempHighThreshold] = useState(() => loadSavedWristbandSlot()?.tempHighThreshold ?? 38.2);

  const [showKey, setShowKey] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [provisioning, setProvisioning] = useState(false);
  const [testing, setTesting] = useState(false);
  const [codeTab, setCodeTab] = useState<CodeTab>('esp32');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Simulator / manual packet state
  const [simHr, setSimHr] = useState('78');
  const [simSpo2, setSimSpo2] = useState('98');
  const [simTemp, setSimTemp] = useState('36.7');
  const [simSteps, setSimSteps] = useState('5240');
  const [simBattery, setSimBattery] = useState('86');

  // Web Bluetooth state
  const [bleStatus, setBleStatus] = useState<'idle' | 'connecting' | 'connected' | 'unsupported'>('idle');
  const [bleDeviceName, setBleDeviceName] = useState<string | null>(null);
  const bleDeviceRef = useRef<any>(null);

  const endpoints = useMemo(
    () => buildWristbandEndpoints(slot?.apiBaseUrl ?? apiBaseUrl, customEndpoints),
    [slot?.apiBaseUrl, apiBaseUrl, customEndpoints]
  );
  const latest = history[0] || null;

  useEffect(() => {
    const syncLocal = () => {
      const next = loadSavedWristbandSlot();
      setSlot(next);
      setHistory(loadWristbandHistory());
      setPendingSos(loadPendingBandSos());
      setEditableApiKey(next?.apiKey || '');
      setCustomEndpoints(next?.customEndpoints || {});
    };
    window.addEventListener('sakhi-wristband-update', syncLocal);
    window.addEventListener('sakhi-wristband-sos', syncLocal);
    return () => {
      window.removeEventListener('sakhi-wristband-update', syncLocal);
      window.removeEventListener('sakhi-wristband-sos', syncLocal);
    };
  }, []);

  // Poll backend /latest every 12s if slot is provisioned
  useEffect(() => {
    if (!slot?.apiKey) return;
    let cancelled = false;

    const pollLatest = async () => {
      try {
        const res = await fetch(endpoints.latest, {
          headers: { 'X-Sakhi-Band-Key': slot.apiKey },
        });
        const contentType = res.headers.get('content-type') || '';
        if (!cancelled && res.ok && contentType.includes('application/json')) {
          const data = await res.json();
          if (Array.isArray(data?.history) && data.history.length > 0) {
            setHistory(data.history);
            saveWristbandHistory(data.history);
          }
        }
      } catch {
        // Offline/static mode — keep local history
      }
    };

    void pollLatest();
    const timer = window.setInterval(pollLatest, 12000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [slot?.apiKey, endpoints.latest]);

  const showToast = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast('Copy failed — please highlight and copy manually.');
    }
  };

  const handleProvisionSlot = async () => {
    setProvisioning(true);
    try {
      const created = await provisionWristbandSlot({
        ownerKey,
        deviceName,
        deviceId,
        apiBaseUrl,
        autoSosEnabled,
        hrHighThreshold,
        hrLowThreshold,
        spo2LowThreshold,
        tempHighThreshold,
      });
      setSlot(created);
      setEditableApiKey(created.apiKey);
      setShowKey(true);
      showToast(
        created.syncMode === 'backend-synced'
          ? 'Wristband API slot provisioned and synced with Sakhi Backend!'
          : 'Dedicated Wristband API slot ready! Use your API key & endpoints below.'
      );
    } finally {
      setProvisioning(false);
    }
  };

  const handleSaveEditableApiKeyAndEndpoints = () => {
    const trimmedKey = editableApiKey.trim();
    if (!trimmedKey) {
      showToast('Enter or paste a Wristband API key to save.');
      return;
    }
    const updated = saveEditableWristbandConfig({
      ownerKey,
      deviceName,
      deviceId,
      apiBaseUrl,
      apiKey: trimmedKey,
      customEndpoints,
    });
    setSlot(updated);
    showToast('Custom API Key & endpoint slots saved!');
  };

  const handleSaveRules = async () => {
    if (!slot) return;
    const updated: WristbandSlotConfig = {
      ...slot,
      deviceName: deviceName.trim() || slot.deviceName,
      deviceId: deviceId.trim() || undefined,
      apiBaseUrl: apiBaseUrl.trim(),
      autoSosEnabled,
      hrHighThreshold,
      hrLowThreshold,
      spo2LowThreshold,
      tempHighThreshold,
    };
    saveWristbandSlot(updated);
    setSlot(updated);

    try {
      await fetch(buildWristbandEndpoints(updated.apiBaseUrl).slot, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Sakhi-Band-Key': updated.apiKey,
        },
        body: JSON.stringify({
          deviceName: updated.deviceName,
          deviceId: updated.deviceId,
          autoSosEnabled: updated.autoSosEnabled,
          hrHighThreshold: updated.hrHighThreshold,
          hrLowThreshold: updated.hrLowThreshold,
          spo2LowThreshold: updated.spo2LowThreshold,
          tempHighThreshold: updated.tempHighThreshold,
        }),
      });
    } catch {
      // Saved locally
    }
    showToast('Wristband slot settings and safety thresholds saved.');
  };

  const handleRevokeSlot = async () => {
    if (!slot) return;
    if (!window.confirm('Revoke this Wristband API Key? Connected hardware will stop syncing until re-paired.')) return;
    try {
      await fetch(endpoints.slot, {
        method: 'DELETE',
        headers: { 'X-Sakhi-Band-Key': slot.apiKey },
      });
    } catch {
      // Local revoke still applies
    }
    saveWristbandSlot(null);
    saveWristbandHistory([]);
    savePendingBandSos(null);
    setSlot(null);
    setHistory([]);
    setPendingSos(null);
    showToast('Wristband API slot revoked and disconnected.');
  };

  const handleSendTestTelemetry = async (triggerPanic = false) => {
    if (!slot) return;
    setTesting(true);
    try {
      let coords: { latitude?: number; longitude?: number } = {};
      if (triggerPanic && typeof navigator !== 'undefined' && navigator.geolocation) {
        coords = await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
            () => resolve({}),
            { timeout: 3500 }
          );
        });
      }

      const result = await pushWristbandTelemetry(slot, {
        heartRate: triggerPanic ? 156 : parseInt(simHr, 10) || 78,
        spo2: parseInt(simSpo2, 10) || 98,
        skinTemp: parseFloat(simTemp) || 36.7,
        steps: parseInt(simSteps, 10) || 5240,
        sleepMinutes: 430,
        battery: parseInt(simBattery, 10) || 86,
        sosTriggered: triggerPanic,
        ...coords,
      });

      setHistory(loadWristbandHistory());
      setPendingSos(loadPendingBandSos());

      if (result.sosEscalated) {
        showToast('🚨 Wristband SOS Triggered! Alert synced to SOS tab & emergency responders.');
      } else {
        showToast(
          `✅ Telemetry recorded (${result.reading.heartRate} bpm • ${result.reading.spo2}% SpO₂) via ${
            result.deliveredTo === 'backend' ? 'Backend API' : 'Sakhi Local Slot'
          }.`
        );
      }
    } finally {
      setTesting(false);
    }
  };

  const handleConnectBle = async () => {
    const nav = navigator as any;
    if (!nav?.bluetooth) {
      setBleStatus('unsupported');
      showToast('Web Bluetooth requires Chrome/Edge on Desktop or Android over HTTPS.');
      return;
    }

    let activeSlot = slot;
    if (!activeSlot) {
      activeSlot = await provisionWristbandSlot({
        ownerKey,
        deviceName,
        deviceId,
        apiBaseUrl,
        autoSosEnabled,
        hrHighThreshold,
        hrLowThreshold,
        spo2LowThreshold,
        tempHighThreshold,
      });
      setSlot(activeSlot);
    }

    setBleStatus('connecting');
    try {
      const device = await nav.bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }],
        optionalServices: ['battery_service', 'health_thermometer'],
      });
      bleDeviceRef.current = device;
      setBleDeviceName(device.name || 'BLE Heart-Rate Band');
      setDeviceName(device.name || 'BLE Heart-Rate Band');

      const server = await device.gatt.connect();
      const hrService = await server.getPrimaryService('heart_rate');
      const hrChar = await hrService.getCharacteristic('heart_rate_measurement');

      let latestBattery: number | undefined;
      try {
        const batService = await server.getPrimaryService('battery_service');
        const batChar = await batService.getCharacteristic('battery_level');
        const batVal = await batChar.readValue();
        latestBattery = batVal.getUint8(0);
      } catch {
        // Optional battery service
      }

      await hrChar.startNotifications();
      let lastPushAt = 0;

      hrChar.addEventListener('characteristicvaluechanged', (event: any) => {
        const value: DataView = event.target.value;
        const flags = value.getUint8(0);
        const is16Bit = (flags & 0x01) !== 0;
        const bpm = is16Bit ? value.getUint16(1, true) : value.getUint8(1);

        const now = Date.now();
        if (now - lastPushAt >= 3000 && activeSlot) {
          lastPushAt = now;
          void pushWristbandTelemetry(activeSlot, {
            heartRate: bpm,
            battery: latestBattery ?? null,
          }).then(() => {
            setHistory(loadWristbandHistory());
          });
        }
      });

      device.addEventListener('gattserverdisconnected', () => {
        setBleStatus('idle');
        showToast('BLE wristband disconnected.');
      });

      setBleStatus('connected');
      showToast(`Bluetooth connected to ${device.name || 'BLE Band'}! Streaming live heart rate.`);
    } catch (err: any) {
      setBleStatus('idle');
      if (err?.name !== 'NotFoundError') {
        showToast(err?.message || 'Unable to pair Bluetooth wristband.');
      }
    }
  };

  const snippetKey = editableApiKey.trim() || slot?.apiKey || 'YOUR_SAKHI_BAND_KEY';
  const activeSnippet =
    codeTab === 'esp32'
      ? buildEsp32Snippet(endpoints, snippetKey)
      : codeTab === 'curl'
        ? buildCurlSnippet(endpoints, snippetKey)
        : buildPythonSnippet(endpoints, snippetKey);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* Header Banner */}
      <div className="rounded-3xl bg-white/90 backdrop-blur-xl p-6 sm:p-8 shadow-xl border border-pink-100/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 via-pink-500 to-purple-600 text-white flex items-center justify-center shadow-lg">
            <Watch className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Wristband API Slot</h2>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                  slot
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${slot ? 'animate-pulse text-emerald-600' : ''}`} />
                {slot ? (slot.lastSeenAt ? 'Band Online' : 'Slot Ready') : 'Not Provisioned'}
              </span>
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Dedicated API slot & Web Bluetooth bridge connecting your smart wristband to Sakhi SOS, Fitness & Dr. Maya.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleConnectBle}
            disabled={bleStatus === 'connecting'}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold shadow-md hover:opacity-95 transition-all cursor-pointer"
          >
            <Bluetooth className="w-4 h-4" />
            <span>
              {bleStatus === 'connecting'
                ? 'Scanning BLE...'
                : bleStatus === 'connected'
                  ? `BLE: ${bleDeviceName}`
                  : 'Pair via Bluetooth (BLE)'}
            </span>
          </button>

          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('therapist')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-sm font-semibold transition-all cursor-pointer"
            >
              <Heart className="w-4 h-4" />
              <span>Ask Dr. Maya with Band Data</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Toast Notice */}
      {statusNotice && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3 text-sm font-semibold text-emerald-900 flex items-center gap-2 shadow-sm">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Pending Wristband SOS Alert Banner */}
      {pendingSos && !pendingSos.acknowledged && (
        <div className="rounded-3xl bg-gradient-to-r from-red-500/95 to-rose-600/95 text-white p-5 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-8 h-8 shrink-0 animate-pulse" />
            <div>
              <h3 className="font-bold text-lg">🚨 Hardware Wristband SOS Triggered!</h3>
              <p className="text-sm text-white/90">
                {pendingSos.reason}
                {pendingSos.heartRate ? ` • HR: ${pendingSos.heartRate} bpm` : ''}
                {pendingSos.spo2 ? ` • SpO₂: ${pendingSos.spo2}%` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('sos')}
                className="px-4 py-2 rounded-xl bg-white text-red-700 font-bold text-sm hover:bg-rose-50 cursor-pointer"
              >
                Open SOS Dispatch →
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                savePendingBandSos(null);
                setPendingSos(null);
              }}
              className="px-3 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white font-semibold text-sm cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Live Vitals Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="rounded-2xl bg-white/90 backdrop-blur-xl p-4 shadow-lg border border-rose-100">
          <div className="flex items-center justify-between text-rose-600 mb-2">
            <Heart className="w-5 h-5" />
            <span className="text-[11px] font-bold uppercase">Heart Rate</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {latest?.heartRate != null ? `${latest.heartRate}` : '--'}
            <span className="text-xs font-medium text-slate-500 ml-1">bpm</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 backdrop-blur-xl p-4 shadow-lg border border-sky-100">
          <div className="flex items-center justify-between text-sky-600 mb-2">
            <Wind className="w-5 h-5" />
            <span className="text-[11px] font-bold uppercase">SpO₂</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {latest?.spo2 != null ? `${latest.spo2}` : '--'}
            <span className="text-xs font-medium text-slate-500 ml-1">%</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 backdrop-blur-xl p-4 shadow-lg border border-amber-100">
          <div className="flex items-center justify-between text-amber-600 mb-2">
            <Thermometer className="w-5 h-5" />
            <span className="text-[11px] font-bold uppercase">Skin Temp</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {latest?.skinTemp != null ? `${latest.skinTemp.toFixed(1)}` : '--'}
            <span className="text-xs font-medium text-slate-500 ml-1">°C</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 backdrop-blur-xl p-4 shadow-lg border border-emerald-100">
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <Footprints className="w-5 h-5" />
            <span className="text-[11px] font-bold uppercase">Steps</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {latest?.steps != null ? latest.steps.toLocaleString() : '--'}
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 backdrop-blur-xl p-4 shadow-lg border border-indigo-100">
          <div className="flex items-center justify-between text-indigo-600 mb-2">
            <Moon className="w-5 h-5" />
            <span className="text-[11px] font-bold uppercase">Sleep</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {latest?.sleepMinutes != null ? `${(latest.sleepMinutes / 60).toFixed(1)}` : '--'}
            <span className="text-xs font-medium text-slate-500 ml-1">hrs</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 backdrop-blur-xl p-4 shadow-lg border border-purple-100">
          <div className="flex items-center justify-between text-purple-600 mb-2">
            <Battery className="w-5 h-5" />
            <span className="text-[11px] font-bold uppercase">Band Battery</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {latest?.battery != null ? `${latest.battery}` : '--'}
            <span className="text-xs font-medium text-slate-500 ml-1">%</span>
          </div>
        </div>
      </div>

      {/* Main Grid: API Slot Config + Endpoint Manifest */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Provision & Credentials */}
        <div className="rounded-3xl bg-white/90 backdrop-blur-xl p-6 sm:p-7 shadow-xl border border-pink-100/60 space-y-5">
          <div className="flex items-center justify-between border-b border-pink-100 pb-3">
            <div className="flex items-center gap-2 text-purple-700 font-bold text-lg">
              <KeyRound className="w-5 h-5" />
              <span>Dedicated API Slot & Key</span>
            </div>
            {slot && (
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-purple-100 text-purple-800">
                {slot.syncMode === 'backend-synced' ? 'Cloud API Synced' : 'Amplify Local Slot'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Wristband Name
              </label>
              <input
                type="text"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="e.g., Sakhi Pulse Band v1"
                className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Hardware Device ID / MAC (Optional)
              </label>
              <input
                type="text"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                placeholder="e.g., A4:CF:12:9B:02:11"
                className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 bg-white text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Sakhi Backend API URL (Leave blank for default `/api`)
            </label>
            <input
              type="url"
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
              placeholder="https://your-sakhi-backend.com (optional)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 bg-white text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Hardware requests authenticate via <code className="bg-slate-100 px-1 rounded">X-Sakhi-Band-Key</code> — no browser login cookie required.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-wider text-pink-300 font-bold">
                Wristband API Key (Paste or Edit)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
                  title={showKey ? 'Hide key' : 'Reveal key'}
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  disabled={!editableApiKey.trim()}
                  onClick={() => handleCopy('apikey', editableApiKey.trim())}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-500 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {copiedId === 'apikey' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'apikey' ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditableApiKeyAndEndpoints}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </div>
            <input
              type={showKey ? 'text' : 'password'}
              value={editableApiKey}
              onChange={(e) => setEditableApiKey(e.target.value)}
              placeholder="Paste or type your API key (e.g. sk_band_...)"
              className="w-full font-mono text-xs sm:text-sm text-emerald-300 bg-black/35 rounded-xl px-3 py-2.5 border border-white/15 focus:border-pink-400 focus:outline-none placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleProvisionSlot}
              disabled={provisioning}
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white font-bold text-sm shadow-lg hover:opacity-95 transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${provisioning ? 'animate-spin' : ''}`} />
              <span>{slot ? 'Rotate API Key' : 'Provision Wristband API Slot'}</span>
            </button>

            {slot && (
              <button
                type="button"
                onClick={handleRevokeSlot}
                className="flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-sm transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Revoke</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Dedicated API Slot Endpoints + Safety Thresholds */}
        <div className="rounded-3xl bg-white/90 backdrop-blur-xl p-6 sm:p-7 shadow-xl border border-pink-100/60 space-y-5">
          <div className="flex items-center gap-2 text-rose-600 font-bold text-lg border-b border-rose-100 pb-3">
            <Sliders className="w-5 h-5" />
            <span>API Endpoints & Auto-SOS Rules</span>
          </div>

          <div className="space-y-2.5">
            {(
              [
                { id: 'ep-tel', field: 'telemetry', method: 'POST', label: 'Telemetry Stream Slot', url: endpoints.telemetry },
                { id: 'ep-sos', field: 'sos', method: 'POST', label: 'Hardware SOS Panic Trigger', url: endpoints.sos },
                { id: 'ep-ping', field: 'ping', method: 'GET', label: 'Firmware Handshake / Ping', url: endpoints.ping },
                { id: 'ep-latest', field: 'latest', method: 'GET', label: 'Latest Band Vitals Read', url: endpoints.latest },
              ] as const
            ).map((ep) => (
              <div
                key={ep.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                        ep.method === 'POST' ? 'bg-purple-100 text-purple-800' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {ep.method}
                    </span>
                    <span className="text-xs font-bold text-slate-700">{ep.label}</span>
                  </div>
                  <input
                    type="url"
                    value={customEndpoints[ep.field] ?? ep.url}
                    onChange={(e) =>
                      setCustomEndpoints((prev) => ({
                        ...prev,
                        [ep.field]: e.target.value,
                      }))
                    }
                    className="w-full text-xs font-mono text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1 focus:border-purple-400 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(ep.id, customEndpoints[ep.field] ?? ep.url)}
                  className="p-2 rounded-lg hover:bg-slate-200 text-slate-700 shrink-0 cursor-pointer"
                  title="Copy URL"
                >
                  {copiedId === ep.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            ))}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleSaveEditableApiKeyAndEndpoints}
                className="flex-1 py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
              >
                Save Custom Endpoint URLs
              </button>
              <button
                type="button"
                onClick={() => {
                  setCustomEndpoints({});
                  if (slot) saveWristbandSlot({ ...slot, customEndpoints: undefined });
                  showToast('Endpoint URLs reset to defaults.');
                }}
                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <label className="flex items-center justify-between cursor-pointer p-3 rounded-xl bg-rose-50/70 border border-rose-200">
              <div>
                <div className="text-sm font-bold text-slate-900">Auto-Escalate Critical Vitals & Falls to SOS</div>
                <div className="text-xs text-slate-600">Triggers SOS emergency flow on panic button, fall, or critical SpO₂/HR.</div>
              </div>
              <input
                type="checkbox"
                checked={autoSosEnabled}
                onChange={(e) => setAutoSosEnabled(e.target.checked)}
                className="w-5 h-5 accent-rose-600"
              />
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase">High HR</label>
                <input
                  type="number"
                  value={hrHighThreshold}
                  onChange={(e) => setHrHighThreshold(parseInt(e.target.value, 10) || 145)}
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase">Low HR</label>
                <input
                  type="number"
                  value={hrLowThreshold}
                  onChange={(e) => setHrLowThreshold(parseInt(e.target.value, 10) || 45)}
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase">Low SpO₂ %</label>
                <input
                  type="number"
                  value={spo2LowThreshold}
                  onChange={(e) => setSpo2LowThreshold(parseInt(e.target.value, 10) || 92)}
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase">Fever °C</label>
                <input
                  type="number"
                  step="0.1"
                  value={tempHighThreshold}
                  onChange={(e) => setTempHighThreshold(parseFloat(e.target.value) || 38.2)}
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-bold text-slate-800"
                />
              </div>
            </div>

            {slot && (
              <button
                type="button"
                onClick={handleSaveRules}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Save Thresholds & Device Settings
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Telemetry Simulator & Hardware Integration Snippets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Test & Simulate Wristband */}
        <div className="rounded-3xl bg-white/90 backdrop-blur-xl p-6 shadow-xl border border-pink-100/60 space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-lg border-b border-emerald-100 pb-3">
            <Activity className="w-5 h-5" />
            <span>Live Slot Tester & Stream Log</span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600">BPM</label>
              <input
                type="number"
                value={simHr}
                onChange={(e) => setSimHr(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600">SpO₂ %</label>
              <input
                type="number"
                value={simSpo2}
                onChange={(e) => setSimSpo2(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600">Temp °C</label>
              <input
                type="number"
                step="0.1"
                value={simTemp}
                onChange={(e) => setSimTemp(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600">Steps</label>
              <input
                type="number"
                value={simSteps}
                onChange={(e) => setSimSteps(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600">Battery %</label>
              <input
                type="number"
                value={simBattery}
                onChange={(e) => setSimBattery(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={!slot || testing}
              onClick={() => handleSendTestTelemetry(false)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send Telemetry Packet</span>
            </button>
            <button
              type="button"
              disabled={!slot || testing}
              onClick={() => handleSendTestTelemetry(true)}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-md disabled:opacity-50 cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Simulate Band SOS</span>
            </button>
          </div>

          {/* Recent Stream Packets */}
          <div className="space-y-2 max-h-56 overflow-y-auto pt-2">
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                No telemetry packets received yet. Provision your slot and send a packet from your wristband or test controls.
              </p>
            ) : (
              history.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs ${
                    item.riskLevel === 'critical'
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : item.riskLevel === 'elevated'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="font-medium">
                    <span className="font-bold">HR {item.heartRate ?? '--'}</span> · SpO₂ {item.spo2 ?? '--'}% ·{' '}
                    {item.skinTemp != null ? `${item.skinTemp.toFixed(1)}°C` : '--'}
                    {item.sosTriggered && <span className="ml-2 font-extrabold text-red-700">[SOS]</span>}
                  </div>
                  <div className="text-[11px] opacity-75">
                    {new Date(item.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Ready-to-Flash Firmware / API Code */}
        <div className="rounded-3xl bg-white/90 backdrop-blur-xl p-6 shadow-xl border border-pink-100/60 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
              <Code2 className="w-5 h-5 text-purple-600" />
              <span>Firmware & SDK Code</span>
            </div>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
              {(['esp32', 'curl', 'python'] as CodeTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCodeTab(tab)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold uppercase transition-colors cursor-pointer ${
                    codeTab === tab ? 'bg-white text-purple-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => handleCopy('snippet', activeSnippet)}
              className="absolute top-3 right-3 z-10 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
            >
              {copiedId === 'snippet' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'snippet' ? 'Copied' : 'Copy Code'}</span>
            </button>
            <pre className="rounded-2xl bg-slate-900 text-slate-100 p-4 text-xs font-mono overflow-x-auto max-h-72 leading-relaxed">
              {activeSnippet}
            </pre>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Your wristband key is SHA-256 hashed on Sakhi Backend and synced vitals feed directly into Dr. Maya & Emergency SOS.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WristbandTab;
