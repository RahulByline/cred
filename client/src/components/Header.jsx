import { Menu, Moon, Sun, LogOut, Bell } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';

const Header = ({ onMenuClick }) => {
  const { isDark, toggleTheme } = useTheme();
  const { logout } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    logout();
    setShowLogoutConfirm(false);
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-dark-850/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-dark-700/50">
        <div className="flex items-center justify-between h-16 px-4 md:px-6 lg:px-8">
          {/* Left side */}
          <div className="flex items-center gap-4">
            <button
              onClick={onMenuClick}
              className="lg:hidden btn-icon"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Notifications placeholder */}
            <button className="btn-icon relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-accent-rose rounded-full"></span>
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="btn-icon"
              aria-label="Toggle theme"
            >
              {isDark ? (
                <Sun className="w-5 h-5 text-amber-400" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="btn-icon text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Logout confirmation modal */}
      {showLogoutConfirm && (
        <div className="modal-overlay" onClick={() => setShowLogoutConfirm(false)}>
          <div
            className="glass-card p-6 w-full max-w-sm animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
              Confirm Logout
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Are you sure you want to logout? You will need to enter your PIN again.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={confirmLogout}
                className="btn-danger flex-1"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;








