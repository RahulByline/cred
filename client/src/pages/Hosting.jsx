import { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Server,
  Edit2,
  Trash2,
  ExternalLink,
  HardDrive,
  Wifi,
  Calendar,
  DollarSign,
  Eye,
  EyeOff,
  Copy,
  Key,
  Database,
  Terminal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { hostingApi } from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { PageLoader } from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const Hosting = () => {
  const [hostings, setHostings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [editingHost, setEditingHost] = useState(null);

  useEffect(() => {
    fetchHostings();
  }, [search]);

  const fetchHostings = async () => {
    try {
      const response = await hostingApi.getAll({ search });
      setHostings(response.data.data);
    } catch (error) {
      toast.error('Failed to fetch hosting entries');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    
    try {
      await hostingApi.delete(deleteConfirm);
      setHostings(prev => prev.filter(h => h.id !== deleteConfirm));
      toast.success('Hosting entry deleted');
    } catch (error) {
      toast.error('Failed to delete hosting entry');
    } finally {
      setDeleteConfirm(null);
    }
  };

  const handleSave = async (data) => {
    try {
      if (editingHost) {
        await hostingApi.update(editingHost.id, data);
        toast.success('Hosting entry updated');
      } else {
        await hostingApi.create(data);
        toast.success('Hosting entry created');
      }
      fetchHostings();
      setModalOpen(false);
      setEditingHost(null);
    } catch (error) {
      toast.error('Failed to save hosting entry');
    }
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            Hosting Manager
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Manage your servers and hosting accounts
          </p>
        </div>
        <button
          onClick={() => { setEditingHost(null); setModalOpen(true); }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Hosting
        </button>
      </div>

      {/* Search */}
      <div className="glass-card p-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search hosting..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-base pl-12"
          />
        </div>
      </div>

      {/* Hosting List */}
      {hostings.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No hosting entries yet"
          description="Add your first server or hosting account to get started."
          action={() => setModalOpen(true)}
          actionLabel="Add Hosting"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {hostings.map((host) => (
            <HostingCard
              key={host.id}
              hosting={host}
              onEdit={() => { setEditingHost(host); setModalOpen(true); }}
              onDelete={() => setDeleteConfirm(host.id)}
            />
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <HostingModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingHost(null); }}
        onSave={handleSave}
        hosting={editingHost}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDelete}
        title="Delete Hosting Entry"
        message="Are you sure you want to delete this hosting entry? This action cannot be undone."
        confirmText="Delete"
      />
    </div>
  );
};

const HostingCard = ({ hosting, onEdit, onDelete }) => {
  const [expanded, setExpanded] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [passwords, setPasswords] = useState({});
  const [loadingPassword, setLoadingPassword] = useState({});

  const statusColors = {
    Active: 'badge-success',
    Inactive: 'badge-neutral',
    Expired: 'badge-danger',
    Pending: 'badge-warning',
  };

  const usagePercent = hosting.usage_percentage || 0;
  const usageColor = usagePercent > 80 ? 'bg-rose-500' : usagePercent > 60 ? 'bg-amber-500' : 'bg-emerald-500';

  const daysUntilExpiry = hosting.expiry_date
    ? Math.ceil((new Date(hosting.expiry_date) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  const hasCredentials = hosting.login_username || hosting.ssh_username || hosting.ftp_username || hosting.database_username;

  const handleShowPassword = async (type) => {
    const key = `${hosting.id}-${type}`;
    if (visiblePasswords[key]) {
      setVisiblePasswords(prev => ({ ...prev, [key]: false }));
      return;
    }

    if (passwords[key]) {
      setVisiblePasswords(prev => ({ ...prev, [key]: true }));
      setTimeout(() => setVisiblePasswords(prev => ({ ...prev, [key]: false })), 30000);
      return;
    }

    try {
      setLoadingPassword(prev => ({ ...prev, [key]: true }));
      const response = await hostingApi.getPassword(hosting.id, type);
      setPasswords(prev => ({ ...prev, [key]: response.data.data.password }));
      setVisiblePasswords(prev => ({ ...prev, [key]: true }));
      setTimeout(() => setVisiblePasswords(prev => ({ ...prev, [key]: false })), 30000);
    } catch (error) {
      toast.error('Failed to fetch password');
    } finally {
      setLoadingPassword(prev => ({ ...prev, [key]: false }));
    }
  };

  const handleCopyPassword = async (type) => {
    const key = `${hosting.id}-${type}`;
    try {
      let password = passwords[key];
      if (!password) {
        const response = await hostingApi.getPassword(hosting.id, type);
        password = response.data.data.password;
        setPasswords(prev => ({ ...prev, [key]: password }));
      }
      if (password) {
        await navigator.clipboard.writeText(password);
        toast.success('Password copied!');
      } else {
        toast.error('No password to copy');
      }
    } catch (error) {
      toast.error('Failed to copy password');
    }
  };

  const handleCopyText = async (text) => {
    if (text) {
      await navigator.clipboard.writeText(text);
      toast.success('Copied to clipboard!');
    }
  };

  const CredentialRow = ({ label, icon: Icon, username, passwordType, color }) => {
    const pwKey = `${hosting.id}-${passwordType}`;
    return (
      <div className={`p-3 rounded-lg bg-${color}-50 dark:bg-${color}-900/20 border border-${color}-200 dark:border-${color}-800`}>
        <h4 className={`text-xs font-semibold text-${color}-700 dark:text-${color}-300 mb-2 flex items-center gap-2`}>
          <Icon className="w-3 h-3" />
          {label}
        </h4>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs px-2 py-1 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex-1 truncate">
              {username}
            </span>
            <button
              onClick={() => handleCopyText(username)}
              className={`p-1.5 rounded hover:bg-${color}-100 dark:hover:bg-${color}-800/50`}
              title="Copy username"
            >
              <Copy className={`w-3.5 h-3.5 text-${color}-600`} />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className={`font-mono text-xs px-2 py-1 rounded flex-1 truncate border ${
              visiblePasswords[pwKey]
                ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
            }`}>
              {visiblePasswords[pwKey] ? (passwords[pwKey] || 'No password') : '••••••••'}
            </span>
            <button
              onClick={() => handleShowPassword(passwordType)}
              disabled={loadingPassword[pwKey]}
              className={`p-1.5 rounded hover:bg-${color}-100 dark:hover:bg-${color}-800/50`}
              title={visiblePasswords[pwKey] ? 'Hide' : 'Show'}
            >
              {visiblePasswords[pwKey] ? (
                <EyeOff className={`w-3.5 h-3.5 text-${color}-600`} />
              ) : (
                <Eye className={`w-3.5 h-3.5 text-${color}-600`} />
              )}
            </button>
            <button
              onClick={() => handleCopyPassword(passwordType)}
              className={`p-1.5 rounded hover:bg-${color}-100 dark:hover:bg-${color}-800/50`}
              title="Copy password"
            >
              <Copy className={`w-3.5 h-3.5 text-${color}-600`} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="glass-card hover:shadow-xl transition-shadow">
      {/* Clickable Header */}
      <div 
        className="p-5 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <Server className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {hosting.hosting_provider}
                </h3>
                {hasCredentials && (
                  <Key className="w-4 h-4 text-amber-500" title="Has credentials" />
                )}
                {expanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {hosting.server_name || 'Unnamed Server'}
              </p>
            </div>
          </div>
          <span className={`badge ${statusColors[hosting.status] || 'badge-neutral'}`}>
            {hosting.status}
          </span>
        </div>

        {/* Server Info */}
        <div className="space-y-3 mb-4">
        {hosting.server_url_or_ip && (
          <div className="flex items-center gap-2 text-sm">
            <Wifi className="w-4 h-4 text-slate-400" />
            <span className="text-slate-600 dark:text-slate-400 font-mono truncate">
              {hosting.server_url_or_ip}
            </span>
          </div>
        )}

        {/* Storage Usage */}
        {hosting.total_space_gb && (
          <div>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <HardDrive className="w-4 h-4" />
                Storage
              </span>
              <span className="text-slate-900 dark:text-white font-medium">
                {hosting.used_space_gb || 0} / {hosting.total_space_gb} GB
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-dark-700 rounded-full overflow-hidden">
              <div
                className={`h-full ${usageColor} transition-all`}
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Expiry */}
        {hosting.expiry_date && (
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <Calendar className="w-4 h-4" />
              Expires
            </span>
            <span className={`font-medium ${
              daysUntilExpiry <= 30 ? 'text-amber-500' : 'text-slate-900 dark:text-white'
            }`}>
              {new Date(hosting.expiry_date).toLocaleDateString()}
              {daysUntilExpiry !== null && ` (${daysUntilExpiry}d)`}
            </span>
          </div>
        )}

        {/* Cost */}
        {hosting.monthly_cost && (
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <DollarSign className="w-4 h-4" />
              Monthly
            </span>
            <span className="text-slate-900 dark:text-white font-medium">
              {hosting.currency || '$'} {hosting.monthly_cost}
            </span>
          </div>
        )}
      </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-dark-700" onClick={(e) => e.stopPropagation()}>
          {hosting.login_url && (
            <a
              href={hosting.login_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-icon"
              title="Open Login"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          <button onClick={onEdit} className="btn-icon" title="Edit">
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="btn-icon text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expanded Credentials Section */}
      {expanded && (
        <div className="px-5 pb-5 border-t border-slate-100 dark:border-dark-700">
          {hasCredentials ? (
            <div className="pt-4 grid gap-3">
              {hosting.login_username && (
                <CredentialRow
                  label="Panel Login"
                  icon={ExternalLink}
                  username={hosting.login_username}
                  passwordType="login"
                  color="sky"
                />
              )}
              {hosting.ssh_username && (
                <CredentialRow
                  label={`SSH Access${hosting.ssh_port && hosting.ssh_port !== 22 ? ` (Port ${hosting.ssh_port})` : ''}`}
                  icon={Terminal}
                  username={hosting.ssh_username}
                  passwordType="ssh"
                  color="violet"
                />
              )}
              {hosting.ftp_username && (
                <CredentialRow
                  label="FTP Access"
                  icon={HardDrive}
                  username={hosting.ftp_username}
                  passwordType="ftp"
                  color="amber"
                />
              )}
              {hosting.database_username && (
                <CredentialRow
                  label={`Database${hosting.database_host ? ` (${hosting.database_host})` : ''}`}
                  icon={Database}
                  username={hosting.database_username}
                  passwordType="database"
                  color="emerald"
                />
              )}
            </div>
          ) : (
            <div className="text-center py-6 text-slate-500 dark:text-slate-400">
              <Key className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No credentials stored</p>
              <button
                onClick={(e) => { e.stopPropagation(); onEdit(); }}
                className="mt-2 text-sm text-primary-600 dark:text-primary-400 hover:underline"
              >
                Click to edit and add credentials
              </button>
            </div>
          )}

          {/* Notes */}
          {hosting.notes && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-dark-700">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                <strong>Notes:</strong> {hosting.notes}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const HostingModal = ({ isOpen, onClose, onSave, hosting }) => {
  const [formData, setFormData] = useState({
    hosting_provider: '',
    server_name: '',
    server_url_or_ip: '',
    server_type: 'Cloud',
    total_space_gb: '',
    used_space_gb: '',
    bandwidth: '',
    monthly_cost: '',
    currency: 'USD',
    expiry_date: '',
    status: 'Active',
    login_url: '',
    login_username: '',
    login_password: '',
    ssh_username: '',
    ssh_password: '',
    ssh_port: '22',
    ftp_username: '',
    ftp_password: '',
    database_host: '',
    database_username: '',
    database_password: '',
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCredentials, setShowCredentials] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState({});

  useEffect(() => {
    if (hosting) {
      setFormData({
        hosting_provider: hosting.hosting_provider || '',
        server_name: hosting.server_name || '',
        server_url_or_ip: hosting.server_url_or_ip || '',
        server_type: hosting.server_type || 'Cloud',
        total_space_gb: hosting.total_space_gb || '',
        used_space_gb: hosting.used_space_gb || '',
        bandwidth: hosting.bandwidth || '',
        monthly_cost: hosting.monthly_cost || '',
        currency: hosting.currency || 'USD',
        expiry_date: hosting.expiry_date || '',
        status: hosting.status || 'Active',
        login_url: hosting.login_url || '',
        login_username: hosting.login_username || '',
        login_password: '', // Don't prefill passwords
        ssh_username: hosting.ssh_username || '',
        ssh_password: '',
        ssh_port: hosting.ssh_port || '22',
        ftp_username: hosting.ftp_username || '',
        ftp_password: '',
        database_host: hosting.database_host || '',
        database_username: hosting.database_username || '',
        database_password: '',
        notes: hosting.notes || '',
      });
    } else {
      setFormData({
        hosting_provider: '',
        server_name: '',
        server_url_or_ip: '',
        server_type: 'Cloud',
        total_space_gb: '',
        used_space_gb: '',
        bandwidth: '',
        monthly_cost: '',
        currency: 'USD',
        expiry_date: '',
        status: 'Active',
        login_url: '',
        login_username: '',
        login_password: '',
        ssh_username: '',
        ssh_password: '',
        ssh_port: '22',
        ftp_username: '',
        ftp_password: '',
        database_host: '',
        database_username: '',
        database_password: '',
        notes: '',
      });
    }
    setShowCredentials(false);
    setVisiblePasswords({});
  }, [hosting, isOpen]);

  const togglePasswordVisibility = (field) => {
    setVisiblePasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    await onSave(formData);
    setIsSubmitting(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={hosting ? 'Edit Hosting' : 'Add Hosting'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Hosting Provider *
            </label>
            <input
              type="text"
              required
              value={formData.hosting_provider}
              onChange={(e) => setFormData(f => ({ ...f, hosting_provider: e.target.value }))}
              className="input-base"
              placeholder="e.g., AWS, DigitalOcean"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Server Name
            </label>
            <input
              type="text"
              value={formData.server_name}
              onChange={(e) => setFormData(f => ({ ...f, server_name: e.target.value }))}
              className="input-base"
              placeholder="e.g., Production Server"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Server URL / IP
            </label>
            <input
              type="text"
              value={formData.server_url_or_ip}
              onChange={(e) => setFormData(f => ({ ...f, server_url_or_ip: e.target.value }))}
              className="input-base"
              placeholder="e.g., 192.168.1.1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Server Type
            </label>
            <select
              value={formData.server_type}
              onChange={(e) => setFormData(f => ({ ...f, server_type: e.target.value }))}
              className="input-base"
            >
              <option value="Shared">Shared</option>
              <option value="VPS">VPS</option>
              <option value="Dedicated">Dedicated</option>
              <option value="Cloud">Cloud</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Total Space (GB)
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.total_space_gb}
              onChange={(e) => setFormData(f => ({ ...f, total_space_gb: e.target.value }))}
              className="input-base"
              placeholder="100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Used Space (GB)
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.used_space_gb}
              onChange={(e) => setFormData(f => ({ ...f, used_space_gb: e.target.value }))}
              className="input-base"
              placeholder="45"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Bandwidth
            </label>
            <input
              type="text"
              value={formData.bandwidth}
              onChange={(e) => setFormData(f => ({ ...f, bandwidth: e.target.value }))}
              className="input-base"
              placeholder="e.g., 2TB, Unlimited"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Monthly Cost
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.monthly_cost}
              onChange={(e) => setFormData(f => ({ ...f, monthly_cost: e.target.value }))}
              className="input-base"
              placeholder="50.00"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Currency
            </label>
            <select
              value={formData.currency}
              onChange={(e) => setFormData(f => ({ ...f, currency: e.target.value }))}
              className="input-base"
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="INR">INR</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData(f => ({ ...f, status: e.target.value }))}
              className="input-base"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Expired">Expired</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Expiry Date
            </label>
            <input
              type="date"
              value={formData.expiry_date}
              onChange={(e) => setFormData(f => ({ ...f, expiry_date: e.target.value }))}
              className="input-base"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Login URL
            </label>
            <input
              type="url"
              value={formData.login_url}
              onChange={(e) => setFormData(f => ({ ...f, login_url: e.target.value }))}
              className="input-base"
              placeholder="https://control-panel.example.com"
            />
          </div>
        </div>

        {/* Credentials Section */}
        <div className="border-t border-slate-200 dark:border-dark-600 pt-4">
          <button
            type="button"
            onClick={() => setShowCredentials(!showCredentials)}
            className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400"
          >
            <Key className="w-4 h-4" />
            Credentials {hosting ? '(leave blank to keep current)' : ''}
            {showCredentials ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {showCredentials && (
            <div className="mt-4 space-y-4 p-4 rounded-lg bg-slate-50 dark:bg-dark-700/50">
              {/* Panel Login */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-2">
                  <ExternalLink className="w-3 h-3" /> Panel Login
                </h4>
                <div className="grid md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={formData.login_username}
                    onChange={(e) => setFormData(f => ({ ...f, login_username: e.target.value }))}
                    className="input-base text-sm"
                    placeholder="Username / Email"
                  />
                  <div className="relative">
                    <input
                      type={visiblePasswords.login ? 'text' : 'password'}
                      value={formData.login_password}
                      onChange={(e) => setFormData(f => ({ ...f, login_password: e.target.value }))}
                      className="input-base text-sm pr-10"
                      placeholder="Password"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('login')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-200 dark:hover:bg-dark-600"
                    >
                      {visiblePasswords.login ? <EyeOff className="w-4 h-4 text-slate-500" /> : <Eye className="w-4 h-4 text-slate-500" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* SSH */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-2">
                  <Terminal className="w-3 h-3" /> SSH Access
                </h4>
                <div className="grid md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={formData.ssh_username}
                    onChange={(e) => setFormData(f => ({ ...f, ssh_username: e.target.value }))}
                    className="input-base text-sm"
                    placeholder="SSH Username"
                  />
                  <div className="relative">
                    <input
                      type={visiblePasswords.ssh ? 'text' : 'password'}
                      value={formData.ssh_password}
                      onChange={(e) => setFormData(f => ({ ...f, ssh_password: e.target.value }))}
                      className="input-base text-sm pr-10"
                      placeholder="SSH Password"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('ssh')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-200 dark:hover:bg-dark-600"
                    >
                      {visiblePasswords.ssh ? <EyeOff className="w-4 h-4 text-slate-500" /> : <Eye className="w-4 h-4 text-slate-500" />}
                    </button>
                  </div>
                  <input
                    type="number"
                    value={formData.ssh_port}
                    onChange={(e) => setFormData(f => ({ ...f, ssh_port: e.target.value }))}
                    className="input-base text-sm"
                    placeholder="Port (22)"
                  />
                </div>
              </div>

              {/* FTP */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-2">
                  <HardDrive className="w-3 h-3" /> FTP Access
                </h4>
                <div className="grid md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={formData.ftp_username}
                    onChange={(e) => setFormData(f => ({ ...f, ftp_username: e.target.value }))}
                    className="input-base text-sm"
                    placeholder="FTP Username"
                  />
                  <div className="relative">
                    <input
                      type={visiblePasswords.ftp ? 'text' : 'password'}
                      value={formData.ftp_password}
                      onChange={(e) => setFormData(f => ({ ...f, ftp_password: e.target.value }))}
                      className="input-base text-sm pr-10"
                      placeholder="FTP Password"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('ftp')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-200 dark:hover:bg-dark-600"
                    >
                      {visiblePasswords.ftp ? <EyeOff className="w-4 h-4 text-slate-500" /> : <Eye className="w-4 h-4 text-slate-500" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Database */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-2">
                  <Database className="w-3 h-3" /> Database
                </h4>
                <div className="grid md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={formData.database_host}
                    onChange={(e) => setFormData(f => ({ ...f, database_host: e.target.value }))}
                    className="input-base text-sm"
                    placeholder="Host (localhost)"
                  />
                  <input
                    type="text"
                    value={formData.database_username}
                    onChange={(e) => setFormData(f => ({ ...f, database_username: e.target.value }))}
                    className="input-base text-sm"
                    placeholder="DB Username"
                  />
                  <div className="relative">
                    <input
                      type={visiblePasswords.database ? 'text' : 'password'}
                      value={formData.database_password}
                      onChange={(e) => setFormData(f => ({ ...f, database_password: e.target.value }))}
                      className="input-base text-sm pr-10"
                      placeholder="DB Password"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('database')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-200 dark:hover:bg-dark-600"
                    >
                      {visiblePasswords.database ? <EyeOff className="w-4 h-4 text-slate-500" /> : <Eye className="w-4 h-4 text-slate-500" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Notes
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData(f => ({ ...f, notes: e.target.value }))}
            className="input-base"
            rows={3}
            placeholder="Additional notes..."
          />
        </div>

        <div className="flex gap-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
            {isSubmitting ? 'Saving...' : hosting ? 'Update' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default Hosting;

