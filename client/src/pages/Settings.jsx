import { useState } from 'react';
import {
  Settings as SettingsIcon,
  Moon,
  Sun,
  Clock,
  Shield,
  Lock,
  Save,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

const Settings = () => {
  const { settings, updateSettings, changePin } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  
  const [localSettings, setLocalSettings] = useState({
    autoLockMinutes: settings.autoLockMinutes || 30,
    clipboardClearSeconds: settings.clipboardClearSeconds || 30,
  });
  
  const [pinForm, setPinForm] = useState({
    currentPin: '',
    newPin: '',
    confirmPin: '',
  });
  const [showPins, setShowPins] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPin, setIsChangingPin] = useState(false);

  const handleSaveSettings = async () => {
    setIsSaving(true);
    await updateSettings({
      darkMode: isDark,
      ...localSettings,
    });
    setIsSaving(false);
  };

  const handleChangePin = async (e) => {
    e.preventDefault();
    
    if (pinForm.newPin !== pinForm.confirmPin) {
      toast.error('New PINs do not match');
      return;
    }
    
    if (!/^\d{4,6}$/.test(pinForm.newPin)) {
      toast.error('PIN must be 4-6 digits');
      return;
    }
    
    setIsChangingPin(true);
    const result = await changePin(pinForm.currentPin, pinForm.newPin);
    
    if (result.success) {
      setPinForm({ currentPin: '', newPin: '', confirmPin: '' });
    } else {
      toast.error(result.message);
    }
    setIsChangingPin(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
          <SettingsIcon className="w-8 h-8" />
          Settings
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          Manage your account preferences and security
        </p>
      </div>

      {/* Appearance */}
      <section className="glass-card p-6">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
          {isDark ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          Appearance
        </h2>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-dark-700/50">
            <div>
              <p className="font-medium text-slate-900 dark:text-white">Dark Mode</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Toggle between light and dark themes
              </p>
            </div>
            <button
              onClick={toggleTheme}
              className={`relative w-14 h-8 rounded-full transition-colors ${
                isDark ? 'bg-primary-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-transform ${
                  isDark ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Security */}
      <section className="glass-card p-6">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Session & Security
        </h2>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-dark-700/50">
            <div className="flex items-center justify-between mb-2">
              <label className="font-medium text-slate-900 dark:text-white">
                Auto-lock after inactivity
              </label>
              <span className="text-sm text-slate-500">{localSettings.autoLockMinutes} minutes</span>
            </div>
            <input
              type="range"
              min="5"
              max="120"
              step="5"
              value={localSettings.autoLockMinutes}
              onChange={(e) => setLocalSettings(s => ({ ...s, autoLockMinutes: parseInt(e.target.value) }))}
              className="w-full h-2 bg-slate-200 dark:bg-dark-600 rounded-lg appearance-none cursor-pointer accent-primary-500"
            />
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>5 min</span>
              <span>2 hours</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-dark-700/50">
            <div className="flex items-center justify-between mb-2">
              <label className="font-medium text-slate-900 dark:text-white">
                Clear clipboard after
              </label>
              <span className="text-sm text-slate-500">{localSettings.clipboardClearSeconds} seconds</span>
            </div>
            <input
              type="range"
              min="10"
              max="120"
              step="5"
              value={localSettings.clipboardClearSeconds}
              onChange={(e) => setLocalSettings(s => ({ ...s, clipboardClearSeconds: parseInt(e.target.value) }))}
              className="w-full h-2 bg-slate-200 dark:bg-dark-600 rounded-lg appearance-none cursor-pointer accent-primary-500"
            />
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>10 sec</span>
              <span>2 min</span>
            </div>
          </div>

          <button
            onClick={handleSaveSettings}
            disabled={isSaving}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            <Save className="w-5 h-5" />
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </section>

      {/* Change PIN */}
      <section className="glass-card p-6">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
          <Lock className="w-5 h-5" />
          Change PIN
        </h2>

        <form onSubmit={handleChangePin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Current PIN
            </label>
            <div className="relative">
              <input
                type={showPins.current ? 'text' : 'password'}
                value={pinForm.currentPin}
                onChange={(e) => setPinForm(f => ({ ...f, currentPin: e.target.value }))}
                className="input-base pr-12"
                placeholder="Enter current PIN"
                required
              />
              <button
                type="button"
                onClick={() => setShowPins(s => ({ ...s, current: !s.current }))}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPins.current ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              New PIN
            </label>
            <div className="relative">
              <input
                type={showPins.new ? 'text' : 'password'}
                value={pinForm.newPin}
                onChange={(e) => setPinForm(f => ({ ...f, newPin: e.target.value }))}
                className="input-base pr-12"
                placeholder="Enter new PIN (4-6 digits)"
                required
                pattern="\d{4,6}"
              />
              <button
                type="button"
                onClick={() => setShowPins(s => ({ ...s, new: !s.new }))}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPins.new ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Confirm New PIN
            </label>
            <div className="relative">
              <input
                type={showPins.confirm ? 'text' : 'password'}
                value={pinForm.confirmPin}
                onChange={(e) => setPinForm(f => ({ ...f, confirmPin: e.target.value }))}
                className="input-base pr-12"
                placeholder="Confirm new PIN"
                required
              />
              <button
                type="button"
                onClick={() => setShowPins(s => ({ ...s, confirm: !s.confirm }))}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPins.confirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isChangingPin}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            <Shield className="w-5 h-5" />
            {isChangingPin ? 'Changing...' : 'Change PIN'}
          </button>
        </form>
      </section>

      {/* Info */}
      <section className="glass-card p-6">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
          About
        </h2>
        <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <p><strong>Byline Credentials</strong> v1.0.0</p>
          <p>Secure credentials and infrastructure management platform.</p>
          <div className="pt-4 border-t border-slate-200 dark:border-dark-700 mt-4">
            <p className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-500" />
              AES-256 Encryption
            </p>
            <p className="flex items-center gap-2 mt-1">
              <Lock className="w-4 h-4 text-primary-500" />
              PIN secured with bcrypt
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Settings;

