export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

export interface AdminProject {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  award?: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  featured: boolean;
  displayOrder: number;
  githubUrl?: string | null;
  liveDemoUrl?: string | null;
  videoUrl?: string | null;
  videoPoster?: string | null;
  caption?: string | null;
  categoryName?: string;
  technologies: string[];
  coverImage?: string | null;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
}

export interface DashboardStats {
  stats: {
    total: number;
    published: number;
    draft: number;
    archived: number;
    categoriesCount: number;
    technologiesCount: number;
  };
  recentProjects: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    updatedAt: string;
    displayOrder: number;
  }>;
}

export interface OtpChallengeResponse {
  status: 'OTP_REQUIRED';
  challengeId: string;
  maskedEmail: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
  message: string;
}

export const adminApi = {
  async getMe(): Promise<AdminUser | null> {
    try {
      const res = await fetch('/api/admin/auth/me', {
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.admin || null;
    } catch {
      return null;
    }
  },

  async login(
    email: string,
    password: string,
  ): Promise<{ success: boolean; challenge?: OtpChallengeResponse; error?: string }> {
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.message || 'Login failed' };
      }
      return { success: true, challenge: data };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  },

  async verifyOtp(
    challengeId: string,
    code: string,
  ): Promise<{ success: boolean; admin?: AdminUser; error?: string }> {
    try {
      const res = await fetch('/api/admin/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.message || 'Verification failed' };
      }
      return { success: true, admin: data.admin };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  },

  async resendOtp(
    challengeId: string,
  ): Promise<{ success: boolean; newChallengeId?: string; message?: string; error?: string }> {
    try {
      const res = await fetch('/api/admin/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.message || 'Failed to resend code' };
      }
      return {
        success: true,
        newChallengeId: data.challengeId,
        message: data.message,
      };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  },

  async logout(): Promise<void> {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
  },

  async getDashboardStats(): Promise<DashboardStats | null> {
    try {
      const res = await fetch('/api/admin/dashboard/stats');
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async getProjects(status?: string, search?: string): Promise<AdminProject[]> {
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.append('status', status);
    if (search) params.append('search', search);

    const res = await fetch(`/api/admin/projects?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch projects');
    return await res.json();
  },

  async createProject(project: Partial<AdminProject>): Promise<AdminProject> {
    const res = await fetch('/api/admin/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Failed to create project');
    }
    return await res.json();
  },

  async updateProject(id: string, project: Partial<AdminProject>): Promise<AdminProject> {
    const res = await fetch(`/api/admin/projects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Failed to update project');
    }
    return await res.json();
  },

  async updateStatus(id: string, status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'): Promise<void> {
    const res = await fetch(`/api/admin/projects/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed to update status');
  },

  async deleteProject(id: string): Promise<void> {
    const res = await fetch(`/api/admin/projects/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete project');
  },

  async uploadMedia(
    file: File,
    projectId?: string,
    mediaType: 'cover' | 'video' | 'gallery' = 'cover',
    onProgress?: (percent: number) => void,
  ): Promise<{ id: string; storageKey: string; publicUrl: string }> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', file);
      if (projectId) formData.append('projectId', projectId);
      formData.append('mediaType', mediaType);
      formData.append('isCover', String(mediaType === 'cover'));

      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/admin/media/upload');

      if (onProgress && xhr.upload) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percent = Math.round((event.loaded / event.total) * 100);
            onProgress(percent);
          }
        };
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            resolve(data);
          } catch {
            resolve({ id: '', storageKey: '', publicUrl: '' });
          }
        } else {
          try {
            const err = JSON.parse(xhr.responseText);
            reject(new Error(err.message || 'File upload failed'));
          } catch {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        }
      };

      xhr.onerror = () => reject(new Error('Network error during media upload'));
      xhr.send(formData);
    });
  },

  async getMediaLibrary(type?: 'image' | 'video'): Promise<Array<{
    id: string;
    originalName: string;
    storageKey: string;
    bucketName: string;
    mimeType: string;
    size: number;
    createdAt: string;
    projectTitle?: string | null;
  }>> {
    const params = new URLSearchParams();
    if (type) params.append('type', type);
    const res = await fetch(`/api/admin/media?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch media library');
    return await res.json();
  },

  async reorderProjects(items: Array<{ id: string; displayOrder: number }>): Promise<void> {
    await fetch('/api/admin/projects/reorder', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    });
  },
};

