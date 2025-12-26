import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  KeyRound,
  Server,
  Globe,
  GitBranch,
  Settings,
  X,
  Shield,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Credentials', href: '/credentials', icon: KeyRound },
  { name: 'Hosting', href: '/hosting', icon: Server },
  { name: 'Domains', href: '/domains', icon: Globe },
  { name: 'Mappings', href: '/mappings', icon: GitBranch },
  { name: 'Settings', href: '/settings', icon: Settings },
];

const Sidebar = ({ isOpen, onClose }) => {
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-72 lg:flex-col">
        <div className="flex flex-col flex-grow bg-white dark:bg-dark-850 border-r border-slate-200 dark:border-dark-700 overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-dark-850 border-r border-slate-200 dark:border-dark-700 transform transition-transform duration-300 ease-in-out lg:hidden ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="absolute top-4 right-4">
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-dark-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <SidebarContent onLinkClick={onClose} />
      </aside>
    </>
  );
};

const SidebarContent = ({ onLinkClick }) => {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-slate-100 dark:border-dark-700">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-cyan shadow-lg shadow-primary-500/30">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Byline</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Credentials Manager</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1.5">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            onClick={onLinkClick}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-slate-100 dark:border-dark-700">
        <div className="px-4 py-3 rounded-xl bg-gradient-to-r from-primary-500/10 to-accent-cyan/10 dark:from-primary-500/20 dark:to-accent-cyan/20">
          <p className="text-xs font-medium text-primary-600 dark:text-primary-400">
            Secure Vault
          </p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
            AES-256 Encrypted
          </p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;








