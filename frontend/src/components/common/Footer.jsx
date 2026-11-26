import React from 'react';
import { Link } from 'react-router-dom';
import { Bus, MapPin, Phone, Mail, ShieldCheck } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-gray-300 pt-12 pb-8 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Col 1: About */}
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center space-x-2 text-white">
              <Bus className="h-6 w-6 text-red-500" />
              <span className="font-bold text-lg">SmartBusPass - Tasgaon Taluka</span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed max-w-md">
              A dedicated digital pass issuance, conductor QR verification, and live bus GPS tracking system engineered specifically for rural and suburban commuters across Tasgaon Taluka, Sangli District.
            </p>
            <div className="flex items-center gap-2 text-xs text-green-400 bg-gray-800/80 px-3 py-1.5 rounded-md border border-gray-700 w-fit">
              <ShieldCheck className="h-4 w-4" /> MSRTC Tasgaon Taluka Smart Transit System
            </div>
          </div>

          {/* Col 2: Portals & Logins */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-3 uppercase tracking-wider">Transit Portals</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link to="/login/conductor" className="hover:text-yellow-400 transition">
                  Conductor Sign In
                </Link>
              </li>
              <li>
                <Link to="/login/passenger" className="hover:text-yellow-400 transition">
                  Passenger Sign In
                </Link>
              </li>
              <li>
                <Link to="/login/admin" className="hover:text-yellow-400 transition">
                  Admin Portal
                </Link>
              </li>
              <li>
                <Link to="/register/conductor" className="hover:text-yellow-400 transition">
                  Conductor Self-Registration
                </Link>
              </li>
              <li>
                <Link to="/register/passenger" className="hover:text-yellow-400 transition">
                  Passenger Pass Application
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="hover:text-yellow-400 transition">
                  Account Recovery Helpdesk
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Contact Tasgaon Depot */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-3 uppercase tracking-wider">Tasgaon Depot Info</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-red-400 shrink-0" />
                <span>Shivaji Chowk, Tasgaon, Sangli - 416312</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-red-400 shrink-0" />
                <span>Depot Helpline: 02346-240022</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-red-400 shrink-0" />
                <span>support@tasgaonbus.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-gray-800 flex flex-col md:flex-row items-center justify-between text-xs text-gray-500">
          <p>© {new Date().getFullYear()} SmartBusPass-Tasgaon. Built for Tasgaon Taluka Commuters.</p>
          <p className="mt-2 md:mt-0">MSRTC Sangli Division – Tasgaon Depot Smart Transport Management</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
