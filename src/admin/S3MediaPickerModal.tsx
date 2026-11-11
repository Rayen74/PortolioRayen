import React, { useState, useEffect } from 'react';
import { X, Search, Database, Image as ImageIcon, Video, Check, Loader2, ExternalLink } from 'lucide-react';
import { adminApi } from './api';

interface S3MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  mediaType: 'cover' | 'video';
  currentValue?: string;
}

export const S3MediaPickerModal: React.FC<S3MediaPickerModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  mediaType,
  currentValue,
}) => {
  const isVideo = mediaType === 'video';
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setLoading(true);
    setError(null);
    adminApi
      .getMediaLibrary(isVideo ? 'video' : 'image')
      .then((data) => setMediaList(data))
      .catch((err) => setError(err.message || 'Failed to load media assets from Neon S3'))
      .finally(() => setLoading(false));
  }, [isOpen, isVideo]);

  if (!isOpen) return null;

  const filteredMedia = mediaList.filter((item) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      item.originalName.toLowerCase().includes(q) ||
      (item.projectTitle && item.projectTitle.toLowerCase().includes(q)) ||
      item.storageKey.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-4xl glass-card rounded-2xl border border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Select from Neon S3 Bucket</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                  portfolio-public
                </span>
              </h2>
              <p className="text-[11px] font-mono text-gray-400">
                Browse photos & files already synced to your object storage
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Toolbar */}
        <div className="p-4 border-b border-white/10 bg-black/20 flex items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by file name or project..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400 font-sans"
            />
          </div>
          <span className="text-xs font-mono text-gray-400 whitespace-nowrap">
            {filteredMedia.length} {filteredMedia.length === 1 ? 'asset' : 'assets'} found
          </span>
        </div>

        {/* Modal Body / Media Grid */}
        <div className="p-5 overflow-y-auto flex-1 min-h-[300px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
              <p className="text-xs font-mono text-gray-400">Scanning Neon Object Storage...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl text-xs font-mono text-rose-400 bg-rose-500/10 border border-rose-500/30 text-center">
              {error}
            </div>
          ) : filteredMedia.length === 0 ? (
            <div className="text-center py-16 text-gray-500 text-xs font-mono">
              No matching files found in your S3 bucket.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {filteredMedia.map((item) => {
                const isSelected = currentValue === item.storageKey;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      onSelect(item.storageKey);
                      onClose();
                    }}
                    className={`group relative rounded-xl border p-2 flex flex-col justify-between cursor-pointer transition-all duration-150 ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-500/10 shadow-[0_0_15px_rgba(0,255,170,0.3)]'
                        : 'border-white/10 bg-white/[0.03] hover:border-cyan-400 hover:bg-cyan-500/5'
                    }`}
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-black/40 border border-white/5 flex items-center justify-center mb-2">
                      {isVideo ? (
                        <video
                          src={item.storageKey}
                          className="w-full h-full object-cover"
                          preload="metadata"
                          muted
                        />
                      ) : (
                        <img
                          src={item.storageKey}
                          alt={item.originalName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                      )}

                      {isSelected && (
                        <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-emerald-400 text-black flex items-center justify-center shadow-lg">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="space-y-0.5 text-[11px] font-mono">
                      <p className="text-gray-200 font-bold truncate group-hover:text-cyan-300 transition-colors" title={item.originalName}>
                        {item.originalName}
                      </p>
                      <p className="text-gray-500 text-[10px] truncate">
                        {item.projectTitle ? `📁 ${item.projectTitle}` : '📁 Unassigned'}
                      </p>
                      <p className="text-gray-600 text-[9px]">
                        {(item.size / 1024).toFixed(0)} KB • Neon S3
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between p-4 border-t border-white/10 bg-black/40 text-xs font-mono text-gray-400">
          <span>Click any card to select and apply immediately</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-mono text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

