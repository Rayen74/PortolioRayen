import React, { useState, useEffect } from 'react';
import {
  Shield,
  Plus,
  Search,
  ExternalLink,
  LogOut,
  FolderKanban,
  CheckCircle2,
  Clock,
  Archive,
  Edit2,
  Trash2,
  Sparkles,
  ArrowUpRight,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { AdminUser, AdminProject, DashboardStats, adminApi } from './api';
import { ProjectModal } from './ProjectModal';

interface AdminDashboardProps {
  admin: AdminUser;
  onLogout: () => void;
  onViewPortfolio: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  admin,
  onLogout,
  onViewPortfolio,
}) => {
  const [stats, setStats] = useState<DashboardStats['stats'] | null>(null);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT' | 'ARCHIVED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<AdminProject | null>(null);

  // Delete Confirm State
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, projectsData] = await Promise.all([
        adminApi.getDashboardStats(),
        adminApi.getProjects(statusFilter, searchQuery),
      ]);
      if (statsData) setStats(statsData.stats);
      setProjects(projectsData);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleStatusChange = async (project: AdminProject, newStatus: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED') => {
    try {
      await adminApi.updateStatus(project.id, newStatus);
      loadData();
    } catch (err) {
      console.error('Failed to change status:', err);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await adminApi.deleteProject(id);
      setDeleteConfirmId(null);
      loadData();
    } catch (err) {
      console.error('Failed to delete project:', err);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#04060f] text-[#e2e8f0] pb-24 selection:bg-cyan-500/30">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070c1b]/90 backdrop-blur-md px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-white tracking-wider">AETHER CMS</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  LIVE NEON DB
                </span>
              </div>
              <p className="text-[11px] font-mono text-gray-400">
                Connected as: <span className="text-gray-300 font-medium">{admin.email}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onViewPortfolio}
              className="px-4 py-2 rounded-xl text-xs font-mono text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 transition-all flex items-center gap-2 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Public Portfolio</span>
            </button>

            <button
              onClick={onLogout}
              className="p-2 sm:px-4 sm:py-2 rounded-xl text-xs font-mono text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 transition-all flex items-center gap-2 cursor-pointer"
              title="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 pt-8 space-y-8">
        {/* Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card rounded-2xl p-5 border border-white/10 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <FolderKanban className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase text-gray-400 block">Total Projects</span>
              <span className="text-2xl font-bold text-white">{stats ? stats.total : '...'}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-white/10 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-[#00ffaa]/10 text-[#00ffaa] border border-[#00ffaa]/20">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase text-gray-400 block">Published (Live)</span>
              <span className="text-2xl font-bold text-[#00ffaa]">{stats ? stats.published : '...'}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-white/10 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase text-gray-400 block">Drafts</span>
              <span className="text-2xl font-bold text-amber-300">{stats ? stats.draft : '...'}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-white/10 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Archive className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase text-gray-400 block">Archived</span>
              <span className="text-2xl font-bold text-purple-300">{stats ? stats.archived : '...'}</span>
            </div>
          </div>
        </div>

        {/* Action Bar & Filter */}
        <div className="glass-card rounded-2xl p-5 border border-white/10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {(['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  statusFilter === st
                    ? 'bg-cyan-500 text-black font-bold shadow-[0_0_12px_rgba(0,255,255,0.4)]'
                    : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Search & New Project Button */}
          <div className="flex items-center gap-3">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400 font-mono"
              />
            </form>

            <button
              onClick={() => {
                setSelectedProject(null);
                setModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-gradient-to-r from-cyan-400 to-[#00ffaa] hover:shadow-[0_0_18px_rgba(0,255,255,0.4)] transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>New Project</span>
            </button>
          </div>
        </div>

        {/* Projects List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-mono uppercase tracking-wider text-gray-400">
              Projects Management ({projects.length})
            </h2>
            <button
              onClick={loadData}
              className="text-xs font-mono text-gray-400 hover:text-cyan-400 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm font-mono text-gray-500 glass-card rounded-2xl">
              Loading projects from Neon PostgreSQL...
            </div>
          ) : projects.length === 0 ? (
            <div className="p-12 text-center glass-card rounded-2xl border border-white/10">
              <FolderKanban className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-white">No projects found</p>
              <p className="text-xs font-mono text-gray-400 mt-1">
                {searchQuery ? `No results for "${searchQuery}"` : 'Click "+ New Project" to add your first project.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="glass-card rounded-2xl p-5 border border-white/10 hover:border-white/20 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  {/* Left: Info */}
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-14 h-14 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {proj.coverImage ? (
                        <img
                          src={proj.coverImage}
                          alt={proj.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as any).style.display = 'none';
                          }}
                        />
                      ) : (
                        <Sparkles className="w-6 h-6 text-cyan-400/50" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="text-base font-bold text-white truncate">{proj.title}</h3>
                        {/* Status Badge */}
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                            proj.status === 'PUBLISHED'
                              ? 'bg-[#00ffaa]/10 text-[#00ffaa] border-[#00ffaa]/30'
                              : proj.status === 'DRAFT'
                              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                              : 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                          }`}
                        >
                          {proj.status}
                        </span>
                        {proj.featured && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                            ★ Featured
                          </span>
                        )}
                        {proj.award && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
                            {proj.award}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-gray-400 line-clamp-1 mb-2 font-sans">
                        {proj.shortDescription}
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-mono text-cyan-400 mr-1">
                          /{proj.slug}
                        </span>
                        {proj.technologies?.slice(0, 5).map((tech) => (
                          <span
                            key={tech}
                            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-gray-400 border border-white/5"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 self-end md:self-center flex-shrink-0">
                    {/* Status Dropdown */}
                    <select
                      value={proj.status}
                      onChange={(e) => handleStatusChange(proj, e.target.value as any)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-gray-300 focus:outline-none focus:border-cyan-400 cursor-pointer"
                    >
                      <option value="PUBLISHED" className="bg-[#070c1b]">Publish Live</option>
                      <option value="DRAFT" className="bg-[#070c1b]">Draft</option>
                      <option value="ARCHIVED" className="bg-[#070c1b]">Archive</option>
                    </select>

                    <button
                      onClick={() => {
                        setSelectedProject(proj);
                        setModalOpen(true);
                      }}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-cyan-400 border border-white/10 transition-colors cursor-pointer"
                      title="Edit Project"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setDeleteConfirmId(proj.id)}
                      className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors cursor-pointer"
                      title="Delete Project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Project Editor Modal */}
      <ProjectModal
        isOpen={modalOpen}
        project={selectedProject}
        onClose={() => setModalOpen(false)}
        onSaved={loadData}
      />

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="glass-card rounded-2xl p-6 border border-red-500/30 max-w-sm w-full">
            <h3 className="text-base font-bold text-white mb-2">Delete Project?</h3>
            <p className="text-xs text-gray-400 mb-6 font-sans">
              Are you sure you want to delete this project? This will remove its database records and metadata permanently.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-xl text-xs font-mono text-gray-400 hover:text-white bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                disabled={deleting}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-500 cursor-pointer transition-colors"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

