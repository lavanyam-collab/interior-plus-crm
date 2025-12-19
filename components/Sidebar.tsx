import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Target, 
  BarChart3, 
  Clock, 
  Coffee, 
  Trash2, 
  Settings, 
  PhoneCall, 
  LogOut,
  Sparkles,
  Bell,
  Network
} from 'lucide-react';
import { Role } from '../types';

interface SidebarProps {
  role: Role;
  activePage: string;
  onNavigate: (page: string) => void;
  onLogout: () => void;
  isOpen: boolean;
  deletedCount?: number;
  permissions: string[]; // List of allowed menu IDs for the current user
}

const Sidebar: React.FC<SidebarProps> = ({ role, activePage, onNavigate, onLogout, isOpen, deletedCount = 0, permissions = [] }) => {
  // Define all possible menu items
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'notifications', label: 'Activity & Alerts', icon: Bell },
    { id: 'hierarchy', label: 'Team Hierarchy', icon: Network },
    { id: 'leads', label: 'Leads', icon: Target },
    { id: 'kanban', label: 'Pipeline Board', icon: Sparkles },
    { id: 'callcenter', label: 'Call Center', icon: PhoneCall },
    { id: 'users', label: 'Manage Users', icon: Users },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'activity', label: 'Login/Logout Report', icon: Clock },
    { id: 'breaks', label: 'Break Report', icon: Coffee },
    { id: 'deleted', label: 'Deleted Items', icon: Trash2 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Filter items based on the permissions array passed from App.tsx
  const filteredItems = menuItems.filter(item => permissions.includes(item.id));

  return (
    <aside 
      className={`
        fixed left-0 top-0 z-40 h-screen bg-slate-900 text-white transition-all duration-300 ease-in-out
        ${isOpen ? 'w-64' : 'w-20'} 
        flex flex-col
      `}
    >
      {/* Logo Area */}
      <div className="h-20 flex items-center justify-center border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <span className="font-bold text-white text-xl">IP</span>
            </div>
            {isOpen && (
              <span className="font-bold text-xl tracking-tight">Interior Plus</span>
            )}
          </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 scrollbar-thin">
        {filteredItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`
              w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors group relative
              ${activePage === item.id 
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'}
            `}
          >
            <item.icon size={20} strokeWidth={1.5} className="shrink-0" />
            {isOpen && (
               <div className="flex-1 flex items-center justify-between overflow-hidden">
                  <span className="font-medium text-sm truncate">{item.label}</span>
                  {item.id === 'deleted' && deletedCount > 0 && (
                     <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[1.2rem] text-center ml-2">
                        {deletedCount}
                     </span>
                  )}
               </div>
            )}
            
            {/* Tooltip for collapsed mode */}
            {!isOpen && (
              <div className="absolute left-16 bg-slate-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none flex items-center gap-2">
                {item.label}
                {item.id === 'deleted' && deletedCount > 0 && (
                     <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {deletedCount}
                     </span>
                  )}
              </div>
            )}
          </button>
        ))}
      </nav>

      {/* User Info & Logout */}
      <div className="p-4 border-t border-slate-700">
         <button
            onClick={onLogout}
            className={`
              w-full flex items-center gap-3 px-3 py-2 rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors
            `}
          >
            <LogOut size={20} className="shrink-0" />
            {isOpen && <span className="font-medium text-sm">Logout</span>}
          </button>
      </div>
    </aside>
  );
};

export default Sidebar;