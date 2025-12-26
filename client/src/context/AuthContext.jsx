import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState({
    darkMode: true,
    autoLockMinutes: 30,
    clipboardClearSeconds: 30,
  });
  const [lastActivity, setLastActivity] = useState(Date.now());

  const navigate = useNavigate();

  // Check session on mount
  useEffect(() => {
    checkSession();
  }, []);

  // Auto-lock on inactivity
  useEffect(() => {
    if (!isAuthenticated) return;

    const checkInactivity = () => {
      const now = Date.now();
      const inactiveTime = (now - lastActivity) / 1000 / 60; // minutes
      
      if (inactiveTime >= settings.autoLockMinutes) {
        logout(true);
      }
    };

    const interval = setInterval(checkInactivity, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [isAuthenticated, lastActivity, settings.autoLockMinutes]);

  // Track activity
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleActivity = () => {
      setLastActivity(Date.now());
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keypress', handleActivity);
    window.addEventListener('click', handleActivity);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keypress', handleActivity);
      window.removeEventListener('click', handleActivity);
    };
  }, [isAuthenticated]);

  const checkSession = async () => {
    try {
      const response = await api.get('/auth/verify');
      if (response.data.success) {
        setIsAuthenticated(true);
        if (response.data.data?.settings) {
          setSettings(response.data.data.settings);
        }
      }
    } catch (error) {
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (pin) => {
    try {
      const response = await api.post('/auth/login', { pin });
      
      if (response.data.success) {
        setIsAuthenticated(true);
        setLastActivity(Date.now());
        
        if (response.data.data?.settings) {
          setSettings(response.data.data.settings);
        }
        
        if (response.data.data?.isFirstLogin) {
          toast.success('Account created! Welcome to Byline Credentials.');
        } else {
          toast.success('Welcome back!');
        }
        
        navigate('/dashboard');
        return { success: true };
      }
      
      return { 
        success: false, 
        message: response.data.message,
        attemptsRemaining: response.data.attemptsRemaining,
      };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      const attemptsRemaining = error.response?.data?.attemptsRemaining;
      
      return { success: false, message, attemptsRemaining };
    }
  };

  const logout = useCallback(async (auto = false) => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsAuthenticated(false);
      navigate('/login');
      
      if (auto) {
        toast('Session expired due to inactivity', { icon: '🔒' });
      }
    }
  }, [navigate]);

  const updateSettings = async (newSettings) => {
    try {
      const response = await api.put('/auth/settings', newSettings);
      
      if (response.data.success) {
        setSettings(response.data.data.settings);
        toast.success('Settings updated');
        return { success: true };
      }
      
      return { success: false, message: response.data.message };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update settings';
      toast.error(message);
      return { success: false, message };
    }
  };

  const changePin = async (currentPin, newPin) => {
    try {
      const response = await api.put('/auth/change-pin', { currentPin, newPin });
      
      if (response.data.success) {
        toast.success('PIN changed successfully');
        return { success: true };
      }
      
      return { success: false, message: response.data.message };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to change PIN';
      return { success: false, message };
    }
  };

  const value = {
    isAuthenticated,
    isLoading,
    settings,
    login,
    logout,
    updateSettings,
    changePin,
    checkSession,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};








