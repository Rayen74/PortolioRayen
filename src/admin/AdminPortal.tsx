import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminLogin } from './AdminLogin';
import { AdminDashboard } from './AdminDashboard';
import { AdminUser, adminApi } from './api';

interface AdminPortalProps {
  onBackToPortfolio: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ onBackToPortfolio }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      const user = await adminApi.getMe();
      setAdmin(user);
      setLoading(false);
    };
    checkSession();
  }, []);

  const handleLogout = async () => {
    await adminApi.logout();
    setAdmin(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#04060f] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mx-auto mb-3" />
          <p className="text-xs font-mono text-gray-400">Verifying secure admin session...</p>
        </div>
      </div>
    );
  }

  if (!admin) {
    return (
      <AdminLogin
        onLoginSuccess={(user) => setAdmin(user)}
        onBackToPortfolio={onBackToPortfolio}
      />
    );
  }

  return (
    <AdminDashboard
      admin={admin}
      onLogout={handleLogout}
      onViewPortfolio={onBackToPortfolio}
    />
  );
};

export default AdminPortal;

