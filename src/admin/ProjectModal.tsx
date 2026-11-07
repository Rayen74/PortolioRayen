import React, { useState, useEffect } from 'react';
import { X, Sparkles, Loader2, Save, Trash2, ExternalLink, Upload, Image } from 'lucide-react';
import { AdminProject, adminApi } from './api';

interface ProjectModalProps {
  project: AdminProject | null; // null = create new
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  project,
  isOpen,
  onClose,
  onSaved,
}) => {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryName, setCategoryName] = useState('Full-Stack Platform');
  const [technologiesText, setTechnologiesText] = useState('React, Node.js, PostgreSQL');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [award, setAward] = useState('');
  const [githubUrl, setGithubUrl] = useState('https://github.com/Rayen74');
  const [liveDemoUrl, setLiveDemoUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('PUBLISHED');
  const [featured, setFeatured] = useState(false);
  const [coverImage, setCoverImage] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    setError(null);
    try {
      const result = await adminApi.uploadMedia(file, project?.id, true);
      setCoverImage(result.publicUrl || result.storageKey);
    } catch (err: any) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  useEffect(() => {
    if (project) {
      setTitle(project.title || '');
      setSlug(project.slug || '');
      setCategoryName(project.categoryName || 'Full-Stack Platform');
      setTechnologiesText(project.technologies ? project.technologies.join(', ') : '');
      setShortDescription(project.shortDescription || '');
      setDescription(project.description || '');
      setAward(project.award || '');
      setGithubUrl(project.githubUrl || 'https://github.com/Rayen74');
      setLiveDemoUrl(project.liveDemoUrl || '');
      setVideoUrl(project.videoUrl || '');
      setStatus(project.status || 'PUBLISHED');
      setFeatured(project.featured || false);
      setCoverImage(project.coverImage || '');
    } else {
      setTitle('');
      setSlug('');
      setCategoryName('Full-Stack Platform');
      setTechnologiesText('React, TypeScript, Tailwind CSS');
      setShortDescription('');
      setDescription('');
      setAward('');
      setGithubUrl('https://github.com/Rayen74');
      setLiveDemoUrl('');
      setVideoUrl('');
      setStatus('DRAFT');
      setFeatured(false);
      setCoverImage('');
    }
    setError(null);
  }, [project, isOpen]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!project) {
      // Auto-generate slug for new project
      const generated = val
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setSlug(generated);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const techArray = technologiesText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title,
      slug: slug.trim() || undefined,
      categoryName: categoryName.trim(),
      technologies: techArray,
      shortDescription,
      description,
      award: award.trim() || undefined,
      githubUrl: githubUrl.trim() || undefined,
      liveDemoUrl: liveDemoUrl.trim() || undefined,
      videoUrl: videoUrl.trim() || undefined,
      status,
      featured,
      coverImage: coverImage.trim() || undefined,
    };

    try {
      if (project) {
        await adminApi.updateProject(project.id, payload);
      } else {
        await adminApi.createProject(payload);
      }
      setLoading(false);
      onSaved();
      onClose();
    } catch (err: any) {
      setLoading(false);
      setError(err.message || 'Failed to save project');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl my-8 glass-card rounded-2xl border border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {project ? 'Edit Project' : 'Create New Project'}
              </h2>
              <span className="text-[11px] font-mono text-gray-400">
                {project ? `ID: ${project.slug}` : 'Add dynamically to portfolio without modifying code'}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto flex-1">
          {error && (
            <div className="p-4 rounded-xl text-xs font-mono text-red-400 bg-red-500/10 border border-red-500/30">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                Project Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Yajoura — Advanced Task Platform"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-400 font-sans"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                Unique Slug (URL path) *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="yajoura-platform"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-cyan-300 font-mono focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                Category *
              </label>
              <input
                type="text"
                required
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Full-Stack Platform"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-400 font-sans"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                Status *
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#070c1b] border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
              >
                <option value="PUBLISHED">PUBLISHED (Visible to visitors)</option>
                <option value="DRAFT">DRAFT (Hidden, admin only)</option>
                <option value="ARCHIVED">ARCHIVED (Archived)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
              Technologies (comma separated) *
            </label>
            <input
              type="text"
              required
              value={technologiesText}
              onChange={(e) => setTechnologiesText(e.target.value)}
              placeholder="React, TypeScript, Node.js, Express, PostgreSQL"
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
              Short Description (Card Summary) *
            </label>
            <input
              type="text"
              required
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="High-performance task management platform with interactive Kanban."
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-400 font-sans"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
              Full Description (Rich Text/Details) *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the problem solved, architecture, and engineering metrics..."
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-400 font-sans"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                GitHub Repository URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/Rayen74/..."
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                Live Demo / Deployment URL
              </label>
              <input
                type="url"
                value={liveDemoUrl}
                onChange={(e) => setLiveDemoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                Award / Recognition Badge
              </label>
              <input
                type="text"
                value={award}
                onChange={(e) => setAward(e.target.value)}
                placeholder="🏆 3rd Place Hackathon"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400 font-sans"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-mono uppercase text-gray-400">
                  Cover Image (Neon S3)
                </label>
                <label className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer">
                  {uploadingCover ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload to Neon S3</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileUpload}
                    disabled={uploadingCover}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="/assets/... or Neon S3 Public URL"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
                />
                {coverImage && (
                  <div className="w-10 h-10 rounded-lg border border-white/20 overflow-hidden flex-shrink-0 bg-white/5">
                    <img
                      src={coverImage}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => ((e.target as any).style.display = 'none')}
                    />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1.5">
                Demo Video Path / URL
              </label>
              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="/assets/Yaj.webm"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="featured"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="w-4 h-4 rounded text-cyan-400 bg-white/10 border-white/20 focus:ring-0 cursor-pointer"
            />
            <label htmlFor="featured" className="text-xs font-mono text-gray-300 cursor-pointer">
              Mark as Featured Project (prominently displayed in portfolio)
            </label>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-mono text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl text-xs font-bold text-black bg-gradient-to-r from-cyan-400 to-[#00ffaa] hover:shadow-[0_0_20px_rgba(0,255,255,0.4)] disabled:opacity-50 transition-all flex items-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{project ? 'Save Changes' : 'Create Project'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

