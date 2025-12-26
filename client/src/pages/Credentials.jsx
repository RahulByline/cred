import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Edit2,
  Trash2,
  Star,
  ExternalLink,
  Github,
  Filter,
  ChevronDown,
  ChevronRight,
  Users,
  UserPlus,
  User,
  Upload,
  Image,
  X,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { credentialsApi, getIconUrl } from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { PageLoader } from '../components/LoadingSpinner';
import { useClipboard } from '../hooks/useClipboard';
import toast from 'react-hot-toast';

const Credentials = () => {
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState({ category: '', environment: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleteUserConfirm, setDeleteUserConfirm] = useState(null);
  const [editingCred, setEditingCred] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedCredential, setSelectedCredential] = useState(null);
  const [expandedRows, setExpandedRows] = useState({});
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [passwords, setPasswords] = useState({});
  const [defaultRole, setDefaultRole] = useState(null);
  const { copyToClipboard } = useClipboard();

  useEffect(() => {
    fetchCredentials();
  }, [search, filter]);

  const fetchCredentials = async () => {
    try {
      const params = { search };
      if (filter.category) params.category = filter.category;
      if (filter.environment) params.environment = filter.environment;
      
      const response = await credentialsApi.getAll(params);
      setCredentials(response.data.data);
    } catch (error) {
      toast.error('Failed to fetch credentials');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleRow = (id) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleShowPassword = async (credId, userId) => {
    const key = `${credId}-${userId}`;
    if (visiblePasswords[key]) {
      setVisiblePasswords(prev => ({ ...prev, [key]: false }));
      return;
    }

    try {
      const response = await credentialsApi.getUserPassword(credId, userId);
      const password = response.data.data?.password;
      
      setPasswords(prev => ({ ...prev, [key]: password || '' }));
      setVisiblePasswords(prev => ({ ...prev, [key]: true }));
      
      if (!password) {
        toast('No password stored for this user', { icon: '⚠️' });
      }
      
      // Auto-hide after 30 seconds
      setTimeout(() => {
        setVisiblePasswords(prev => ({ ...prev, [key]: false }));
      }, 30000);
    } catch (error) {
      console.error('Password fetch error:', error);
      toast.error('Failed to fetch password');
    }
  };

  const handleCopyPassword = async (credId, userId) => {
    const key = `${credId}-${userId}`;
    try {
      let password = passwords[key];
      if (!password) {
        const response = await credentialsApi.getUserPassword(credId, userId);
        password = response.data.data.password;
      }
      await copyToClipboard(password, 'Password');
    } catch (error) {
      toast.error('Failed to copy password');
    }
  };

  const handleToggleFavorite = async (id) => {
    try {
      await credentialsApi.toggleFavorite(id);
      setCredentials(prev => prev.map(c =>
        c.id === id ? { ...c, is_favorite: !c.is_favorite } : c
      ));
    } catch (error) {
      toast.error('Failed to update favorite');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    
    try {
      await credentialsApi.delete(deleteConfirm);
      setCredentials(prev => prev.filter(c => c.id !== deleteConfirm));
      toast.success('Credential deleted');
    } catch (error) {
      toast.error('Failed to delete credential');
    } finally {
      setDeleteConfirm(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserConfirm) return;
    
    try {
      await credentialsApi.deleteUser(deleteUserConfirm.credId, deleteUserConfirm.userId);
      setCredentials(prev => prev.map(c => {
        if (c.id === deleteUserConfirm.credId) {
          return {
            ...c,
            users: c.users.filter(u => u.id !== deleteUserConfirm.userId),
            user_count: c.user_count - 1,
          };
        }
        return c;
      }));
      toast.success('User deleted');
    } catch (error) {
      toast.error('Failed to delete user');
    } finally {
      setDeleteUserConfirm(null);
    }
  };

  const handleSave = async (data) => {
    try {
      let result;
      if (editingCred) {
        await credentialsApi.update(editingCred.id, data);
        toast.success('Credential updated');
        result = { id: editingCred.id };
      } else {
        const response = await credentialsApi.create(data);
        toast.success('Credential created');
        result = response.data.data;
      }
      fetchCredentials();
      setModalOpen(false);
      setEditingCred(null);
      return result;
    } catch (error) {
      toast.error('Failed to save credential');
      return null;
    }
  };

  const handleIconUpdate = (credId, iconPath) => {
    setCredentials(prev => prev.map(c =>
      c.id === credId ? { ...c, icon: iconPath } : c
    ));
  };

  const handleSaveUser = async (data) => {
    try {
      if (editingUser) {
        await credentialsApi.updateUser(selectedCredential.id, editingUser.id, data);
        toast.success('User updated');
      } else {
        await credentialsApi.addUser(selectedCredential.id, data);
        toast.success('User added');
      }
      fetchCredentials();
      setUserModalOpen(false);
      setEditingUser(null);
      setSelectedCredential(null);
      setDefaultRole(null);
    } catch (error) {
      toast.error('Failed to save user');
    }
  };

  const openAddUser = (credential, role = null) => {
    setSelectedCredential(credential);
    setEditingUser(null);
    setDefaultRole(role);
    setUserModalOpen(true);
  };

  const openEditUser = (credential, user) => {
    setSelectedCredential(credential);
    setEditingUser(user);
    setUserModalOpen(true);
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            Credentials Vault
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Manage application credentials with multiple users
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setImportModalOpen(true)}
            className="btn-secondary flex items-center gap-2"
          >
            <FileSpreadsheet className="w-5 h-5" />
            Import Excel
          </button>
          <button
            onClick={() => { setEditingCred(null); setModalOpen(true); }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Application
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search applications..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-base pl-12"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary flex items-center gap-2 ${showFilters ? 'bg-primary-50 dark:bg-primary-900/20' : ''}`}
          >
            <Filter className="w-5 h-5" />
            Filters
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-slate-200 dark:border-dark-700">
            <select
              value={filter.category}
              onChange={(e) => setFilter(f => ({ ...f, category: e.target.value }))}
              className="input-base w-auto"
            >
              <option value="">All Categories</option>
              <option value="Internal">Internal</option>
              <option value="External">External</option>
            </select>
            <select
              value={filter.environment}
              onChange={(e) => setFilter(f => ({ ...f, environment: e.target.value }))}
              className="input-base w-auto"
            >
              <option value="">All Environments</option>
              <option value="Production">Production</option>
              <option value="Staging">Staging</option>
              <option value="Development">Development</option>
            </select>
            {(filter.category || filter.environment) && (
              <button
                onClick={() => setFilter({ category: '', environment: '' })}
                className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Credentials Table */}
      {credentials.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="No applications yet"
          description="Add your first application and its user credentials."
          action={() => setModalOpen(true)}
          actionLabel="Add Application"
        />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-dark-800 border-b border-slate-200 dark:border-dark-700">
                <tr>
                  <th className="w-12 px-4 py-4"></th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Application
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Environment
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Users
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Links
                  </th>
                  <th className="px-4 py-4 text-right text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-dark-700">
                {credentials.map((cred) => (
                  <CredentialRow
                    key={cred.id}
                    credential={cred}
                    isExpanded={expandedRows[cred.id]}
                    onToggle={() => toggleRow(cred.id)}
                    onToggleFavorite={() => handleToggleFavorite(cred.id)}
                    onEdit={() => { setEditingCred(cred); setModalOpen(true); }}
                    onDelete={() => setDeleteConfirm(cred.id)}
                    onAddUser={(role) => openAddUser(cred, role)}
                    onEditUser={(user) => openEditUser(cred, user)}
                    onDeleteUser={(userId) => setDeleteUserConfirm({ credId: cred.id, userId })}
                    onShowPassword={(userId) => handleShowPassword(cred.id, userId)}
                    onCopyPassword={(userId) => handleCopyPassword(cred.id, userId)}
                    onViewDetail={() => navigate(`/credentials/${cred.id}`)}
                    visiblePasswords={visiblePasswords}
                    passwords={passwords}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Application Modal */}
      <CredentialModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingCred(null); }}
        onSave={handleSave}
        credential={editingCred}
        onIconUpdate={handleIconUpdate}
        onUsersImported={(credentialId) => {
          // Refresh credentials to show newly imported users
          fetchCredentials();
          setModalOpen(false);
          setEditingCred(null);
        }}
      />

      {/* Add/Edit User Modal */}
      <UserModal
        isOpen={userModalOpen}
        onClose={() => { setUserModalOpen(false); setEditingUser(null); setSelectedCredential(null); setDefaultRole(null); }}
        onSave={handleSaveUser}
        user={editingUser}
        applicationName={selectedCredential?.application_name}
        defaultRole={defaultRole}
      />

      {/* Delete Credential Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDelete}
        title="Delete Application"
        message="Are you sure you want to delete this application and all its user credentials? This action cannot be undone."
        confirmText="Delete"
      />

      {/* Delete User Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteUserConfirm}
        onClose={() => setDeleteUserConfirm(null)}
        onConfirm={handleDeleteUser}
        title="Delete User"
        message="Are you sure you want to delete this user credential? This action cannot be undone."
        confirmText="Delete"
      />

      {/* Import Excel Modal */}
      <ImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={() => {
          setImportModalOpen(false);
          fetchCredentials();
        }}
      />
    </div>
  );
};

// Pastel color schemes for different applications
const pastelSchemes = [
  { bg: 'bg-rose-50 dark:bg-rose-900/10', border: 'border-rose-200 dark:border-rose-800/30', accent: 'bg-rose-100 dark:bg-rose-800/20' },
  { bg: 'bg-sky-50 dark:bg-sky-900/10', border: 'border-sky-200 dark:border-sky-800/30', accent: 'bg-sky-100 dark:bg-sky-800/20' },
  { bg: 'bg-amber-50 dark:bg-amber-900/10', border: 'border-amber-200 dark:border-amber-800/30', accent: 'bg-amber-100 dark:bg-amber-800/20' },
  { bg: 'bg-emerald-50 dark:bg-emerald-900/10', border: 'border-emerald-200 dark:border-emerald-800/30', accent: 'bg-emerald-100 dark:bg-emerald-800/20' },
  { bg: 'bg-violet-50 dark:bg-violet-900/10', border: 'border-violet-200 dark:border-violet-800/30', accent: 'bg-violet-100 dark:bg-violet-800/20' },
  { bg: 'bg-cyan-50 dark:bg-cyan-900/10', border: 'border-cyan-200 dark:border-cyan-800/30', accent: 'bg-cyan-100 dark:bg-cyan-800/20' },
  { bg: 'bg-pink-50 dark:bg-pink-900/10', border: 'border-pink-200 dark:border-pink-800/30', accent: 'bg-pink-100 dark:bg-pink-800/20' },
  { bg: 'bg-teal-50 dark:bg-teal-900/10', border: 'border-teal-200 dark:border-teal-800/30', accent: 'bg-teal-100 dark:bg-teal-800/20' },
  { bg: 'bg-orange-50 dark:bg-orange-900/10', border: 'border-orange-200 dark:border-orange-800/30', accent: 'bg-orange-100 dark:bg-orange-800/20' },
  { bg: 'bg-indigo-50 dark:bg-indigo-900/10', border: 'border-indigo-200 dark:border-indigo-800/30', accent: 'bg-indigo-100 dark:bg-indigo-800/20' },
];

// Get consistent color based on credential ID
const getColorScheme = (id) => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash) + id.charCodeAt(i);
    hash = hash & hash;
  }
  return pastelSchemes[Math.abs(hash) % pastelSchemes.length];
};

const CredentialRow = ({
  credential,
  isExpanded,
  onToggle,
  onToggleFavorite,
  onEdit,
  onDelete,
  onAddUser,
  onEditUser,
  onDeleteUser,
  onShowPassword,
  onCopyPassword,
  onViewDetail,
  visiblePasswords,
  passwords,
}) => {
  const [showCsvViewer, setShowCsvViewer] = useState(false);
  const [expandedRoles, setExpandedRoles] = useState({});

  const envColors = {
    Production: 'badge-success',
    Staging: 'badge-warning',
    Development: 'badge-info',
  };
  
  const colorScheme = getColorScheme(credential.id);

  // Group users by role
  const groupUsersByRole = (users) => {
    const grouped = {};
    users.forEach(user => {
      const role = user.role?.trim() || 'No Role';
      if (!grouped[role]) {
        grouped[role] = [];
      }
      grouped[role].push(user);
    });
    return grouped;
  };

  const usersByRole = credential.users ? groupUsersByRole(credential.users) : {};
  const roleKeys = Object.keys(usersByRole).sort((a, b) => {
    // Sort "No Role" to the end
    if (a === 'No Role') return 1;
    if (b === 'No Role') return -1;
    return a.localeCompare(b);
  });

  // Initialize all roles as expanded by default
  useEffect(() => {
    if (roleKeys.length > 0 && Object.keys(expandedRoles).length === 0) {
      const initialExpanded = {};
      roleKeys.forEach(role => {
        initialExpanded[role] = true;
      });
      setExpandedRoles(initialExpanded);
    }
  }, [roleKeys]);

  const toggleRole = (role) => {
    setExpandedRoles(prev => ({
      ...prev,
      [role]: !prev[role]
    }));
  };

  // Handle View CSV click - show existing users as CSV
  const handleViewCsv = () => {
    if (!credential.users || credential.users.length === 0) {
      toast.error('No credentials data available for this application');
      return;
    }
    setShowCsvViewer(true);
  };

  const closeCsvViewer = () => {
    setShowCsvViewer(false);
  };

  // Copy all credentials as CSV format
  const copyAllAsCsv = () => {
    if (!credential.users || credential.users.length === 0) return;
    
    const headers = ['User Label', 'Username/Email', 'Password', 'Role', 'Notes'];
    const rows = credential.users.map(user => [
      user.user_label || '',
      user.username_or_email || '',
      passwords[user.id] || '••••••••',
      user.role || '',
      user.notes || ''
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    navigator.clipboard.writeText(csvContent);
    toast.success('Copied all credentials as CSV');
  };

  return (
    <>
      {/* Main Row */}
      <tr className="hover:bg-slate-50/50 dark:hover:bg-dark-800/50 transition-colors">
        <td className="px-4 py-4">
          <button
            onClick={onToggle}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors"
          >
            {isExpanded ? (
              <ChevronDown className="w-5 h-5 text-slate-500" />
            ) : (
              <ChevronRight className="w-5 h-5 text-slate-500" />
            )}
          </button>
        </td>
        <td className="px-4 py-4">
          <div className="flex items-center gap-3">
            {credential.icon ? (
              <img
                src={getIconUrl(credential.icon)}
                alt={credential.application_name}
                className="w-10 h-10 rounded-xl object-cover flex-shrink-0 bg-slate-100 dark:bg-dark-700"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div 
              className={`w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center flex-shrink-0 ${credential.icon ? 'hidden' : ''}`}
            >
              <KeyRound className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onViewDetail}
                  className="font-semibold text-slate-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors text-left cursor-pointer"
                >
                  {credential.application_name}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite();
                  }}
                  className={`p-1 rounded transition-colors ${
                    credential.is_favorite ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'
                  }`}
                >
                  <Star className={`w-4 h-4 ${credential.is_favorite ? 'fill-current' : ''}`} />
                </button>
              </div>
              {credential.application_url && (
                <span className="text-sm text-slate-500 dark:text-slate-400 truncate max-w-xs block">
                  {credential.application_url}
                </span>
              )}
            </div>
          </div>
        </td>
        <td className="px-4 py-4">
          <span className="badge badge-neutral">{credential.category}</span>
        </td>
        <td className="px-4 py-4">
          <span className={`badge ${envColors[credential.environment] || 'badge-neutral'}`}>
            {credential.environment}
          </span>
        </td>
        <td className="px-4 py-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400" />
            <span className="text-slate-600 dark:text-slate-400">
              {credential.user_count || credential.users?.length || 0}
            </span>
          </div>
        </td>
        <td className="px-4 py-4">
          <div className="flex items-center gap-2">
            {credential.application_url && (
              <a
                href={credential.application_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-icon"
                title="Open URL"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            {credential.github_repo_link && (
              <a
                href={credential.github_repo_link}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-icon"
                title="Open GitHub"
              >
                <Github className="w-4 h-4" />
              </a>
            )}
          </div>
        </td>
        <td className="px-4 py-4">
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={onAddUser}
              className="btn-icon text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
              title="Add User"
            >
              <UserPlus className="w-4 h-4" />
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onViewDetail();
              }}
              className="btn-icon text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20"
              title="View Details"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }} 
              className="btn-icon" 
              title="Edit"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="btn-icon text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </td>
      </tr>

      {/* Expanded Users Section */}
      {isExpanded && (
        <tr>
          <td colSpan={7} className="px-4 py-0">
            <div className={`py-4 pl-12 pr-4 ${colorScheme.bg} border-t-2 border-l-4 ${colorScheme.border} rounded-bl-lg`}>
              {credential.users && credential.users.length > 0 ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className={`text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2 px-3 py-1.5 rounded-lg ${colorScheme.accent}`}>
                      <Users className="w-4 h-4" />
                      User Credentials ({credential.users.length})
                    </h4>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleViewCsv}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-900/40 transition-colors"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        View CSV
                      </button>
                      <button
                        type="button"
                        onClick={onAddUser}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                      >
                        <UserPlus className="w-4 h-4" />
                        Add User
                      </button>
                    </div>
                  </div>

                  {/* CSV Viewer Modal - Shows existing credential users */}
                  {showCsvViewer && (
                    <Modal
                      isOpen={showCsvViewer}
                      onClose={closeCsvViewer}
                      title={
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet className="w-5 h-5 text-sky-500" />
                          <span>Credentials - {credential.application_name}</span>
                        </div>
                      }
                      size="xl"
                    >
                      <div className="space-y-4">
                        {/* Header Info */}
                        <div className="flex items-center justify-between p-3 rounded-lg bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800">
                          <div className="flex items-center gap-3">
                            <FileSpreadsheet className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                            <div>
                              <p className="font-medium text-sky-800 dark:text-sky-200">{credential.application_name}</p>
                              <p className="text-xs text-sky-600 dark:text-sky-400">{credential.users?.length || 0} users × 5 columns</p>
                            </div>
                          </div>
                          <button
                            onClick={copyAllAsCsv}
                            className="btn-secondary text-sm py-1.5 px-3 flex items-center gap-1.5"
                          >
                            <Copy className="w-4 h-4" />
                            Copy All as CSV
                          </button>
                        </div>

                        {/* Table with all credentials visible */}
                        <div className="max-h-[60vh] overflow-auto rounded-lg border border-slate-200 dark:border-dark-600 shadow-inner">
                          <table className="min-w-full text-sm">
                            <thead className="bg-slate-100 dark:bg-dark-700 sticky top-0 z-10">
                              <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider border-b border-slate-200 dark:border-dark-600 bg-slate-100 dark:bg-dark-700">
                                  #
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider border-b border-slate-200 dark:border-dark-600 bg-slate-100 dark:bg-dark-700">
                                  User Label
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wider border-b bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800">
                                  Username/Email
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-amber-700 dark:text-amber-300 uppercase tracking-wider border-b bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800">
                                  Password
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider border-b border-slate-200 dark:border-dark-600 bg-slate-100 dark:bg-dark-700">
                                  Role
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider border-b border-slate-200 dark:border-dark-600 bg-slate-100 dark:bg-dark-700">
                                  Notes
                                </th>
                              </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-dark-800 divide-y divide-slate-100 dark:divide-dark-700">
                              {credential.users?.map((user, rowIdx) => (
                                <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-dark-700/50 transition-colors">
                                  <td className="px-4 py-3 text-slate-400 font-mono text-xs">{rowIdx + 1}</td>
                                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-medium">
                                    {user.user_label || '-'}
                                  </td>
                                  <td className="px-4 py-3">
                                    {user.username_or_email ? (
                                      <div className="flex items-center gap-2">
                                        <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                                          <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-300">
                                            {user.username_or_email}
                                          </span>
                                        </span>
                                        <button
                                          onClick={() => {
                                            navigator.clipboard.writeText(user.username_or_email);
                                            toast.success('Username copied!');
                                          }}
                                          className="p-1.5 rounded hover:bg-blue-100 dark:hover:bg-blue-900/30 text-blue-600"
                                          title="Copy username"
                                        >
                                          <Copy className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    ) : (
                                      <span className="text-slate-400">-</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3">
                                    {passwords[user.id] ? (
                                      <div className="flex items-center gap-2">
                                        <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                                          <span className="font-mono text-sm font-semibold text-amber-700 dark:text-amber-300">
                                            {passwords[user.id]}
                                          </span>
                                        </span>
                                        <button
                                          onClick={() => {
                                            navigator.clipboard.writeText(passwords[user.id]);
                                            toast.success('Password copied!');
                                          }}
                                          className="p-1.5 rounded hover:bg-amber-100 dark:hover:bg-amber-900/30 text-amber-600"
                                          title="Copy password"
                                        >
                                          <Copy className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-2">
                                        <span className="text-slate-400 font-mono">••••••••</span>
                                        <button
                                          onClick={() => onShowPassword(user.id)}
                                          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-dark-600 text-slate-500"
                                          title="Show password"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                    {user.role || '-'}
                                  </td>
                                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300 max-w-xs truncate">
                                    {user.notes || '-'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Legend */}
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded bg-blue-200 dark:bg-blue-800"></span>
                            <span className="text-slate-600 dark:text-slate-400">Username/Email</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded bg-amber-200 dark:bg-amber-800"></span>
                            <span className="text-slate-600 dark:text-slate-400">Password</span>
                          </div>
                          <div className="flex items-center gap-2 ml-auto">
                            <Eye className="w-3 h-3 text-slate-400" />
                            <span className="text-slate-500">Click eye to reveal password</span>
                          </div>
                        </div>

                        {/* Close Button */}
                        <button
                          onClick={closeCsvViewer}
                          className="w-full btn-secondary"
                        >
                          Close
                        </button>
                      </div>
                    </Modal>
                  )}
                  
                  {/* Grouped by Role */}
                  <div className="space-y-3 mt-4">
                    {roleKeys.map((role) => {
                      const usersInRole = usersByRole[role];
                      const isExpanded = expandedRoles[role] !== false; // Default to true
                      return (
                        <div key={role} className="border border-slate-200 dark:border-dark-700 rounded-lg overflow-hidden">
                          {/* Role Header - Collapsible */}
                          <button
                            onClick={() => toggleRole(role)}
                            className="w-full flex items-center justify-between p-3 bg-slate-50 dark:bg-dark-800 hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4 text-slate-500" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-slate-500" />
                              )}
                              <h5 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {role}
                              </h5>
                              <span className={`text-xs px-2 py-0.5 rounded ${colorScheme.accent} text-slate-600 dark:text-slate-300`}>
                                {usersInRole.length} {usersInRole.length === 1 ? 'user' : 'users'}
                              </span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onAddUser(credential, role === 'No Role' ? '' : role);
                              }}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors`}
                              title={`Add user to ${role}`}
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              Add User
                            </button>
                          </button>

                          {/* Users Table for this Role - Collapsible */}
                          {isExpanded && (
                            <div className="overflow-x-auto bg-white dark:bg-dark-850">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-left text-xs text-slate-500 dark:text-slate-400 uppercase">
                                  <th className="pb-2 pr-4">User Label</th>
                                  <th className="pb-2 pr-4">Username / Email</th>
                                  <th className="pb-2 pr-4">Password</th>
                                  <th className="pb-2 text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-dark-700">
                                {usersInRole.map((user) => {
                                  const pwKey = `${credential.id}-${user.id}`;
                                  return (
                                    <tr key={user.id} className="group">
                                      <td className="py-3 pr-4">
                                        <div className="flex items-center gap-2">
                                          <User className="w-4 h-4 text-slate-400" />
                                          <span className="font-medium text-slate-800 dark:text-slate-200">
                                            {user.user_label}
                                          </span>
                                          {user.is_primary && (
                                            <span className="badge badge-info text-[10px]">Primary</span>
                                          )}
                                        </div>
                                      </td>
                                      <td className="py-3 pr-4">
                                        {user.username_or_email ? (
                                          <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                                            <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-300">
                                              {user.username_or_email}
                                            </span>
                                          </span>
                                        ) : (
                                          <span className="text-slate-400">-</span>
                                        )}
                                      </td>
                                      <td className="py-3 pr-4">
                                        <div className="flex items-center gap-2">
                                          <span className={`font-mono text-sm px-3 py-1.5 rounded-lg min-w-[120px] border font-semibold ${
                                            visiblePasswords[pwKey] 
                                              ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300' 
                                              : 'bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                                          }`}>
                                            {visiblePasswords[pwKey] 
                                              ? (passwords[pwKey] || 'No password set') 
                                              : '••••••••'}
                                          </span>
                                          <button
                                            onClick={() => onShowPassword(user.id)}
                                            className={`p-1.5 rounded transition-colors ${
                                              visiblePasswords[pwKey] 
                                                ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' 
                                                : 'hover:bg-slate-200 dark:hover:bg-dark-600 text-slate-500'
                                            }`}
                                            title={visiblePasswords[pwKey] ? 'Hide password' : 'Show password'}
                                          >
                                            {visiblePasswords[pwKey] ? (
                                              <EyeOff className="w-4 h-4" />
                                            ) : (
                                              <Eye className="w-4 h-4" />
                                            )}
                                          </button>
                                          <button
                                            onClick={() => onCopyPassword(user.id)}
                                            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-dark-600 text-slate-500"
                                            title="Copy password"
                                          >
                                            <Copy className="w-4 h-4" />
                                          </button>
                                        </div>
                                      </td>
                                      <td className="py-3 text-right">
                                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                          <button
                                            onClick={() => onEditUser(user)}
                                            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-dark-600"
                                            title="Edit User"
                                          >
                                            <Edit2 className="w-4 h-4 text-slate-500" />
                                          </button>
                                          <button
                                            onClick={() => onDeleteUser(user.id)}
                                            className="p-1.5 rounded hover:bg-rose-100 dark:hover:bg-rose-900/20"
                                            title="Delete User"
                                          >
                                            <Trash2 className="w-4 h-4 text-rose-500" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                  <Users className="w-10 h-10 mx-auto mb-3 opacity-50" />
                  <p className="mb-4">No user credentials yet</p>
                  <button
                    onClick={onAddUser}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    Add First User
                  </button>
                </div>
              )}
              
              {/* Tags and Notes */}
              {(credential.tags?.length > 0 || credential.notes) && (
                <div className={`mt-4 pt-4 border-t ${colorScheme.border} space-y-2`}>
                  {credential.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {credential.tags.map((tag, i) => (
                        <span key={i} className={`px-2 py-1 text-xs rounded-md ${colorScheme.accent} text-slate-600 dark:text-slate-300`}>
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {credential.notes && (
                    <p className={`text-sm text-slate-600 dark:text-slate-400 ${colorScheme.accent} px-3 py-2 rounded-lg`}>
                      <strong>Notes:</strong> {credential.notes}
                    </p>
                  )}
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

const CredentialModal = ({ isOpen, onClose, onSave, credential, onIconUpdate, onUsersImported }) => {
  const [formData, setFormData] = useState({
    application_name: '',
    category: 'External',
    application_url: '',
    github_repo_link: '',
    environment: 'Production',
    tags: [],
    notes: '',
    users: [{ user_label: 'Admin', username_or_email: '', password: '', role: '', notes: '' }],
  });
  const [tagInput, setTagInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [iconFile, setIconFile] = useState(null);
  const [iconPreview, setIconPreview] = useState(null);
  const [isUploadingIcon, setIsUploadingIcon] = useState(false);
  const [csvData, setCsvData] = useState(null);
  const [showCsvPreview, setShowCsvPreview] = useState(false);
  const fileInputRef = useRef(null);
  const csvInputRef = useRef(null);

  useEffect(() => {
    if (credential) {
      setFormData({
        application_name: credential.application_name || '',
        category: credential.category || 'External',
        application_url: credential.application_url || '',
        github_repo_link: credential.github_repo_link || '',
        environment: credential.environment || 'Production',
        tags: credential.tags || [],
        notes: credential.notes || '',
        users: [], // Don't edit users in this modal
      });
      setIconPreview(credential.icon ? getIconUrl(credential.icon) : null);
    } else {
      setFormData({
        application_name: '',
        category: 'External',
        application_url: '',
        github_repo_link: '',
        environment: 'Production',
        tags: [],
        notes: '',
        users: [{ user_label: 'Admin', username_or_email: '', password: '', role: '', notes: '' }],
      });
      setIconPreview(null);
    }
    setTagInput('');
    setIconFile(null);
    setCsvData(null);
    setShowCsvPreview(false);
  }, [credential, isOpen]);

  // Parse CSV/Excel file
  const parseCSV = (text) => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];
    
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]/g, ''));
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = [];
      let current = '';
      let inQuotes = false;
      
      for (const char of lines[i]) {
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current.trim());
      
      if (values.length >= 2) {
        const row = {};
        headers.forEach((h, idx) => {
          row[h] = values[idx] || '';
        });
        data.push(row);
      }
    }
    return data;
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const ext = file.name.split('.').pop().toLowerCase();
    
    if (ext === 'csv') {
      const text = await file.text();
      const parsed = parseCSV(text);
      if (parsed.length > 0) {
        setCsvData({ filename: file.name, data: parsed });
        setShowCsvPreview(true);
      } else {
        toast.error('No valid data found in CSV file');
      }
    } else if (ext === 'xlsx' || ext === 'xls') {
      // For Excel files, we need to use the import endpoint
      toast.info('For Excel files, use the "Import Excel" button for bulk import');
    } else {
      toast.error('Please upload a CSV file');
    }
    
    if (csvInputRef.current) csvInputRef.current.value = '';
  };

  const loadUsersFromCsv = async () => {
    if (!csvData?.data) return;
    
    const newUsers = csvData.data.map((row, idx) => ({
      user_label: row.user_label || row.label || row.name || `User ${idx + 1}`,
      username_or_email: row.username_or_email || row.username || row.email || row.user || '',
      password: row.password || row.pass || '',
      role: row.role || row.access || '',
      notes: row.notes || row.note || '',
    })).filter(u => u.username_or_email || u.password);

    if (newUsers.length === 0) {
      toast.error('No valid user data found in CSV');
      return;
    }

    // If editing an existing credential, import users directly to the database
    if (credential) {
      setIsSubmitting(true);
      try {
        let successCount = 0;
        let errorCount = 0;
        
        for (const user of newUsers) {
          try {
            await credentialsApi.addUser(credential.id, user);
            successCount++;
          } catch (error) {
            console.error('Error adding user:', error);
            errorCount++;
          }
        }
        
        if (successCount > 0) {
          toast.success(`Imported ${successCount} user(s) successfully${errorCount > 0 ? `, ${errorCount} failed` : ''}`);
          // Trigger a refresh by calling onSave (which should refresh the credential list)
          if (onUsersImported) {
            onUsersImported(credential.id);
          }
        } else {
          toast.error('Failed to import users');
        }
      } catch (error) {
        toast.error('Failed to import users');
      }
      setIsSubmitting(false);
      setShowCsvPreview(false);
      setCsvData(null);
    } else {
      // For new credentials, load users into the form
      setFormData(f => ({ ...f, users: newUsers }));
      setShowCsvPreview(false);
      toast.success(`Loaded ${newUsers.length} user(s) from CSV`);
    }
  };

  const handleIconSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error('File size must be less than 2MB');
        return;
      }
      setIconFile(file);
      setIconPreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveIcon = async () => {
    if (credential && credential.icon) {
      try {
        await credentialsApi.deleteIcon(credential.id);
        toast.success('Icon removed');
        if (onIconUpdate) onIconUpdate(credential.id, null);
      } catch (error) {
        toast.error('Failed to remove icon');
        return;
      }
    }
    setIconFile(null);
    setIconPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const data = { ...formData };
    if (credential) {
      delete data.users; // Don't update users when editing
    }
    
    const result = await onSave(data);
    
    // Upload icon if a new file was selected
    if (iconFile && result?.id) {
      setIsUploadingIcon(true);
      try {
        const iconResponse = await credentialsApi.uploadIcon(result.id, iconFile);
        if (onIconUpdate) onIconUpdate(result.id, iconResponse.data.data.icon);
        toast.success('Icon uploaded');
      } catch (error) {
        toast.error('Failed to upload icon');
      }
      setIsUploadingIcon(false);
    } else if (iconFile && credential) {
      setIsUploadingIcon(true);
      try {
        const iconResponse = await credentialsApi.uploadIcon(credential.id, iconFile);
        if (onIconUpdate) onIconUpdate(credential.id, iconResponse.data.data.icon);
        toast.success('Icon uploaded');
      } catch (error) {
        toast.error('Failed to upload icon');
      }
      setIsUploadingIcon(false);
    }
    
    setIsSubmitting(false);
  };

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !formData.tags.includes(tag)) {
      setFormData(f => ({ ...f, tags: [...f.tags, tag] }));
    }
    setTagInput('');
  };

  const removeTag = (tag) => {
    setFormData(f => ({ ...f, tags: f.tags.filter(t => t !== tag) }));
  };

  const updateUser = (index, field, value) => {
    setFormData(f => ({
      ...f,
      users: f.users.map((u, i) => i === index ? { ...u, [field]: value } : u),
    }));
  };

  const addUser = () => {
    setFormData(f => ({
      ...f,
      users: [...f.users, { user_label: '', username_or_email: '', password: '', role: '', notes: '' }],
    }));
  };

  const removeUser = (index) => {
    if (formData.users.length > 1) {
      setFormData(f => ({
        ...f,
        users: f.users.filter((_, i) => i !== index),
      }));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={credential ? 'Edit Application' : 'Add Application'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Icon Upload Section */}
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              App Icon
            </label>
            <div className="relative">
              {iconPreview ? (
                <div className="relative group">
                  <img
                    src={iconPreview}
                    alt="App icon"
                    className="w-20 h-20 rounded-xl object-cover border-2 border-slate-200 dark:border-dark-600"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveIcon}
                    className="absolute -top-2 -right-2 p-1 bg-rose-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 dark:border-dark-600 hover:border-primary-500 dark:hover:border-primary-500 flex flex-col items-center justify-center gap-1 transition-colors"
                >
                  <Upload className="w-6 h-6 text-slate-400" />
                  <span className="text-xs text-slate-500">Upload</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                onChange={handleIconSelect}
                className="hidden"
              />
            </div>
            {iconPreview && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
              >
                Change
              </button>
            )}
          </div>

          <div className="flex-1 grid md:grid-cols-2 gap-4">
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
                placeholder="e.g., AWS Console"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData(f => ({ ...f, category: e.target.value }))}
                className="input-base"
              >
                <option value="Internal">Internal</option>
                <option value="External">External</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Application URL
          </label>
          <input
            type="url"
            value={formData.application_url}
            onChange={(e) => setFormData(f => ({ ...f, application_url: e.target.value }))}
            className="input-base"
            placeholder="https://example.com"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              GitHub Repository
            </label>
            <input
              type="url"
              value={formData.github_repo_link}
              onChange={(e) => setFormData(f => ({ ...f, github_repo_link: e.target.value }))}
              className="input-base"
              placeholder="https://github.com/user/repo"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Environment
            </label>
            <select
              value={formData.environment}
              onChange={(e) => setFormData(f => ({ ...f, environment: e.target.value }))}
              className="input-base"
            >
              <option value="Production">Production</option>
              <option value="Staging">Staging</option>
              <option value="Development">Development</option>
            </select>
          </div>
        </div>

        {/* Users Section - For both new and editing credentials */}
        <div className="border-t border-slate-200 dark:border-dark-600 pt-4">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {credential ? 'Import Users from CSV/Excel' : 'User Credentials'}
            </label>
            <div className="flex items-center gap-3">
              <label
                className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Upload CSV/Excel
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleCsvUpload}
                  className="sr-only"
                />
              </label>
              {!credential && (
                <button
                  type="button"
                  onClick={addUser}
                  className="text-sm text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
                >
                  <UserPlus className="w-4 h-4" />
                  Add User
                </button>
              )}
            </div>
          </div>

          {/* CSV Preview */}
          {showCsvPreview && csvData && (
            <div className="mb-4 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4" />
                  CSV Preview: {csvData.filename}
                </h4>
                <button
                  type="button"
                  onClick={() => { setCsvData(null); setShowCsvPreview(false); }}
                  className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="max-h-48 overflow-auto rounded-lg border border-emerald-200 dark:border-emerald-800">
                <table className="min-w-full text-xs">
                  <thead className="bg-emerald-100 dark:bg-emerald-800/30 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left text-emerald-700 dark:text-emerald-300">#</th>
                      {csvData.data[0] && Object.keys(csvData.data[0]).map(key => (
                        <th key={key} className="px-3 py-2 text-left text-emerald-700 dark:text-emerald-300 capitalize">
                          {key.replace(/_/g, ' ')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-dark-800">
                    {csvData.data.slice(0, 10).map((row, idx) => (
                      <tr key={idx} className="border-t border-emerald-100 dark:border-emerald-800/30">
                        <td className="px-3 py-2 text-slate-500">{idx + 1}</td>
                        {Object.values(row).map((val, vIdx) => (
                          <td key={vIdx} className="px-3 py-2 text-slate-700 dark:text-slate-300 max-w-[150px] truncate">
                            {vIdx === Object.keys(row).findIndex(k => k.includes('password')) ? '••••••' : val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {csvData.data.length > 10 && (
                  <div className="px-3 py-2 text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20">
                    ...and {csvData.data.length - 10} more rows
                  </div>
                )}
              </div>
              
              <div className="flex items-center justify-between mt-3">
                <span className="text-sm text-emerald-700 dark:text-emerald-400">
                  {csvData.data.length} user(s) found
                </span>
                <button
                  type="button"
                  onClick={loadUsersFromCsv}
                  className="btn-primary text-sm py-1.5 px-4 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {credential ? 'Import Users' : 'Load Users'}
                </button>
              </div>
            </div>
          )}
          
          {/* User input forms - only for new credentials */}
          {!credential && (
            <div className="space-y-4">
              {formData.users.map((user, index) => (
                <div key={index} className="p-4 rounded-xl bg-slate-50 dark:bg-dark-700/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      User {index + 1}
                    </span>
                    {formData.users.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeUser(index)}
                        className="text-rose-500 hover:text-rose-600 text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={user.user_label}
                      onChange={(e) => updateUser(index, 'user_label', e.target.value)}
                      className="input-base text-sm"
                      placeholder="User Label (e.g., Admin)"
                    />
                    <input
                      type="text"
                      value={user.role}
                      onChange={(e) => updateUser(index, 'role', e.target.value)}
                      className="input-base text-sm"
                      placeholder="Role (e.g., Administrator)"
                    />
                  </div>
                  <div className="grid md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={user.username_or_email}
                      onChange={(e) => updateUser(index, 'username_or_email', e.target.value)}
                      className="input-base text-sm"
                      placeholder="Username / Email"
                    />
                    <input
                      type="password"
                      value={user.password}
                      onChange={(e) => updateUser(index, 'password', e.target.value)}
                      className="input-base text-sm"
                      placeholder="Password"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Info message when editing */}
          {credential && !showCsvPreview && (
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-blue-700 dark:text-blue-300 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4" />
                Upload a CSV or Excel file to import users to this application. Users will be added to the existing credentials.
              </p>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Tags
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
              className="input-base flex-1"
              placeholder="Add tag and press Enter"
            />
            <button type="button" onClick={addTag} className="btn-secondary">
              Add
            </button>
          </div>
          {formData.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {formData.tags.map((tag, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 px-2 py-1 text-sm rounded-lg bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="hover:text-primary-900 dark:hover:text-primary-100"
                  >
                    ×
                  </button>
                </span>
              ))}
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
            {isSubmitting ? 'Saving...' : credential ? 'Update' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const UserModal = ({ isOpen, onClose, onSave, user, applicationName, defaultRole }) => {
  const [formData, setFormData] = useState({
    user_label: '',
    username_or_email: '',
    password: '',
    role: '',
    notes: '',
    is_primary: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        user_label: user.user_label || '',
        username_or_email: user.username_or_email || '',
        password: '',
        role: typeof user.role === 'string' ? user.role : (user.role ? String(user.role) : ''),
        notes: user.notes || '',
        is_primary: user.is_primary || false,
      });
    } else {
      // Ensure defaultRole is always a string
      const roleValue = defaultRole 
        ? (typeof defaultRole === 'string' ? defaultRole : String(defaultRole))
        : '';
      
      setFormData({
        user_label: '',
        username_or_email: '',
        password: '',
        role: roleValue,
        notes: '',
        is_primary: false,
      });
    }
    setShowPassword(false); // Reset password visibility when modal opens
  }, [user, isOpen, defaultRole]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const data = { ...formData };
    if (user && !data.password) {
      delete data.password; // Don't update password if not provided
    }
    
    await onSave(data);
    setIsSubmitting(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={user ? 'Edit User Credential' : 'Add User Credential'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {applicationName && (
          <p className="text-sm text-slate-500 dark:text-slate-400 -mt-2 mb-4">
            Application: <strong className="text-slate-700 dark:text-slate-300">{applicationName}</strong>
          </p>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            User Label *
          </label>
          <input
            type="text"
            required
            value={formData.user_label}
            onChange={(e) => setFormData(f => ({ ...f, user_label: e.target.value }))}
            className="input-base"
            placeholder="e.g., Admin, Developer, Read-only"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Username / Email
          </label>
          <input
            type="text"
            value={formData.username_or_email}
            onChange={(e) => setFormData(f => ({ ...f, username_or_email: e.target.value }))}
            className="input-base"
            placeholder="admin@example.com"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Password {user && '(leave blank to keep current)'}
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={(e) => setFormData(f => ({ ...f, password: e.target.value }))}
              className="input-base pr-12"
              placeholder={user ? '••••••••' : 'Enter password'}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-dark-600 transition-colors"
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5 text-slate-500" />
              ) : (
                <Eye className="w-5 h-5 text-slate-500" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Role / Access Level
          </label>
          <input
            type="text"
            value={typeof formData.role === 'string' ? formData.role : (formData.role ? String(formData.role) : '')}
            onChange={(e) => setFormData(f => ({ ...f, role: e.target.value }))}
            className="input-base"
            placeholder="e.g., Administrator, Editor, Viewer"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Notes
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData(f => ({ ...f, notes: e.target.value }))}
            className="input-base"
            rows={2}
            placeholder="Additional notes about this user..."
          />
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.is_primary}
            onChange={(e) => setFormData(f => ({ ...f, is_primary: e.target.checked }))}
            className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
          />
          <span className="text-sm text-slate-700 dark:text-slate-300">Mark as primary user</span>
        </label>

        <div className="flex gap-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
            {isSubmitting ? 'Saving...' : user ? 'Update' : 'Add User'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// Import Modal Component
const ImportModal = ({ isOpen, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setImportResult(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      const allowedExtensions = ['xlsx', 'xls', 'csv'];
      const ext = droppedFile.name.split('.').pop().toLowerCase();
      if (allowedExtensions.includes(ext)) {
        setFile(droppedFile);
        setImportResult(null);
      } else {
        toast.error('Only Excel files (.xlsx, .xls) and CSV files are allowed');
      }
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await credentialsApi.downloadTemplate();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'credentials_import_template.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Template downloaded!');
    } catch (error) {
      toast.error('Failed to download template');
    }
  };

  const handleImport = async () => {
    if (!file) {
      toast.error('Please select a file to import');
      return;
    }

    setIsUploading(true);
    try {
      const response = await credentialsApi.importFromExcel(file);
      setImportResult(response.data.data);
      
      if (response.data.data.imported > 0) {
        toast.success(`Successfully imported ${response.data.data.imported} credentials!`);
      }
      
      if (response.data.data.errors === 0) {
        setTimeout(() => {
          onSuccess();
        }, 2000);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Import failed');
      setImportResult({
        imported: 0,
        errors: 1,
        errorDetails: [error.response?.data?.message || 'Unknown error'],
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setImportResult(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Import Credentials from Excel" size="lg">
      <div className="space-y-6">
        {/* Instructions */}
        <div className="bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-sky-800 dark:text-sky-300 mb-2 flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4" />
            How to Import
          </h4>
          <ul className="text-sm text-sky-700 dark:text-sky-400 space-y-1 list-disc list-inside">
            <li>Download the template Excel file to see the required format</li>
            <li>Fill in your credentials data in the template</li>
            <li>Each row can contain an application + one user credential</li>
            <li>Use the same application name for multiple users</li>
            <li>Upload the filled Excel file to import</li>
          </ul>
        </div>

        {/* Download Template */}
        <button
          onClick={handleDownloadTemplate}
          className="w-full btn-secondary flex items-center justify-center gap-2"
        >
          <Download className="w-5 h-5" />
          Download Template
        </button>

        {/* File Drop Zone */}
        <div
          className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            file
              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
              : 'border-slate-300 dark:border-dark-600 hover:border-primary-400 dark:hover:border-primary-500'
          }`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".xlsx,.xls,.csv"
            className="hidden"
          />
          
          {file ? (
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-emerald-100 dark:bg-emerald-800/30 flex items-center justify-center">
                <FileSpreadsheet className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="font-medium text-slate-900 dark:text-white">{file.name}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                onClick={() => { setFile(null); setImportResult(null); }}
                className="text-sm text-rose-600 dark:text-rose-400 hover:underline"
              >
                Remove file
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-dark-700 flex items-center justify-center">
                <Upload className="w-7 h-7 text-slate-400" />
              </div>
              <div>
                <p className="font-medium text-slate-700 dark:text-slate-300">
                  Drag & drop your Excel file here
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  or{' '}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    browse files
                  </button>
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                  Supports .xlsx, .xls, and .csv files (max 5MB)
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Import Result */}
        {importResult && (
          <div className={`rounded-lg p-4 ${
            importResult.errors > 0
              ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800'
              : 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800'
          }`}>
            <div className="flex items-start gap-3">
              {importResult.errors > 0 ? (
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className={`font-medium ${
                  importResult.errors > 0 
                    ? 'text-amber-800 dark:text-amber-300' 
                    : 'text-emerald-800 dark:text-emerald-300'
                }`}>
                  {importResult.imported > 0 
                    ? `Successfully imported ${importResult.imported} credential(s)`
                    : 'Import completed'
                  }
                  {importResult.errors > 0 && ` with ${importResult.errors} error(s)`}
                </p>
                {importResult.errorDetails?.length > 0 && (
                  <ul className="mt-2 text-sm text-amber-700 dark:text-amber-400 space-y-1">
                    {importResult.errorDetails.map((err, i) => (
                      <li key={i}>• {err}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button onClick={handleClose} className="btn-secondary flex-1">
            {importResult?.imported > 0 ? 'Close' : 'Cancel'}
          </button>
          {!importResult?.imported && (
            <button
              onClick={handleImport}
              disabled={!file || isUploading}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {isUploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  Import Credentials
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default Credentials;
