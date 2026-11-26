import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  FileCheck,
  CreditCard,
  QrCode,
  MapPin,
  MessageSquare,
  Bus,
  Compass,
  UserCheck,
  Radio,
  History,
  AlertCircle,
  X
} from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  if (!user) return null;

  const role = user.role.replace('ROLE_', '');

  const passengerLinks = [
    { to: '/passenger/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/passenger/apply', label: 'Apply Bus Pass', icon: FileCheck },
    { to: '/passenger/passes', label: 'My Digital Pass', icon: QrCode },
    { to: '/passenger/track', label: 'Live Bus Tracking', icon: MapPin },
    { to: '/passenger/complaints', label: 'Feedback & Help', icon: MessageSquare },
  ];

  const conductorLinks = [
    { to: '/conductor/dashboard', label: 'My Duty & Shift', icon: LayoutDashboard },
    { to: '/conductor/scan', label: 'Scan Pass QR', icon: QrCode },
    { to: '/conductor/history', label: 'Verification Logs', icon: History },
    { to: '/conductor/gps', label: 'Transmit Bus GPS', icon: Radio },
  ];

  const adminLinks = [
    { to: '/admin/dashboard', label: 'Overview & Stats', icon: LayoutDashboard },
    { to: '/admin/applications', label: 'Pass Approvals', icon: FileCheck },
    { to: '/admin/routes', label: 'Routes & Stops', icon: Compass },
    { to: '/admin/buses', label: 'Bus Fleet', icon: Bus },
    { to: '/admin/duty', label: 'Conductor Duties', icon: UserCheck },
    { to: '/admin/passes', label: 'Pass Registry', icon: CreditCard },
    { to: '/admin/complaints', label: 'Complaints', icon: AlertCircle },
  ];

  const links = role === 'ADMIN' ? adminLinks : role === 'CONDUCTOR' ? conductorLinks : passengerLinks;

  const renderContent = (isMobile = false) => (
    <div className="flex flex-col justify-between h-full">
      <div>
        <div className="pb-4 mb-4 border-b border-gray-100 flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Signed in as</p>
            <p className="font-extrabold text-gray-900 text-sm truncate mt-0.5">{user.fullName}</p>
            <span className="inline-block bg-red-100 text-red-700 text-[10px] px-2 py-0.5 rounded font-extrabold mt-1">
              {role} Portal
            </span>
          </div>
          {isMobile && (
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg shrink-0 transition"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav className="space-y-1">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => {
                  if (isMobile && onClose) onClose();
                }}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                    isActive
                      ? 'bg-red-50 text-red-700 font-bold border-l-4 border-red-700 shadow-sm'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0 text-red-600" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-gray-100">
        <div className="p-3 bg-red-50/80 rounded-xl border border-red-100 text-xs text-red-800">
          <p className="font-bold flex items-center gap-1.5">
            <Bus className="h-3.5 w-3.5 text-red-700" /> Tasgaon Taluka Transit
          </p>
          <p className="text-[11px] text-red-600 mt-0.5">MSRTC Sangli District Division</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-4rem)] p-4 shrink-0 shadow-sm">
        {renderContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex animate-fadeIn">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <aside className="relative w-72 max-w-[85vw] bg-white h-full p-4 flex flex-col justify-between shadow-2xl z-10 overflow-y-auto">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
