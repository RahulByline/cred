import { useState, useEffect } from 'react';
import {
  KeyRound,
  Server,
  Globe,
  GitBranch,
  AlertTriangle,
  TrendingUp,
  Shield,
  Clock,
  Star,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../services/api';
import { PageLoader } from '../components/LoadingSpinner';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [expiring, setExpiring] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [activity, setActivity] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, expiringRes, favoritesRes, activityRes] = await Promise.all([
        dashboardApi.getStats(),
        dashboardApi.getExpiring(30),
        dashboardApi.getFavorites(),
        dashboardApi.getActivity(5),
      ]);

      setStats(statsRes.data.data);
      setExpiring(expiringRes.data.data);
      setFavorites(favoritesRes.data.data);
      setActivity(activityRes.data.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <PageLoader />;

  const statCards = [
    {
      title: 'Credentials',
      value: stats?.overview?.credentials || 0,
      icon: KeyRound,
      color: 'from-violet-500 to-purple-600',
      shadowColor: 'shadow-violet-500/30',
      link: '/credentials',
    },
    {
      title: 'Hosting',
      value: stats?.overview?.hosting || 0,
      icon: Server,
      color: 'from-emerald-500 to-teal-600',
      shadowColor: 'shadow-emerald-500/30',
      link: '/hosting',
    },
    {
      title: 'Domains',
      value: stats?.overview?.domains || 0,
      icon: Globe,
      color: 'from-sky-500 to-blue-600',
      shadowColor: 'shadow-sky-500/30',
      link: '/domains',
    },
    {
      title: 'Mappings',
      value: stats?.overview?.mappings || 0,
      icon: GitBranch,
      color: 'from-amber-500 to-orange-600',
      shadowColor: 'shadow-amber-500/30',
      link: '/mappings',
    },
  ];

  const expiringCount = stats?.expiring?.total || 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Overview of your credentials and infrastructure
          </p>
        </div>
        
        {expiringCount > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
              {expiringCount} items expiring soon
            </span>
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statCards.map((stat) => (
          <Link
            key={stat.title}
            to={stat.link}
            className="stat-card group hover:scale-[1.02] transition-transform"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {stat.title}
                </p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
                  {stat.value}
                </p>
              </div>
              <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color} ${stat.shadowColor} shadow-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm text-primary-600 dark:text-primary-400 group-hover:underline">
              View all
              <ExternalLink className="w-4 h-4 ml-1" />
            </div>
          </Link>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Expiring Soon */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              Expiring Soon
            </h2>
            <span className="badge badge-warning">{expiringCount} items</span>
          </div>

          <div className="space-y-3">
            {expiring?.domains?.slice(0, 3).map((domain) => (
              <ExpiringItem
                key={domain.id}
                title={domain.domain_name}
                type="Domain"
                date={domain.expiry_date}
              />
            ))}
            {expiring?.hosting?.slice(0, 2).map((host) => (
              <ExpiringItem
                key={host.id}
                title={host.hosting_provider}
                type="Hosting"
                date={host.expiry_date}
              />
            ))}
            {expiring?.sslCerts?.slice(0, 2).map((cert) => (
              <ExpiringItem
                key={cert.id}
                title={cert.primary_domain}
                type="SSL"
                date={cert.ssl_expiry_date}
              />
            ))}
            {expiringCount === 0 && (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                <Shield className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No items expiring in the next 30 days</p>
              </div>
            )}
          </div>
        </div>

        {/* Favorites */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500" />
              Favorite Credentials
            </h2>
            <Link to="/credentials" className="text-sm text-primary-600 dark:text-primary-400 hover:underline">
              View all
            </Link>
          </div>

          <div className="space-y-3">
            {favorites.slice(0, 5).map((cred) => (
              <div
                key={cred.id}
                className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-dark-700/50 hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center">
                  <KeyRound className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 dark:text-white truncate">
                    {cred.application_name}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                    {cred.application_url || 'No URL'}
                  </p>
                </div>
                <span className={`badge ${
                  cred.environment === 'Production' ? 'badge-success' :
                  cred.environment === 'Staging' ? 'badge-warning' : 'badge-info'
                }`}>
                  {cred.environment?.slice(0, 4)}
                </span>
              </div>
            ))}
            {favorites.length === 0 && (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                <Star className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No favorite credentials yet</p>
                <p className="text-sm">Star credentials to see them here</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="glass-card p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
            <TrendingUp className="w-5 h-5 text-primary-500" />
            Statistics Overview
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatBox
              label="Internal Apps"
              value={stats?.credentials?.internal || 0}
              color="bg-violet-500"
            />
            <StatBox
              label="External Apps"
              value={stats?.credentials?.external || 0}
              color="bg-blue-500"
            />
            <StatBox
              label="Production"
              value={stats?.credentials?.production || 0}
              color="bg-emerald-500"
            />
            <StatBox
              label="Staging/Dev"
              value={(stats?.credentials?.staging || 0) + (stats?.credentials?.development || 0)}
              color="bg-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <StatBox
              label="Active Domains"
              value={stats?.domains?.active || 0}
              color="bg-sky-500"
            />
            <StatBox
              label="Active SSL"
              value={stats?.ssl?.active || 0}
              color="bg-emerald-500"
            />
            <StatBox
              label="Expired SSL"
              value={stats?.ssl?.expired || 0}
              color="bg-rose-500"
            />
            <StatBox
              label="Pending SSL"
              value={stats?.ssl?.pending || 0}
              color="bg-amber-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const ExpiringItem = ({ title, type, date }) => {
  const daysLeft = Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));
  const isUrgent = daysLeft <= 7;

  return (
    <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-dark-700/50">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
        isUrgent ? 'bg-rose-100 dark:bg-rose-900/30' : 'bg-amber-100 dark:bg-amber-900/30'
      }`}>
        <AlertTriangle className={`w-5 h-5 ${
          isUrgent ? 'text-rose-500' : 'text-amber-500'
        }`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-slate-900 dark:text-white truncate">{title}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">{type}</p>
      </div>
      <span className={`badge ${isUrgent ? 'badge-danger' : 'badge-warning'}`}>
        {daysLeft}d left
      </span>
    </div>
  );
};

const StatBox = ({ label, value, color }) => (
  <div className="p-4 rounded-xl bg-slate-50 dark:bg-dark-700/50">
    <div className="flex items-center gap-2 mb-2">
      <div className={`w-3 h-3 rounded-full ${color}`} />
      <span className="text-sm text-slate-600 dark:text-slate-400">{label}</span>
    </div>
    <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
  </div>
);

export default Dashboard;








