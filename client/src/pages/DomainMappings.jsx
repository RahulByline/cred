import { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  GitBranch,
  Edit2,
  Trash2,
  ExternalLink,
  Shield,
  Cloud,
  ArrowRight,
} from 'lucide-react';
import { domainMappingsApi, domainsApi, hostingApi, credentialsApi } from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { PageLoader } from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const DomainMappings = () => {
  const [mappings, setMappings] = useState([]);
  const [domains, setDomains] = useState([]);
  const [hostings, setHostings] = useState([]);
  const [credentials, setCredentials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [editingMapping, setEditingMapping] = useState(null);

  useEffect(() => {
    fetchData();
  }, [search]);

  const fetchData = async () => {
    try {
      const [mappingsRes, domainsRes, hostingsRes, credsRes] = await Promise.all([
        domainMappingsApi.getAll({ search }),
        domainsApi.getAll({}),
        hostingApi.getAll({}),
        credentialsApi.getAll({}),
      ]);
      setMappings(mappingsRes.data.data);
      setDomains(domainsRes.data.data);
      setHostings(hostingsRes.data.data);
      setCredentials(credsRes.data.data);
    } catch (error) {
      toast.error('Failed to fetch domain mappings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    
    try {
      await domainMappingsApi.delete(deleteConfirm);
      setMappings(prev => prev.filter(m => m.id !== deleteConfirm));
      toast.success('Mapping deleted');
    } catch (error) {
      toast.error('Failed to delete mapping');
    } finally {
      setDeleteConfirm(null);
    }
  };

  const handleSave = async (data) => {
    try {
      if (editingMapping) {
        await domainMappingsApi.update(editingMapping.id, data);
        toast.success('Mapping updated');
      } else {
        await domainMappingsApi.create(data);
        toast.success('Mapping created');
      }
      fetchData();
      setModalOpen(false);
      setEditingMapping(null);
    } catch (error) {
      toast.error('Failed to save mapping');
    }
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            Domain Mappings
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Map applications to domains and servers
          </p>
        </div>
        <button
          onClick={() => { setEditingMapping(null); setModalOpen(true); }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Mapping
        </button>
      </div>

      {/* Search */}
      <div className="glass-card p-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search mappings..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-base pl-12"
          />
        </div>
      </div>

      {/* Mappings List */}
      {mappings.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="No domain mappings yet"
          description="Create mappings to connect applications to domains and servers."
          action={() => setModalOpen(true)}
          actionLabel="Add Mapping"
        />
      ) : (
        <div className="grid gap-4">
          {mappings.map((mapping) => (
            <MappingCard
              key={mapping.id}
              mapping={mapping}
              onEdit={() => { setEditingMapping(mapping); setModalOpen(true); }}
              onDelete={() => setDeleteConfirm(mapping.id)}
            />
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <MappingModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingMapping(null); }}
        onSave={handleSave}
        mapping={editingMapping}
        domains={domains}
        hostings={hostings}
        credentials={credentials}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDelete}
        title="Delete Mapping"
        message="Are you sure you want to delete this domain mapping? This action cannot be undone."
        confirmText="Delete"
      />
    </div>
  );
};

const MappingCard = ({ mapping, onEdit, onDelete }) => {
  const sslColors = {
    Active: 'badge-success',
    Expired: 'badge-danger',
    Pending: 'badge-warning',
    None: 'badge-neutral',
  };

  return (
    <div className="glass-card p-5 hover:shadow-xl transition-shadow">
      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
        {/* Icon and Main Info */}
        <div className="flex items-start gap-4 flex-1">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center flex-shrink-0">
            <GitBranch className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-slate-900 dark:text-white truncate mb-1">
              {mapping.application_name}
            </h3>
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <span className="font-mono truncate">{mapping.primary_domain}</span>
              <ArrowRight className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{mapping.server_pointed_to || 'Not configured'}</span>
            </div>
          </div>
        </div>

        {/* SSL and CDN Status */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Shield className={`w-4 h-4 ${
              mapping.ssl_status === 'Active' ? 'text-emerald-500' : 'text-slate-400'
            }`} />
            <span className={`badge ${sslColors[mapping.ssl_status] || 'badge-neutral'}`}>
              SSL: {mapping.ssl_status}
            </span>
          </div>
          
          {mapping.cdn_enabled && (
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-primary-500" />
              <span className="badge badge-info">{mapping.cdn_provider || 'CDN'}</span>
            </div>
          )}
          
          {mapping.redirection_type !== 'None' && (
            <span className="badge badge-neutral">
              {mapping.redirection_type}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <a
            href={`https://${mapping.primary_domain}`}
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

      {/* Secondary Domains */}
      {mapping.secondary_domains?.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-dark-700">
          <span className="text-sm text-slate-500">Also:</span>
          {mapping.secondary_domains.map((domain, i) => (
            <span key={i} className="px-2 py-1 text-xs rounded-md bg-slate-100 dark:bg-dark-700 text-slate-600 dark:text-slate-400 font-mono">
              {domain}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

const MappingModal = ({ isOpen, onClose, onSave, mapping, domains, hostings, credentials }) => {
  const [formData, setFormData] = useState({
    credential_id: '',
    application_name: '',
    primary_domain_id: '',
    primary_domain: '',
    secondary_domains: [],
    hosting_id: '',
    server_pointed_to: '',
    ssl_status: 'None',
    ssl_provider: '',
    ssl_expiry_date: '',
    redirection_type: 'None',
    cdn_enabled: false,
    cdn_provider: '',
    notes: '',
  });
  const [secondaryInput, setSecondaryInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (mapping) {
      setFormData({
        credential_id: mapping.credential_id || '',
        application_name: mapping.application_name || '',
        primary_domain_id: mapping.primary_domain_id || '',
        primary_domain: mapping.primary_domain || '',
        secondary_domains: mapping.secondary_domains || [],
        hosting_id: mapping.hosting_id || '',
        server_pointed_to: mapping.server_pointed_to || '',
        ssl_status: mapping.ssl_status || 'None',
        ssl_provider: mapping.ssl_provider || '',
        ssl_expiry_date: mapping.ssl_expiry_date || '',
        redirection_type: mapping.redirection_type || 'None',
        cdn_enabled: mapping.cdn_enabled || false,
        cdn_provider: mapping.cdn_provider || '',
        notes: mapping.notes || '',
      });
    } else {
      setFormData({
        credential_id: '',
        application_name: '',
        primary_domain_id: '',
        primary_domain: '',
        secondary_domains: [],
        hosting_id: '',
        server_pointed_to: '',
        ssl_status: 'None',
        ssl_provider: '',
        ssl_expiry_date: '',
        redirection_type: 'None',
        cdn_enabled: false,
        cdn_provider: '',
        notes: '',
      });
    }
    setSecondaryInput('');
  }, [mapping, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    await onSave(formData);
    setIsSubmitting(false);
  };

  const addSecondaryDomain = () => {
    const domain = secondaryInput.trim().toLowerCase();
    if (domain && !formData.secondary_domains.includes(domain)) {
      setFormData(f => ({ ...f, secondary_domains: [...f.secondary_domains, domain] }));
    }
    setSecondaryInput('');
  };

  const removeSecondaryDomain = (domain) => {
    setFormData(f => ({ ...f, secondary_domains: f.secondary_domains.filter(d => d !== domain) }));
  };

  const handleCredentialChange = (id) => {
    const cred = credentials.find(c => c.id === id);
    setFormData(f => ({
      ...f,
      credential_id: id,
      application_name: cred?.application_name || f.application_name,
    }));
  };

  const handleHostingChange = (id) => {
    const host = hostings.find(h => h.id === id);
    setFormData(f => ({
      ...f,
      hosting_id: id,
      server_pointed_to: host?.server_url_or_ip || f.server_pointed_to,
    }));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mapping ? 'Edit Mapping' : 'Add Mapping'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Link to Credential
            </label>
            <select
              value={formData.credential_id}
              onChange={(e) => handleCredentialChange(e.target.value)}
              className="input-base"
            >
              <option value="">Select credential...</option>
              {credentials.map(c => (
                <option key={c.id} value={c.id}>{c.application_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Application Name *
            </label>
            <input
              type="text"
              required
              value={formData.application_name}
              onChange={(e) => setFormData(f => ({ ...f, application_name: e.target.value }))}
              className="input-base"
              placeholder="e.g., Company Website"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Primary Domain *
            </label>
            <input
              type="text"
              required
              value={formData.primary_domain}
              onChange={(e) => setFormData(f => ({ ...f, primary_domain: e.target.value }))}
              className="input-base"
              placeholder="example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Link to Domain Record
            </label>
            <select
              value={formData.primary_domain_id}
              onChange={(e) => setFormData(f => ({ ...f, primary_domain_id: e.target.value }))}
              className="input-base"
            >
              <option value="">Select domain...</option>
              {domains.map(d => (
                <option key={d.id} value={d.id}>{d.domain_name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Secondary Domains
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={secondaryInput}
              onChange={(e) => setSecondaryInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSecondaryDomain())}
              className="input-base flex-1"
              placeholder="www.example.com"
            />
            <button type="button" onClick={addSecondaryDomain} className="btn-secondary">
              Add
            </button>
          </div>
          {formData.secondary_domains.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {formData.secondary_domains.map((domain, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 px-2 py-1 text-sm rounded-lg bg-slate-100 dark:bg-dark-700 text-slate-600 dark:text-slate-400"
                >
                  {domain}
                  <button type="button" onClick={() => removeSecondaryDomain(domain)}>×</button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Link to Hosting
            </label>
            <select
              value={formData.hosting_id}
              onChange={(e) => handleHostingChange(e.target.value)}
              className="input-base"
            >
              <option value="">Select hosting...</option>
              {hostings.map(h => (
                <option key={h.id} value={h.id}>
                  {h.hosting_provider} - {h.server_name || h.server_url_or_ip}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Server Pointed To
            </label>
            <input
              type="text"
              value={formData.server_pointed_to}
              onChange={(e) => setFormData(f => ({ ...f, server_pointed_to: e.target.value }))}
              className="input-base"
              placeholder="IP or hostname"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              SSL Status
            </label>
            <select
              value={formData.ssl_status}
              onChange={(e) => setFormData(f => ({ ...f, ssl_status: e.target.value }))}
              className="input-base"
            >
              <option value="None">None</option>
              <option value="Active">Active</option>
              <option value="Expired">Expired</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              SSL Provider
            </label>
            <input
              type="text"
              value={formData.ssl_provider}
              onChange={(e) => setFormData(f => ({ ...f, ssl_provider: e.target.value }))}
              className="input-base"
              placeholder="e.g., Let's Encrypt"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              SSL Expiry
            </label>
            <input
              type="date"
              value={formData.ssl_expiry_date}
              onChange={(e) => setFormData(f => ({ ...f, ssl_expiry_date: e.target.value }))}
              className="input-base"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Redirection Type
            </label>
            <select
              value={formData.redirection_type}
              onChange={(e) => setFormData(f => ({ ...f, redirection_type: e.target.value }))}
              className="input-base"
            >
              <option value="None">None</option>
              <option value="301">301 (Permanent)</option>
              <option value="302">302 (Temporary)</option>
              <option value="Proxy">Proxy</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              CDN Settings
            </label>
            <div className="flex gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.cdn_enabled}
                  onChange={(e) => setFormData(f => ({ ...f, cdn_enabled: e.target.checked }))}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm">Enable CDN</span>
              </label>
              {formData.cdn_enabled && (
                <input
                  type="text"
                  value={formData.cdn_provider}
                  onChange={(e) => setFormData(f => ({ ...f, cdn_provider: e.target.value }))}
                  className="input-base flex-1"
                  placeholder="Provider"
                />
              )}
            </div>
          </div>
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
            {isSubmitting ? 'Saving...' : mapping ? 'Update' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default DomainMappings;








