import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';
import { useAuth } from '../context/AuthContext';
import { Menu, Shield, ChevronRight } from 'lucide-react';

const DashboardLayout = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  const role = user?.role ? user.role.replace('ROLE_', '') : 'PORTAL';

  return (
    <div className="min-h-screen flex flex-col bg-gray-100/70 text-gray-900">
      <Navbar />

      {/* Mobile Portal Navigation Bar (< md screens) */}
      <div className="md:hidden bg-white border-b border-gray-200 px-3.5 py-2.5 flex items-center justify-between shadow-xs sticky top-16 z-30">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="flex items-center gap-2 text-xs font-bold text-gray-800 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition"
        >
          <Menu className="h-4 w-4 text-red-700" />
          <span>Dashboard Menu</span>
        </button>

        <div className="flex items-center gap-1.5 text-xs">
          <span className="font-semibold text-gray-600 truncate max-w-[120px]">
            {user?.fullName?.split(' ')[0]}
          </span>
          <span className="bg-yellow-400 text-gray-950 font-black text-[9px] px-1.5 py-0.5 rounded uppercase">
            {role}
          </span>
        </div>
      </div>

      <div className="flex-1 flex max-w-7xl w-full mx-auto min-w-0">
        <Sidebar isOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} />
        <main className="flex-1 p-3 sm:p-6 lg:p-8 min-w-0 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
