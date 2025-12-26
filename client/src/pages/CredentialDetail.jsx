import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Edit2,
  Trash2,
  Star,
  ExternalLink,
  Github,
  Eye,
  EyeOff,
  Copy,
  UserPlus,
  Users,
  KeyRound,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Upload,
  X,
  ChevronDown,
  ChevronRight,
  Search,
  Filter,
  Download,
} from 'lucide-react';
import { credentialsApi, getIconUrl } from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { PageLoader } from '../components/LoadingSpinner';
import { useClipboard } from '../hooks/useClipboard';
import toast from 'react-hot-toast';

const CredentialDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [credential, setCredential] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleteUserConfirm, setDeleteUserConfirm] = useState(null);
  const [editingCred, setEditingCred] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [passwords, setPasswords] = useState({});
  const [showCsvViewer, setShowCsvViewer] = useState(false);
  const [expandedRoles, setExpandedRoles] = useState({});
  const [defaultRole, setDefaultRole] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const { copyToClipboard } = useClipboard();

  useEffect(() => {
    fetchCredential();
  }, [id]);

  const fetchCredential = async () => {
    try {
      setIsLoading(true);
      const response = await credentialsApi.getOne(id);
      setCredential(response.data.data);
    } catch (error) {
      toast.error('Failed to fetch credential details');
      navigate('/credentials');
    } finally {
      setIsLoading(false);
    }
  };

  const handleShowPassword = async (userId) => {
    const key = `${id}-${userId}`;
    if (visiblePasswords[key]) {
      setVisiblePasswords(prev => ({ ...prev, [key]: false }));
      return;
    }

    try {
      const response = await credentialsApi.getUserPassword(id, userId);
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

  const handleCopyPassword = async (userId) => {
    const key = `${id}-${userId}`;
    try {
      let password = passwords[key];
      if (!password) {
        const response = await credentialsApi.getUserPassword(id, userId);
        password = response.data.data.password;
      }
      await copyToClipboard(password, 'Password');
    } catch (error) {
      toast.error('Failed to copy password');
    }
  };

  const handleToggleFavorite = async () => {
    try {
      await credentialsApi.toggleFavorite(id);
      setCredential(prev => ({ ...prev, is_favorite: !prev.is_favorite }));
    } catch (error) {
      toast.error('Failed to update favorite');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    
    try {
      await credentialsApi.delete(id);
      toast.success('Credential deleted');
      navigate('/credentials');
    } catch (error) {
      toast.error('Failed to delete credential');
    } finally {
      setDeleteConfirm(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserConfirm) return;
    
    try {
      await credentialsApi.deleteUser(id, deleteUserConfirm.userId);
      setCredential(prev => ({
        ...prev,
        users: prev.users.filter(u => u.id !== deleteUserConfirm.userId),
        user_count: prev.user_count - 1,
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
      await credentialsApi.update(id, data);
      toast.success('Credential updated');
      fetchCredential();
      setModalOpen(false);
      setEditingCred(null);
    } catch (error) {
      toast.error('Failed to save credential');
    }
  };

  const handleIconUpdate = (iconPath) => {
    setCredential(prev => ({ ...prev, icon: iconPath }));
  };

  const handleSaveUser = async (data) => {
    try {
      if (editingUser) {
        await credentialsApi.updateUser(id, editingUser.id, data);
        toast.success('User updated');
      } else {
        await credentialsApi.addUser(id, data);
        toast.success('User added');
      }
      fetchCredential();
      setUserModalOpen(false);
      setEditingUser(null);
      setDefaultRole(null);
    } catch (error) {
      toast.error('Failed to save user');
    }
  };

  const openAddUser = (role = null) => {
    setEditingUser(null);
    setDefaultRole(role);
    setUserModalOpen(true);
  };

  const toggleRole = (role) => {
    setExpandedRoles(prev => ({
      ...prev,
      [role]: !prev[role]
    }));
  };

  const openEditUser = (user) => {
    setEditingUser(user);
    setUserModalOpen(true);
  };

  const handleViewCsv = () => {
    if (!credential.users || credential.users.length === 0) {
      toast.error('No credentials data available for this application');
      return;
    }
    setShowCsvViewer(true);
  };

  const copyAllAsCsv = () => {
    if (!credential.users || credential.users.length === 0) return;
    
    const headers = ['User Label', 'Username/Email', 'Password', 'Role', 'Notes'];
    const rows = credential.users.map(user => {
      const pwKey = `${id}-${user.id}`;
      return [
        user.user_label || '',
        user.username_or_email || '',
        passwords[pwKey] || '••••••••',
        user.role || '',
        user.notes || ''
      ];
    });
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    navigator.clipboard.writeText(csvContent);
    toast.success('Copied all credentials as CSV');
  };

  // Download credentials as CSV file
  const downloadCredentials = async (downloadAll = false) => {
    const usersToDownload = downloadAll ? credential.users : filteredUsers;
    
    if (!usersToDownload || usersToDownload.length === 0) {
      toast.error('No credentials to download');
      return;
    }

    try {
      // Fetch passwords for all users that need to be downloaded
      const usersWithPasswords = await Promise.all(
        usersToDownload.map(async (user) => {
          const pwKey = `${id}-${user.id}`;
          let password = passwords[pwKey];
          
          // If password not already loaded, fetch it
          if (!password || password === '••••••••') {
            try {
              const response = await credentialsApi.getUserPassword(id, user.id);
              password = response.data.data?.password || 'No password set';
            } catch (error) {
              password = 'Password not available';
            }
          }
          
          return {
            ...user,
            password: password === '••••••••' ? 'Password not available' : password
          };
        })
      );

      // Create CSV content
      const headers = ['User Label', 'Username/Email', 'Password', 'Role', 'Notes', 'Primary'];
      const rows = usersWithPasswords.map(user => [
        user.user_label || '',
        user.username_or_email || '',
        user.password || '',
        user.role || 'No Role',
        user.notes || '',
        user.is_primary ? 'Yes' : 'No'
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => {
          // Escape quotes and wrap in quotes
          const cellStr = String(cell).replace(/"/g, '""');
          return `"${cellStr}"`;
        }).join(','))
      ].join('\n');

      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      
      const timestamp = new Date().toISOString().split('T')[0];
      const filterSuffix = downloadAll ? 'all' : 'filtered';
      const filename = `${credential.application_name}_credentials_${filterSuffix}_${timestamp}.csv`;
      
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Downloaded ${usersToDownload.length} credential(s) as CSV`);
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download credentials');
    }
  };

  const envColors = {
    Production: 'badge-success',
    Staging: 'badge-warning',
    Development: 'badge-info',
  };

  // Filter users based on search query and role filter
  const filterUsers = (users) => {
    if (!users) return [];
    
    return users.filter(user => {
      // Search filter - check user label, username/email, and notes
      const matchesSearch = !searchQuery || 
        (user.user_label?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (user.username_or_email?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (user.notes?.toLowerCase().includes(searchQuery.toLowerCase()));
      
      // Role filter
      const userRole = user.role?.trim() || 'No Role';
      const matchesRole = !filterRole || userRole === filterRole;
      
      return matchesSearch && matchesRole;
    });
  };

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

  // Get all unique roles for filter dropdown
  const getAllRoles = (users) => {
    if (!users) return [];
    const roles = new Set();
    users.forEach(user => {
      const role = user.role?.trim() || 'No Role';
      roles.add(role);
    });
    return Array.from(roles).sort((a, b) => {
      if (a === 'No Role') return 1;
      if (b === 'No Role') return -1;
      return a.localeCompare(b);
    });
  };

  const filteredUsers = credential?.users ? filterUsers(credential.users) : [];
  const usersByRole = filteredUsers.length > 0 ? groupUsersByRole(filteredUsers) : {};
  const roleKeys = Object.keys(usersByRole).sort((a, b) => {
    // Sort "No Role" to the end
    if (a === 'No Role') return 1;
    if (b === 'No Role') return -1;
    return a.localeCompare(b);
  });
  const allRoles = credential?.users ? getAllRoles(credential.users) : [];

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

  if (isLoading) return <PageLoader />;
  if (!credential) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/credentials')}
          className="btn-icon"
          title="Back to credentials"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            {credential.icon ? (
              <img
                src={getIconUrl(credential.icon)}
                alt={credential.application_name}
                className="w-12 h-12 rounded-xl object-cover flex-shrink-0 bg-slate-100 dark:bg-dark-700"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div 
              className={`w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center flex-shrink-0 ${credential.icon ? 'hidden' : ''}`}
            >
              <KeyRound className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
                  {credential.application_name}
                </h1>
                <button
                  onClick={handleToggleFavorite}
                  className={`p-1 rounded transition-colors ${
                    credential.is_favorite ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'
                  }`}
                >
                  <Star className={`w-5 h-5 ${credential.is_favorite ? 'fill-current' : ''}`} />
                </button>
              </div>
              {credential.application_url && (
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {credential.application_url}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {credential.application_url && (
            <a
              href={credential.application_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-icon"
              title="Open URL"
            >
              <ExternalLink className="w-5 h-5" />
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
              <Github className="w-5 h-5" />
            </a>
          )}
          <button
            onClick={() => { setEditingCred(credential); setModalOpen(true); }}
            className="btn-icon"
            title="Edit"
          >
            <Edit2 className="w-5 h-5" />
          </button>
          <button
            onClick={() => setDeleteConfirm(id)}
            className="btn-icon text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
            title="Delete"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="glass-card p-4">
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Category</div>
          <div className="text-lg font-semibold text-slate-900 dark:text-white">
            <span className="badge badge-neutral">{credential.category}</span>
          </div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Environment</div>
          <div className="text-lg font-semibold text-slate-900 dark:text-white">
            <span className={`badge ${envColors[credential.environment] || 'badge-neutral'}`}>
              {credential.environment}
            </span>
          </div>
        </div>
        <div className="glass-card p-4">
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Users</div>
          <div className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5" />
            {credential.user_count || credential.users?.length || 0}
          </div>
        </div>
      </div>

      {/* Tags and Notes */}
      {(credential.tags?.length > 0 || credential.notes) && (
        <div className="glass-card p-4 space-y-3">
          {credential.tags?.length > 0 && (
            <div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mb-2">Tags</div>
              <div className="flex flex-wrap gap-2">
                {credential.tags.map((tag, i) => (
                  <span key={i} className="badge badge-neutral">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
          {credential.notes && (
            <div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mb-2">Notes</div>
              <p className="text-slate-700 dark:text-slate-300">{credential.notes}</p>
            </div>
          )}
        </div>
      )}

      {/* Users Section */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-dark-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5" />
              User Credentials ({filteredUsers.length} of {credential.users?.length || 0})
            </h2>
            <div className="flex items-center gap-2">
              <div className="relative group">
                <button
                  onClick={() => downloadCredentials(false)}
                  className="btn-secondary flex items-center gap-2 text-sm"
                  title="Download filtered credentials"
                >
                  <Download className="w-4 h-4" />
                  Download Filtered
                </button>
                {(searchQuery || filterRole) && (
                  <div className="absolute right-0 top-full mt-1 bg-slate-800 dark:bg-dark-700 text-white text-xs rounded px-2 py-1 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    Download {filteredUsers.length} filtered credential(s)
                  </div>
                )}
              </div>
              <div className="relative group">
                <button
                  onClick={() => downloadCredentials(true)}
                  className="btn-secondary flex items-center gap-2 text-sm"
                  title="Download all credentials"
                >
                  <Download className="w-4 h-4" />
                  Download All
                </button>
                <div className="absolute right-0 top-full mt-1 bg-slate-800 dark:bg-dark-700 text-white text-xs rounded px-2 py-1 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                  Download all {credential.users?.length || 0} credential(s)
                </div>
              </div>
              <button
                onClick={handleViewCsv}
                className="btn-secondary flex items-center gap-2 text-sm"
              >
                <FileSpreadsheet className="w-4 h-4" />
                View CSV
              </button>
              <button
                onClick={openAddUser}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                <UserPlus className="w-4 h-4" />
                Add User
              </button>
            </div>
          </div>

          {/* Search and Filter Controls */}
          <div className="space-y-3">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search Input */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by user label, username, email, or notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-base pl-10 w-full"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Filter Toggle Button */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`btn-secondary flex items-center gap-2 ${showFilters ? 'bg-primary-50 dark:bg-primary-900/20' : ''}`}
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
            </div>

            {/* Filter Options */}
            {showFilters && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-dark-800 border border-slate-200 dark:border-dark-700">
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Filter by Role:
                  </label>
                  <select
                    value={filterRole}
                    onChange={(e) => setFilterRole(e.target.value)}
                    className="input-base text-sm w-auto min-w-[150px]"
                  >
                    <option value="">All Roles</option>
                    {allRoles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  {filterRole && (
                    <button
                      onClick={() => setFilterRole('')}
                      className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                    >
                      Clear role filter
                    </button>
                  )}
                  {(searchQuery || filterRole) && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setFilterRole('');
                      }}
                      className="ml-auto text-sm text-rose-600 dark:text-rose-400 hover:underline"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
                {(searchQuery || filterRole) && filteredUsers.length > 0 && (
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-dark-700">
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      Showing {filteredUsers.length} of {credential.users?.length || 0} credentials
                    </span>
                    <button
                      onClick={() => downloadCredentials(false)}
                      className="ml-auto text-xs btn-secondary flex items-center gap-1.5 py-1 px-2"
                      title="Download filtered results"
                    >
                      <Download className="w-3 h-3" />
                      Download Filtered ({filteredUsers.length})
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {credential.users && credential.users.length > 0 ? (
          filteredUsers.length > 0 ? (
          <div className="space-y-4 p-4">
            {roleKeys.map((role) => {
              const usersInRole = usersByRole[role];
              const isExpanded = expandedRoles[role] !== false; // Default to true
              return (
                <div key={role} className="border border-slate-200 dark:border-dark-700 rounded-lg overflow-hidden">
                  {/* Role Header - Collapsible */}
                  <button
                    onClick={() => toggleRole(role)}
                    className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-dark-800 hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {isExpanded ? (
                        <ChevronDown className="w-5 h-5 text-slate-500" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-slate-500" />
                      )}
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                        {role}
                      </h3>
                      <span className="badge badge-neutral text-xs">
                        {usersInRole.length} {usersInRole.length === 1 ? 'user' : 'users'}
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openAddUser(role === 'No Role' ? '' : role);
                      }}
                      className="btn-primary flex items-center gap-2 text-sm py-1.5 px-3"
                      title={`Add user to ${role}`}
                    >
                      <UserPlus className="w-4 h-4" />
                      Add User
                    </button>
                  </button>

                  {/* Users Table for this Role - Collapsible */}
                  {isExpanded && (
                    <div className="overflow-x-auto bg-white dark:bg-dark-850">
                    <table className="w-full">
                      <thead className="bg-slate-50 dark:bg-dark-800 border-b border-slate-200 dark:border-dark-700">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            User Label
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            Username / Email
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            Password
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-dark-700">
                        {usersInRole.map((user) => {
                          const pwKey = `${id}-${user.id}`;
                          return (
                            <tr key={user.id} className="hover:bg-slate-50/50 dark:hover:bg-dark-800/50 transition-colors">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-slate-800 dark:text-slate-200">
                                    {user.user_label}
                                  </span>
                                  {user.is_primary && (
                                    <span className="badge badge-info text-[10px]">Primary</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3">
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
                              <td className="px-4 py-3">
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
                                    onClick={() => handleShowPassword(user.id)}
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
                                    onClick={() => handleCopyPassword(user.id)}
                                    className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-dark-600 text-slate-500"
                                    title="Copy password"
                                  >
                                    <Copy className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => openEditUser(user)}
                                    className="btn-icon"
                                    title="Edit User"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => setDeleteUserConfirm({ userId: user.id })}
                                    className="btn-icon text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                                    title="Delete User"
                                  >
                                    <Trash2 className="w-4 h-4" />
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
          ) : (
            <div className="text-center py-12 text-slate-500 dark:text-slate-400">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="mb-2 font-medium">No credentials match your filters</p>
              <p className="text-sm mb-4">
                {searchQuery && `Search: "${searchQuery}"`}
                {searchQuery && filterRole && ' • '}
                {filterRole && `Role: "${filterRole}"`}
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setFilterRole('');
                }}
                className="btn-secondary inline-flex items-center gap-2"
              >
                Clear Filters
              </button>
            </div>
          )
        ) : (
          <div className="text-center py-12 text-slate-500 dark:text-slate-400">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="mb-4">No user credentials yet</p>
            <button
              onClick={openAddUser}
              className="btn-primary inline-flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              Add First User
            </button>
          </div>
        )}
      </div>

      {/* CSV Viewer Modal */}
      {showCsvViewer && (
        <Modal
          isOpen={showCsvViewer}
          onClose={() => setShowCsvViewer(false)}
          title={
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-sky-500" />
              <span>Credentials - {credential.application_name}</span>
            </div>
          }
          size="xl"
        >
          <div className="space-y-4">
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
                  {credential.users?.map((user, rowIdx) => {
                    const pwKey = `${id}-${user.id}`;
                    return (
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
                          {passwords[pwKey] ? (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                                <span className="font-mono text-sm font-semibold text-amber-700 dark:text-amber-300">
                                  {passwords[pwKey]}
                                </span>
                              </span>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(passwords[pwKey]);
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
                                onClick={() => handleShowPassword(user.id)}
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
                    );
                  })}
                </tbody>
              </table>
            </div>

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

            <button
              onClick={() => setShowCsvViewer(false)}
              className="w-full btn-secondary"
            >
              Close
            </button>
          </div>
        </Modal>
      )}

      {/* Add/Edit Application Modal */}
      <CredentialModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingCred(null); }}
        onSave={handleSave}
        credential={editingCred}
        onIconUpdate={handleIconUpdate}
      />

      {/* Add/Edit User Modal */}
      <UserModal
        isOpen={userModalOpen}
        onClose={() => { setUserModalOpen(false); setEditingUser(null); setDefaultRole(null); }}
        onSave={handleSaveUser}
        user={editingUser}
        applicationName={credential?.application_name}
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
    </div>
  );
};

// Credential Modal Component (simplified for editing only)
const CredentialModal = ({ isOpen, onClose, onSave, credential, onIconUpdate }) => {
  const [formData, setFormData] = useState({
    application_name: '',
    category: 'External',
    application_url: '',
    github_repo_link: '',
    environment: 'Production',
    tags: [],
    notes: '',
  });
  const [tagInput, setTagInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [iconFile, setIconFile] = useState(null);
  const [iconPreview, setIconPreview] = useState(null);
  const [isUploadingIcon, setIsUploadingIcon] = useState(false);
  const fileInputRef = useRef(null);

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
      });
      setIconPreview(credential.icon ? getIconUrl(credential.icon) : null);
    }
    setTagInput('');
    setIconFile(null);
  }, [credential, isOpen]);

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
        if (onIconUpdate) onIconUpdate(null);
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
    const result = await onSave(data);
    
    // Upload icon if a new file was selected
    if (iconFile && credential) {
      setIsUploadingIcon(true);
      try {
        const iconResponse = await credentialsApi.uploadIcon(credential.id, iconFile);
        if (onIconUpdate) onIconUpdate(iconResponse.data.data.icon);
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

  if (!credential) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Application"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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
            {isSubmitting ? 'Saving...' : 'Update'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// User Modal Component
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
    setShowPassword(false);
  }, [user, isOpen, defaultRole]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const data = { ...formData };
    if (user && !data.password) {
      delete data.password;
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

export default CredentialDetail;




