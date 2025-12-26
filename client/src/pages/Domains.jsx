import { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Globe,
  Edit2,
  Trash2,
  ExternalLink,
  Calendar,
  RefreshCw,
  Shield,
  Eye,
  EyeOff,
  Key,
  ChevronDown,
  ChevronUp,
  Server,
  Copy,
} from 'lucide-react';
import { domainsApi, hostingApi } from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { PageLoader } from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const Domains = () => {
  const [domains, setDomains] = useState([]);
  const [hostings, setHostings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [editingDomain, setEditingDomain] = useState(null);

  useEffect(() => {
    fetchData();
  }, [search]);

  const fetchData = async () => {
    try {
      const [domainsRes, hostingsRes] = await Promise.all([
        domainsApi.getAll({ search }),
        hostingApi.getAll({}),
      ]);
      setDomains(domainsRes.data.data);
      setHostings(hostingsRes.data.data);
    } catch (error) {
      toast.error('Failed to fetch domains');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    
    try {
      await domainsApi.delete(deleteConfirm);
      setDomains(prev => prev.filter(d => d.id !== deleteConfirm));
      toast.success('Domain deleted');
    } catch (error) {
      toast.error('Failed to delete domain');
    } finally {
      setDeleteConfirm(null);
    }
  };

  const handleSave = async (data) => {
    try {
      if (editingDomain) {
        await domainsApi.update(editingDomain.id, data);
        toast.success('Domain updated');
      } else {
        await domainsApi.create(data);
        toast.success('Domain created');
      }
      fetchData();
      setModalOpen(false);
      setEditingDomain(null);
    } catch (error) {
      toast.error('Failed to save domain');
    }
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            Domain Manager
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Manage your domains and DNS settings
          </p>
        </div>
        <button
          onClick={() => { setEditingDomain(null); setModalOpen(true); }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Domain
        </button>
      </div>

      {/* Search */}
      <div className="glass-card p-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search domains..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-base pl-12"
          />
        </div>
      </div>

      {/* Domains List */}
      {domains.length === 0 ? (
        <EmptyState
          icon={Globe}
          title="No domains yet"
          description="Add your first domain to get started."
          action={() => setModalOpen(true)}
          actionLabel="Add Domain"
        />
      ) : (
        <div className="grid gap-4">
          {domains.map((domain) => (
            <DomainCard
              key={domain.id}
              domain={domain}
              onEdit={() => { setEditingDomain(domain); setModalOpen(true); }}
              onDelete={() => setDeleteConfirm(domain.id)}
            />
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <DomainModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingDomain(null); }}
        onSave={handleSave}
        domain={editingDomain}
        hostings={hostings}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDelete}
        title="Delete Domain"
        message="Are you sure you want to delete this domain? This action cannot be undone."
        confirmText="Delete"
      />
    </div>
  );
};

const DomainCard = ({ domain, onEdit, onDelete }) => {
  const [expanded, setExpanded] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [passwords, setPasswords] = useState({});
  const [loadingPassword, setLoadingPassword] = useState({});

  const statusColors = {
    Active: 'badge-success',
    Expired: 'badge-danger',
    Pending: 'badge-warning',
    Transferring: 'badge-info',
    Suspended: 'badge-danger',
  };

  const daysUntilExpiry = domain.expiry_date
    ? Math.ceil((new Date(domain.expiry_date) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  const hasCredentials = domain.registrar_username || domain.dns_username;

  const handleShowPassword = async (type) => {
    const key = `${domain.id}-${type}`;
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
      const response = await domainsApi.getPassword(domain.id, type);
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
    const key = `${domain.id}-${type}`;
    try {
      let password = passwords[key];
      if (!password) {
        const response = await domainsApi.getPassword(domain.id, type);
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

  const handleCopyUsername = async (username) => {
    if (username) {
      await navigator.clipboard.writeText(username);
      toast.success('Username copied!');
    }
  };

  return (
    <div className="glass-card hover:shadow-xl transition-shadow">
      {/* Clickable Header */}
      <div 
        className="p-5 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          {/* Icon and Main Info */}
          <div className="flex items-start gap-4 flex-1">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center flex-shrink-0">
              <Globe className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-slate-900 dark:text-white truncate">
                  {domain.domain_name}
                </h3>
                {domain.auto_renew && (
                  <RefreshCw className="w-4 h-4 text-emerald-500" title="Auto-renew enabled" />
                )}
                {domain.privacy_protection && (
                  <Shield className="w-4 h-4 text-primary-500" title="Privacy protection" />
                )}
                {hasCredentials && (
                  <Key className="w-4 h-4 text-amber-500" title="Has credentials" />
                )}
                {expanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                {domain.registrar && (
                  <span>Registrar: {domain.registrar}</span>
              )}
              {domain.dns_provider && (
                <span>• DNS: {domain.dns_provider}</span>
              )}
            </div>
          </div>
        </div>

        {/* Status and Expiry */}
        <div className="flex items-center gap-4">
          <span className={`badge ${statusColors[domain.status] || 'badge-neutral'}`}>
            {domain.status}
          </span>
          
          {domain.expiry_date && (
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span className={`font-medium ${
                daysUntilExpiry <= 30 ? 'text-amber-500' : 'text-slate-600 dark:text-slate-400'
              }`}>
                {new Date(domain.expiry_date).toLocaleDateString()}
                {daysUntilExpiry !== null && daysUntilExpiry <= 30 && (
                  <span className="ml-1">({daysUntilExpiry}d)</span>
                )}
              </span>
            </div>
          )}
        </div>

        {/* Linked Server */}
        {domain.linkedServer && (
          <div className="text-sm text-slate-600 dark:text-slate-400">
            <span className="font-medium">Server:</span> {domain.linkedServer.hosting_provider}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <a
            href={`https://${domain.domain_name}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-icon"
            title="Visit Domain"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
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
      </div>

      {/* Expanded Credentials Section */}
      {expanded && (
        <div className="px-5 pb-5 border-t border-slate-100 dark:border-dark-700">
          <div className="grid md:grid-cols-2 gap-4 pt-4">
            {/* Registrar Credentials */}
            {domain.registrar_username && (
              <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800">
                <h4 className="text-xs font-semibold text-sky-700 dark:text-sky-300 mb-2 flex items-center gap-2">
                  <Globe className="w-3 h-3" />
                  Registrar Login
                </h4>
                {domain.registrar_url && (
                  <a
                    href={domain.registrar_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-sky-600 dark:text-sky-400 hover:underline mb-2 block truncate"
                  >
                    {domain.registrar_url}
                  </a>
                )}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs px-2 py-1 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex-1 truncate">
                      {domain.registrar_username}
                    </span>
                    <button
                      onClick={() => handleCopyUsername(domain.registrar_username)}
                      className="p-1.5 rounded hover:bg-sky-100 dark:hover:bg-sky-800/50"
                      title="Copy username"
                    >
                      <Copy className="w-3.5 h-3.5 text-sky-600" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-mono text-xs px-2 py-1 rounded flex-1 truncate border ${
                      visiblePasswords[`${domain.id}-registrar`]
                        ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : 'bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                    }`}>
                      {visiblePasswords[`${domain.id}-registrar`]
                        ? (passwords[`${domain.id}-registrar`] || 'No password')
                        : '••••••••'}
                    </span>
                    <button
                      onClick={() => handleShowPassword('registrar')}
                      disabled={loadingPassword[`${domain.id}-registrar`]}
                      className="p-1.5 rounded hover:bg-sky-100 dark:hover:bg-sky-800/50"
                      title={visiblePasswords[`${domain.id}-registrar`] ? 'Hide' : 'Show'}
                    >
                      {visiblePasswords[`${domain.id}-registrar`] ? (
                        <EyeOff className="w-3.5 h-3.5 text-sky-600" />
                      ) : (
                        <Eye className="w-3.5 h-3.5 text-sky-600" />
                      )}
                    </button>
                    <button
                      onClick={() => handleCopyPassword('registrar')}
                      className="p-1.5 rounded hover:bg-sky-100 dark:hover:bg-sky-800/50"
                      title="Copy password"
                    >
                      <Copy className="w-3.5 h-3.5 text-sky-600" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* DNS Provider Credentials */}
            {domain.dns_username && (
              <div className="p-3 rounded-lg bg-violet-50 dark:bg-violet-900/20 border border-violet-200 dark:border-violet-800">
                <h4 className="text-xs font-semibold text-violet-700 dark:text-violet-300 mb-2 flex items-center gap-2">
                  <Server className="w-3 h-3" />
                  DNS Provider Login
                </h4>
                {domain.dns_login_url && (
                  <a
                    href={domain.dns_login_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-violet-600 dark:text-violet-400 hover:underline mb-2 block truncate"
                  >
                    {domain.dns_login_url}
                  </a>
                )}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs px-2 py-1 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex-1 truncate">
                      {domain.dns_username}
                    </span>
                    <button
                      onClick={() => handleCopyUsername(domain.dns_username)}
                      className="p-1.5 rounded hover:bg-violet-100 dark:hover:bg-violet-800/50"
                      title="Copy username"
                    >
                      <Copy className="w-3.5 h-3.5 text-violet-600" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-mono text-xs px-2 py-1 rounded flex-1 truncate border ${
                      visiblePasswords[`${domain.id}-dns`]
                        ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : 'bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                    }`}>
                      {visiblePasswords[`${domain.id}-dns`]
                        ? (passwords[`${domain.id}-dns`] || 'No password')
                        : '••••••••'}
                    </span>
                    <button
                      onClick={() => handleShowPassword('dns')}
                      disabled={loadingPassword[`${domain.id}-dns`]}
                      className="p-1.5 rounded hover:bg-violet-100 dark:hover:bg-violet-800/50"
                      title={visiblePasswords[`${domain.id}-dns`] ? 'Hide' : 'Show'}
                    >
                      {visiblePasswords[`${domain.id}-dns`] ? (
                        <EyeOff className="w-3.5 h-3.5 text-violet-600" />
                      ) : (
                        <Eye className="w-3.5 h-3.5 text-violet-600" />
                      )}
                    </button>
                    <button
                      onClick={() => handleCopyPassword('dns')}
                      className="p-1.5 rounded hover:bg-violet-100 dark:hover:bg-violet-800/50"
                      title="Copy password"
                    >
                      <Copy className="w-3.5 h-3.5 text-violet-600" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* No Credentials Message */}
          {!hasCredentials && (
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

          {/* Nameservers */}
          {domain.nameservers?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-dark-700">
              <span className="text-sm text-slate-500">NS:</span>
              {domain.nameservers.map((ns, i) => (
                <span key={i} className="px-2 py-1 text-xs rounded-md bg-slate-100 dark:bg-dark-700 text-slate-600 dark:text-slate-400 font-mono">
                  {ns}
                </span>
              ))}
            </div>
          )}

          {/* Notes */}
          {domain.notes && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-dark-700">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                <strong>Notes:</strong> {domain.notes}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const DomainModal = ({ isOpen, onClose, onSave, domain, hostings }) => {
  const [formData, setFormData] = useState({
    domain_name: '',
    registrar: '',
    registrar_url: '',
    registrar_username: '',
    registrar_password: '',
    registration_date: '',
    expiry_date: '',
    auto_renew: false,
    dns_provider: '',
    dns_login_url: '',
    dns_username: '',
    dns_password: '',
    nameservers: [],
    linked_server_id: '',
    status: 'Active',
    privacy_protection: false,
    yearly_cost: '',
    currency: 'USD',
    notes: '',
  });
  const [nsInput, setNsInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCredentials, setShowCredentials] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState({});

  useEffect(() => {
    if (domain) {
      setFormData({
        domain_name: domain.domain_name || '',
        registrar: domain.registrar || '',
        registrar_url: domain.registrar_url || '',
        registrar_username: domain.registrar_username || '',
        registrar_password: '', // Don't prefill
        registration_date: domain.registration_date || '',
        expiry_date: domain.expiry_date || '',
        auto_renew: domain.auto_renew || false,
        dns_provider: domain.dns_provider || '',
        dns_login_url: domain.dns_login_url || '',
        dns_username: domain.dns_username || '',
        dns_password: '', // Don't prefill
        nameservers: domain.nameservers || [],
        linked_server_id: domain.linked_server_id || '',
        status: domain.status || 'Active',
        privacy_protection: domain.privacy_protection || false,
        yearly_cost: domain.yearly_cost || '',
        currency: domain.currency || 'USD',
        notes: domain.notes || '',
      });
    } else {
      setFormData({
        domain_name: '',
        registrar: '',
        registrar_url: '',
        registrar_username: '',
        registrar_password: '',
        registration_date: '',
        expiry_date: '',
        auto_renew: false,
        dns_provider: '',
        dns_login_url: '',
        dns_username: '',
        dns_password: '',
        nameservers: [],
        linked_server_id: '',
        status: 'Active',
        privacy_protection: false,
        yearly_cost: '',
        currency: 'USD',
        notes: '',
      });
    }
    setNsInput('');
    setShowCredentials(false);
    setVisiblePasswords({});
  }, [domain, isOpen]);

  const togglePasswordVisibility = (field) => {
    setVisiblePasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    await onSave(formData);
    setIsSubmitting(false);
  };

  const addNameserver = () => {
    const ns = nsInput.trim().toLowerCase();
    if (ns && !formData.nameservers.includes(ns)) {
      setFormData(f => ({ ...f, nameservers: [...f.nameservers, ns] }));
    }
    setNsInput('');
  };

  const removeNameserver = (ns) => {
    setFormData(f => ({ ...f, nameservers: f.nameservers.filter(n => n !== ns) }));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={domain ? 'Edit Domain' : 'Add Domain'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Domain Name *
            </label>
            <input
              type="text"
              required
              value={formData.domain_name}
              onChange={(e) => setFormData(f => ({ ...f, domain_name: e.target.value }))}
              className="input-base"
              placeholder="example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Registrar
            </label>
            <input
              type="text"
              value={formData.registrar}
              onChange={(e) => setFormData(f => ({ ...f, registrar: e.target.value }))}
              className="input-base"
              placeholder="e.g., GoDaddy, Namecheap"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Registration Date
            </label>
            <input
              type="date"
              value={formData.registration_date}
              onChange={(e) => setFormData(f => ({ ...f, registration_date: e.target.value }))}
              className="input-base"
            />
          </div>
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
              Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData(f => ({ ...f, status: e.target.value }))}
              className="input-base"
            >
              <option value="Active">Active</option>
              <option value="Expired">Expired</option>
              <option value="Pending">Pending</option>
              <option value="Transferring">Transferring</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              DNS Provider
            </label>
            <input
              type="text"
              value={formData.dns_provider}
              onChange={(e) => setFormData(f => ({ ...f, dns_provider: e.target.value }))}
              className="input-base"
              placeholder="e.g., Cloudflare"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Linked Server
            </label>
            <select
              value={formData.linked_server_id}
              onChange={(e) => setFormData(f => ({ ...f, linked_server_id: e.target.value }))}
              className="input-base"
            >
              <option value="">Select server...</option>
              {hostings.map(h => (
                <option key={h.id} value={h.id}>
                  {h.hosting_provider} - {h.server_name || h.server_url_or_ip}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Nameservers
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={nsInput}
              onChange={(e) => setNsInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addNameserver())}
              className="input-base flex-1"
              placeholder="ns1.example.com"
            />
            <button type="button" onClick={addNameserver} className="btn-secondary">
              Add
            </button>
          </div>
          {formData.nameservers.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {formData.nameservers.map((ns, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 px-2 py-1 text-sm rounded-lg bg-slate-100 dark:bg-dark-700 text-slate-600 dark:text-slate-400 font-mono"
                >
                  {ns}
                  <button
                    type="button"
                    onClick={() => removeNameserver(ns)}
                    className="hover:text-slate-900 dark:hover:text-white"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Yearly Cost
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.01"
                value={formData.yearly_cost}
                onChange={(e) => setFormData(f => ({ ...f, yearly_cost: e.target.value }))}
                className="input-base flex-1"
                placeholder="15.99"
              />
              <select
                value={formData.currency}
                onChange={(e) => setFormData(f => ({ ...f, currency: e.target.value }))}
                className="input-base w-24"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="INR">INR</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col justify-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.auto_renew}
                onChange={(e) => setFormData(f => ({ ...f, auto_renew: e.target.checked }))}
                className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
              />
              <span className="text-sm text-slate-700 dark:text-slate-300">Auto-renew</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.privacy_protection}
                onChange={(e) => setFormData(f => ({ ...f, privacy_protection: e.target.checked }))}
                className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
              />
              <span className="text-sm text-slate-700 dark:text-slate-300">Privacy protection</span>
            </label>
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
            Login Credentials {domain ? '(leave blank to keep current)' : ''}
            {showCredentials ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {showCredentials && (
            <div className="mt-4 space-y-4 p-4 rounded-lg bg-slate-50 dark:bg-dark-700/50">
              {/* Registrar Login */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-2">
                  <Globe className="w-3 h-3" /> Registrar Login
                </h4>
                <input
                  type="url"
                  value={formData.registrar_url}
                  onChange={(e) => setFormData(f => ({ ...f, registrar_url: e.target.value }))}
                  className="input-base text-sm"
                  placeholder="Login URL (e.g., https://godaddy.com/login)"
                />
                <div className="grid md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={formData.registrar_username}
                    onChange={(e) => setFormData(f => ({ ...f, registrar_username: e.target.value }))}
                    className="input-base text-sm"
                    placeholder="Username / Email"
                  />
                  <div className="relative">
                    <input
                      type={visiblePasswords.registrar ? 'text' : 'password'}
                      value={formData.registrar_password}
                      onChange={(e) => setFormData(f => ({ ...f, registrar_password: e.target.value }))}
                      className="input-base text-sm pr-10"
                      placeholder="Password"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('registrar')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-200 dark:hover:bg-dark-600"
                    >
                      {visiblePasswords.registrar ? <EyeOff className="w-4 h-4 text-slate-500" /> : <Eye className="w-4 h-4 text-slate-500" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* DNS Provider Login (if different from registrar) */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-2">
                  <Server className="w-3 h-3" /> DNS Provider Login (if different)
                </h4>
                <input
                  type="url"
                  value={formData.dns_login_url}
                  onChange={(e) => setFormData(f => ({ ...f, dns_login_url: e.target.value }))}
                  className="input-base text-sm"
                  placeholder="DNS Login URL (e.g., https://cloudflare.com/login)"
                />
                <div className="grid md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={formData.dns_username}
                    onChange={(e) => setFormData(f => ({ ...f, dns_username: e.target.value }))}
                    className="input-base text-sm"
                    placeholder="DNS Username / Email"
                  />
                  <div className="relative">
                    <input
                      type={visiblePasswords.dns ? 'text' : 'password'}
                      value={formData.dns_password}
                      onChange={(e) => setFormData(f => ({ ...f, dns_password: e.target.value }))}
                      className="input-base text-sm pr-10"
                      placeholder="DNS Password"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('dns')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-200 dark:hover:bg-dark-600"
                    >
                      {visiblePasswords.dns ? <EyeOff className="w-4 h-4 text-slate-500" /> : <Eye className="w-4 h-4 text-slate-500" />}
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
            {isSubmitting ? 'Saving...' : domain ? 'Update' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default Domains;

