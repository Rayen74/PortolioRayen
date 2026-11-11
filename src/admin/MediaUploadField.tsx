import React, { useState, useRef, useEffect } from 'react';
import { Upload, X, Loader2, Play, AlertCircle, FileVideo, ImageIcon, CheckCircle2, Database } from 'lucide-react';
import { adminApi } from './api';
import { S3MediaPickerModal } from './S3MediaPickerModal';

interface MediaUploadFieldProps {
  label: string;
  mediaType: 'cover' | 'video';
  value: string;
  onChange: (url: string) => void;
  projectId?: string;
  placeholder?: string;
}

export const MediaUploadField: React.FC<MediaUploadFieldProps> = ({
  label,
  mediaType,
  value,
  onChange,
  projectId,
  placeholder,
}) => {
  const isVideo = mediaType === 'video';
  const acceptTypes = isVideo
    ? 'video/mp4,video/webm'
    : 'image/jpeg,image/png,image/webp,image/avif,image/gif';

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [s3PickerOpen, setS3PickerOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clean up local preview object URL to prevent memory leaks
  useEffect(() => {
    return () => {
      if (localPreviewUrl && localPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploadSuccess(false);

    // Validate size (Images: 15MB, Videos: 100MB)
    const maxMb = isVideo ? 100 : 15;
    if (file.size > maxMb * 1024 * 1024) {
      setError(`File exceeds maximum size limit of ${maxMb}MB.`);
      return;
    }

    if (localPreviewUrl && localPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(localPreviewUrl);
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setLocalPreviewUrl(objectUrl);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setProgress(0);
    setError(null);
    setUploadSuccess(false);

    try {
      const result = await adminApi.uploadMedia(
        selectedFile,
        projectId,
        isVideo ? 'video' : 'cover',
        (pct) => setProgress(pct),
      );

      const finalUrl = result.publicUrl || result.storageKey;
      onChange(finalUrl);
      setSelectedFile(null);
      setUploadSuccess(true);

      setTimeout(() => setUploadSuccess(false), 4000);
    } catch (err: any) {
      setError(err.message || 'Media upload to Neon S3 failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCancelSelection = () => {
    if (localPreviewUrl && localPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    setSelectedFile(null);
    setLocalPreviewUrl(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClearCurrentValue = () => {
    handleCancelSelection();
    onChange('');
  };

  // Preview source: either newly selected local file OR current URL
  const activePreviewUrl = localPreviewUrl || value;

  return (
    <div className="space-y-2">
      {/* Field Label & Actions */}
      <div className="flex items-center justify-between">
        <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
          {isVideo ? <FileVideo className="w-3.5 h-3.5 text-cyan-400" /> : <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />}
          <span>{label}</span>
        </label>

        <div className="flex items-center gap-2">
          {selectedFile && !uploading && (
            <button
              type="button"
              onClick={handleUpload}
              className="text-[11px] font-mono px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-cyan-400 to-[#00ffaa] text-black font-bold hover:shadow-[0_0_12px_rgba(0,255,255,0.4)] transition-all cursor-pointer flex items-center gap-1"
            >
              <Upload className="w-3 h-3" />
              <span>Confirm Upload</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setS3PickerOpen(true)}
            className="text-[11px] font-mono text-purple-400 hover:text-purple-300 flex items-center gap-1 cursor-pointer transition-colors"
            title="Browse files already stored in Neon S3"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Select from S3</span>
          </button>

          <label className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer">
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Uploading ({progress}%)...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>Choose File</span>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptTypes}
              onChange={handleFileSelect}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Progress Bar during Upload */}
      {uploading && (
        <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden border border-white/10">
          <div
            className="bg-gradient-to-r from-cyan-400 to-[#00ffaa] h-full transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Error or Success notification */}
      {error && (
        <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {uploadSuccess && (
        <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[#00ffaa] text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Uploaded directly to Neon S3 Public Bucket!</span>
        </div>
      )}

      {/* URL Input & Quick Clear */}
      <div className="relative flex items-center">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || (isVideo ? 'https://... or /assets/demo.mp4' : 'https://... or Neon S3 Public URL')}
          className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400 font-mono pr-8"
        />
        {value && (
          <button
            type="button"
            onClick={handleClearCurrentValue}
            title="Clear media"
            className="absolute right-2.5 text-gray-500 hover:text-rose-400 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Media Preview Player/Thumbnail */}
      {activePreviewUrl && (
        <div className="relative rounded-xl border border-white/15 bg-black/40 overflow-hidden p-2 flex items-center gap-3">
          {isVideo ? (
            <div className="relative w-36 h-20 rounded-lg overflow-hidden bg-black flex-shrink-0 border border-white/10">
              <video
                src={activePreviewUrl}
                controls
                muted
                preload="metadata"
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-white/5 flex-shrink-0 border border-white/10">
              <img
                src={activePreviewUrl}
                alt="Preview"
                className="w-full h-full object-cover"
                onError={(e) => ((e.target as any).style.display = 'none')}
              />
            </div>
          )}

          <div className="flex-1 min-w-0 text-xs font-mono">
            {selectedFile ? (
              <div>
                <p className="text-cyan-300 font-bold truncate">{selectedFile.name}</p>
                <p className="text-gray-400 text-[10px]">
                  Local file ready • {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
                <p className="text-[#00ffaa] text-[10px] mt-0.5">Click "Confirm Upload" above</p>
              </div>
            ) : (
              <div>
                <p className="text-gray-300 font-medium truncate">{activePreviewUrl}</p>
                <p className="text-gray-500 text-[10px]">
                  {activePreviewUrl.includes('neon.tech') ? '⚡ Live Neon Object Storage S3' : 'Static / External URL'}
                </p>
              </div>
            )}
          </div>

          {selectedFile && (
            <button
              type="button"
              onClick={handleCancelSelection}
              title="Cancel local selection"
              className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-gray-400 hover:text-rose-400 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Neon S3 Media Picker Modal */}
      <S3MediaPickerModal
        isOpen={s3PickerOpen}
        onClose={() => setS3PickerOpen(false)}
        onSelect={(url) => {
          handleCancelSelection();
          onChange(url);
        }}
        mediaType={mediaType}
        currentValue={value}
      />
    </div>
  );
};
