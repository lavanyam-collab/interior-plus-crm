import React, { useState } from 'react';
import { Bell, Check, Trash2, Info, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

interface Notification {
  id: number;
  text: string;
  time: string;
  read: boolean;
  type: string; // 'lead', 'alert', 'info', 'success'
}

interface NotificationsPageProps {
  notifications: Notification[];
  onClearAll: () => void;
  onMarkAsRead: (id: number) => void;
  onMarkAllRead: () => void;
  permissions?: Record<string, boolean>;
}

const NotificationsPage: React.FC<NotificationsPageProps> = ({ 
  notifications, 
  onClearAll, 
  onMarkAsRead, 
  onMarkAllRead,
  permissions = { clear_all: false }
}) => {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const filtered = filter === 'all' 
    ? notifications 
    : notifications.filter(n => !n.read);

  const getIcon = (type: string) => {
    switch(type) {
      case 'success': return <CheckCircle size={20} className="text-green-500" />;
      case 'alert': return <AlertTriangle size={20} className="text-amber-500" />;
      case 'lead': return <Bell size={20} className="text-indigo-500" />;
      default: return <Info size={20} className="text-blue-500" />;
    }
  };

  const getBgColor = (type: string) => {
    switch(type) {
      case 'success': return 'bg-green-50';
      case 'alert': return 'bg-amber-50';
      case 'lead': return 'bg-indigo-50';
      default: return 'bg-blue-50';
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 animate-fade-in bg-slate-50">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Activity & Alerts</h1>
            <p className="text-slate-500">Stay updated with system events and reminders.</p>
          </div>
          <div className="flex gap-3">
             <div className="flex bg-white rounded-lg p-1 border border-slate-200">
                <button 
                  onClick={() => setFilter('all')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${filter === 'all' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  All
                </button>
                <button 
                  onClick={() => setFilter('unread')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${filter === 'unread' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Unread
                </button>
             </div>
             
             <button 
                onClick={onMarkAllRead}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-medium text-sm transition-colors"
             >
                <Check size={16} /> Mark all read
             </button>
             
             {permissions.clear_all && (
                <button 
                  onClick={onClearAll}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-red-600 rounded-lg hover:bg-red-50 font-medium text-sm transition-colors"
                >
                  <Trash2 size={16} /> Clear
                </button>
             )}
          </div>
        </div>

        <div className="space-y-4">
          {filtered.length > 0 ? (
            filtered.map((notification) => (
              <div 
                key={notification.id} 
                onClick={() => onMarkAsRead(notification.id)}
                className={`group relative p-4 rounded-xl border transition-all cursor-pointer ${notification.read ? 'bg-white border-slate-100' : 'bg-white border-indigo-100 shadow-sm'}`}
              >
                 {!notification.read && (
                    <div className="absolute top-4 right-4 w-2 h-2 bg-indigo-500 rounded-full"></div>
                 )}
                 <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${getBgColor(notification.type)}`}>
                       {getIcon(notification.type)}
                    </div>
                    <div className="flex-1">
                       <h3 className={`text-sm font-semibold ${notification.read ? 'text-slate-700' : 'text-slate-900'}`}>{notification.text}</h3>
                       <div className="flex items-center gap-2 mt-1">
                          <Clock size={12} className="text-slate-400" />
                          <span className="text-xs text-slate-500">{notification.time}</span>
                       </div>
                    </div>
                 </div>
              </div>
            ))
          ) : (
            <div className="text-center py-20 bg-white rounded-xl border border-slate-100">
               <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Bell size={24} className="text-slate-300" />
               </div>
               <h3 className="text-lg font-medium text-slate-800">No notifications</h3>
               <p className="text-slate-500 text-sm">You're all caught up!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;