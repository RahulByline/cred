import { useState, useRef, useEffect } from 'react';
import { Shield, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

const Login = () => {
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [attemptsRemaining, setAttemptsRemaining] = useState(null);
  const inputRefs = useRef([]);
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newPin = [...pin];
    newPin[index] = value.slice(-1);
    setPin(newPin);
    setError('');

    // Move to next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits entered
    if (index === 5 && value) {
      const fullPin = newPin.join('');
      if (fullPin.length === 6) {
        handleSubmit(fullPin);
      }
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    
    if (pastedData.length >= 4) {
      const newPin = [...pin];
      for (let i = 0; i < 6; i++) {
        newPin[i] = pastedData[i] || '';
      }
      setPin(newPin);
      
      if (pastedData.length === 6) {
        handleSubmit(pastedData);
      } else {
        inputRefs.current[pastedData.length]?.focus();
      }
    }
  };

  const handleSubmit = async (pinValue) => {
    const pinToSubmit = pinValue || pin.join('');
    
    if (pinToSubmit.length < 4) {
      setError('PIN must be at least 4 digits');
      return;
    }

    setIsLoading(true);
    setError('');

    const result = await login(pinToSubmit);

    if (!result.success) {
      setError(result.message);
      if (result.attemptsRemaining !== undefined) {
        setAttemptsRemaining(result.attemptsRemaining);
      }
      setPin(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-primary-900">
      {/* Background pattern */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -right-1/2 w-full h-full bg-gradient-to-br from-primary-500/20 to-transparent rounded-full blur-3xl" />
        <div className="absolute -bottom-1/2 -left-1/2 w-full h-full bg-gradient-to-tr from-accent-cyan/20 to-transparent rounded-full blur-3xl" />
      </div>

      {/* Grid pattern overlay */}
      <div 
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)`,
          backgroundSize: '50px 50px'
        }}
      />

      <div className="w-full max-w-md relative z-10">
        {/* Logo and title */}
        <div className="text-center mb-8 animate-slide-down">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-cyan shadow-2xl shadow-primary-500/40 mb-6">
            <Shield className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            Byline Credentials
          </h1>
          <p className="text-slate-400">
            Secure vault for your infrastructure
          </p>
        </div>

        {/* Login card */}
        <div className="bg-white/10 dark:bg-dark-800/50 backdrop-blur-xl rounded-3xl border border-white/20 dark:border-dark-700/50 p-8 shadow-2xl animate-slide-up">
          <div className="flex items-center justify-center gap-2 mb-8">
            <Lock className="w-5 h-5 text-primary-400" />
            <span className="text-sm font-medium text-slate-300">
              Enter your 6-digit PIN
            </span>
          </div>

          {/* PIN inputs */}
          <div className="flex justify-center gap-3 mb-6" onPaste={handlePaste}>
            {pin.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                disabled={isLoading}
                className="w-12 h-14 md:w-14 md:h-16 text-center text-2xl font-bold bg-white/10 dark:bg-dark-700/50 border-2 border-white/20 dark:border-dark-600 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all disabled:opacity-50"
              />
            ))}
          </div>

          {/* Show/Hide PIN toggle */}
          <button
            type="button"
            onClick={() => setShowPin(!showPin)}
            className="flex items-center justify-center gap-2 mx-auto text-sm text-slate-400 hover:text-white transition-colors mb-6"
          >
            {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showPin ? 'Hide PIN' : 'Show PIN'}
          </button>

          {/* Error message */}
          {error && (
            <div className="bg-rose-500/20 border border-rose-500/30 rounded-xl p-4 mb-6 animate-shake">
              <p className="text-rose-300 text-sm text-center">{error}</p>
              {attemptsRemaining !== null && attemptsRemaining > 0 && (
                <p className="text-rose-400/70 text-xs text-center mt-1">
                  {attemptsRemaining} attempts remaining
                </p>
              )}
            </div>
          )}

          {/* Submit button */}
          <button
            onClick={() => handleSubmit()}
            disabled={isLoading || pin.join('').length < 4}
            className="w-full py-4 bg-gradient-to-r from-primary-500 to-accent-cyan hover:from-primary-600 hover:to-accent-teal text-white font-semibold rounded-xl shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <Lock className="w-5 h-5" />
                Unlock Vault
              </>
            )}
          </button>

          {/* First time notice */}
          <p className="text-center text-slate-500 text-xs mt-6">
            First time? Enter a new 6-digit PIN to create your account.
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-slate-600 text-xs mt-8">
          Protected with AES-256 encryption • JWT secured
        </p>
      </div>

      {/* Add shake animation */}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
          20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }
      `}</style>
    </div>
  );
};

export default Login;








