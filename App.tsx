import React, { useState, useEffect, useRef } from 'react';
import { User, Lead, AuthState, Role, GranularPermissions, CallLog } from './types';
import { MOCK_USERS, MOCK_LEADS, MOCK_CALLS } from './constants';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import Reports from './pages/Reports';
import DeletedItems from './pages/DeletedItems';
import UsersPage from './pages/Users';
import LoginLogoutReport from './pages/LoginLogoutReport';
import BreakReport from './pages/BreakReport';
import SettingsPage from './pages/Settings'; 
import CallCenter from './pages/CallCenter';
import NotificationsPage from './pages/Notifications';
import Hierarchy from './pages/Hierarchy'; // Imported Hierarchy Page
import { Bell, Search, Menu, LogIn, KeyRound, X, Send, Bot, User as UserIcon, MessageSquare, Check, Sparkles as SparklesIcon, Loader2, FileText, Download, FileSpreadsheet, Trash2, AlertTriangle, AlertCircle, Phone, Mail } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

const App: React.FC = () => {
  const [auth, setAuth] = useState<AuthState>({
    user: null,
    isAuthenticated: false
  });
  
  // App Data State
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [deletedUsers, setDeletedUsers] = useState<User[]>([]);
  const [leads, setLeads] = useState<Lead[]>(MOCK_LEADS);
  const [deletedLeads, setDeletedLeads] = useState<Lead[]>([]);
  const [callHistory, setCallHistory] = useState<CallLog[]>(MOCK_CALLS);
  
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // --- Permission States ---
  
  // 1. Sidebar Visibility Permissions (Default Roles)
  // Added 'hierarchy' to OWNER and MANAGER
  const [rolePermissions, setRolePermissions] = useState<Record<Role, string[]>>({
    OWNER: ['dashboard', 'notifications', 'hierarchy', 'leads', 'kanban', 'callcenter', 'users', 'reports', 'activity', 'breaks', 'deleted', 'settings'],
    MANAGER: ['dashboard', 'notifications', 'hierarchy', 'leads', 'kanban', 'callcenter', 'users', 'reports', 'activity', 'breaks', 'settings'],
    AGENT: ['dashboard', 'notifications', 'leads', 'kanban', 'callcenter']
  });

  // 2. Granular Action Permissions (Default Roles)
  const [granularPermissions, setGranularPermissions] = useState<Record<Role, GranularPermissions>>({
    OWNER: {
        dashboard: { view_revenue: true, view_team_stats: true, view_details: true },
        notifications: { clear_all: true },
        leads: { create: true, edit: true, delete: true, import: true, assign_agent: true, view_all: true, view_details: true },
        kanban: { drag_drop: true },
        callcenter: { make_calls: true, listen_recordings: true, view_all_history: true },
        users: { create: true, delete: true, view_managers: true, edit_managers: true, view_agents: true, edit_agents: true, manage_credentials: true },
        reports: { view_financials: true, export: true, view_details: true },
        activity: { view_all: true, export: true, view_details: true },
        breaks: { view_all: true, export: true, view_details: true },
        deleted: { view_page: true, restore: true, permanent_delete: true, view_details: true },
        settings: { 
            view_company_profile: true, edit_company_profile: true,
            view_access_control: true, edit_access_control: true,
            view_notification_config: true, edit_notification_config: true
        }
    },
    MANAGER: {
        dashboard: { view_revenue: true, view_team_stats: true, view_details: true },
        notifications: { clear_all: true },
        leads: { create: true, edit: true, delete: false, import: true, assign_agent: true, view_all: true, view_details: true },
        kanban: { drag_drop: true },
        callcenter: { make_calls: true, listen_recordings: true, view_all_history: true },
        users: { create: true, delete: false, view_managers: true, edit_managers: false, view_agents: true, edit_agents: true, manage_credentials: false }, 
        reports: { view_financials: true, export: true, view_details: true },
        activity: { view_all: true, export: false, view_details: true },
        breaks: { view_all: true, export: false, view_details: true },
        deleted: { view_page: false, restore: false, permanent_delete: false, view_details: false },
        settings: { 
            view_company_profile: true, edit_company_profile: false,
            view_access_control: true, edit_access_control: false,
            view_notification_config: true, edit_notification_config: false
        }
    },
    AGENT: {
        dashboard: { view_revenue: false, view_team_stats: false, view_details: false },
        notifications: { clear_all: false },
        leads: { create: true, edit: true, delete: false, import: false, assign_agent: false, view_all: false, view_details: true },
        kanban: { drag_drop: true },
        callcenter: { make_calls: true, listen_recordings: false, view_all_history: false },
        users: { create: false, delete: false, view_managers: false, edit_managers: false, view_agents: false, edit_agents: false, manage_credentials: false },
        reports: { view_financials: false, export: false, view_details: false },
        activity: { view_all: false, export: false, view_details: false },
        breaks: { view_all: false, export: false, view_details: false },
        deleted: { view_page: false, restore: false, permanent_delete: false, view_details: false },
        settings: { 
            view_company_profile: false, edit_company_profile: false,
            view_access_control: false, edit_access_control: false,
            view_notification_config: false, edit_notification_config: false
        }
    }
  });

  const handleUpdateGranularPermission = (role: Role, module: string, action: string, value: boolean) => {
      setGranularPermissions(prev => ({
          ...prev,
          [role]: {
              ...prev[role],
              [module]: {
                  ...(prev[role][module] || {}),
                  [action]: value
              }
          }
      }));
  };
  
  const handleAddCallLog = (log: CallLog) => {
      setCallHistory(prev => [log, ...prev]);
  };

  // Search State
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchResults, setSearchResults] = useState<{leads: Lead[], users: User[]}>({ leads: [], users: [] });
  const [pageSearchTerm, setPageSearchTerm] = useState('');
  const searchRef = useRef<HTMLDivElement>(null);

  // Delete Modal State (Leads)
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);

  // Delete Modal State (Users)
  const [showUserDeleteModal, setShowUserDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState('');

  // AI & Notification State
  const [showAI, setShowAI] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'ai', text: string}[]>([
    { role: 'ai', text: "Hi! I'm your CRM assistant. How can I help you manage your leads or reports today?" }
  ]);
  const notificationRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Mock Notifications
  const [notifications, setNotifications] = useState([
    { id: 1, text: 'New lead assigned: Sarah Jones', time: '5m ago', read: false, type: 'lead' },
    { id: 2, text: 'Meeting reminder: 2:00 PM', time: '1h ago', read: false, type: 'alert' },
    { id: 3, text: 'Monthly sales report generated', time: '2h ago', read: true, type: 'info' },
    { id: 4, text: 'Agent Vikram closed a deal!', time: '1d ago', read: true, type: 'success' },
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  // Restore session from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('interiorPlusUser');
    if (storedUser) {
        try {
            const parsedUser = JSON.parse(storedUser);
            // Verify user still exists in current user list
            const validUser = users.find(u => u.id === parsedUser.id);
            if (validUser) {
                setAuth({ user: validUser, isAuthenticated: true });
                setLoginEmail(validUser.email); // Pre-fill email for convenience if they log out
            } else {
                localStorage.removeItem('interiorPlusUser');
            }
        } catch (e) {
            localStorage.removeItem('interiorPlusUser');
        }
    }
  }, [users]);

  // Global Search Logic
  useEffect(() => {
    if (globalSearch.trim().length > 1) {
      const lowerTerm = globalSearch.toLowerCase();
      
      const matchingLeads = leads.filter(l => 
        l.name.toLowerCase().includes(lowerTerm) || 
        l.email.toLowerCase().includes(lowerTerm) ||
        l.phone.includes(lowerTerm) ||
        l.location.toLowerCase().includes(lowerTerm) ||
        l.projectType.toLowerCase().includes(lowerTerm) ||
        l.budget.toLowerCase().includes(lowerTerm) ||
        l.status.toLowerCase().includes(lowerTerm)
      ).slice(0, 5);
      
      const matchingUsers = users.filter(u => 
        u.name.toLowerCase().includes(lowerTerm) || 
        u.role.toLowerCase().includes(lowerTerm) ||
        u.email.toLowerCase().includes(lowerTerm) ||
        u.designation?.toLowerCase().includes(lowerTerm)
      ).slice(0, 3);
      
      setSearchResults({ leads: matchingLeads, users: matchingUsers });
    } else {
      setSearchResults({ leads: [], users: [] });
    }
  }, [globalSearch, leads, users]);

  // Click outside to close notifications and search dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setGlobalSearch(''); 
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Lock body scroll when AI modal is open
  useEffect(() => {
    if (showAI || showDeleteModal || showUserDeleteModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [showAI, showDeleteModal, showUserDeleteModal]);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, showAI, isAiThinking]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const user = users.find(u => u.email.toLowerCase() === loginEmail.toLowerCase());
    
    if (user) {
        if (user.password && user.password !== loginPassword) {
            setLoginError('Invalid password.'); // Removed "Default is 1234"
            return;
        }
        
        if (user.status === 'inactive') {
            setLoginError('This account has been deactivated.');
            return;
        }

        // Handle persistent login
        if (rememberMe) {
            localStorage.setItem('interiorPlusUser', JSON.stringify(user));
        } else {
            localStorage.removeItem('interiorPlusUser');
        }

        setAuth({ user, isAuthenticated: true });
        setActivePage('dashboard');
    } else {
        setLoginError('User not found.');
    }
  };

  const handleLogout = () => {
    setAuth({ user: null, isAuthenticated: false });
    localStorage.removeItem('interiorPlusUser'); // Clear persistence on logout
    setLoginPassword('');
    setLoginError('');
  };

  const handleAddLead = (lead: Lead) => {
    setLeads([lead, ...leads]);
  };

  const handleImportLeads = (newLeads: Lead[]) => {
    setLeads([...newLeads, ...leads]);
  };

  const handleUpdateLead = (updatedLead: Lead) => {
    setLeads(leads.map(l => l.id === updatedLead.id ? updatedLead : l));
  };

  const handleAddUser = (user: User) => {
    setUsers([...users, user]);
    setNotifications(prev => [{ id: Date.now(), text: `New user ${user.name} added`, time: 'Just now', read: false, type: 'success' }, ...prev]);
  };

  const handleUpdateUser = (updatedUser: User) => {
    // Functional update to support multiple rapid updates (e.g. bulk hierarchy assignment)
    setUsers(prevUsers => prevUsers.map(u => u.id === updatedUser.id ? updatedUser : u));
    
    // If the logged-in user is updating their own profile, update the auth state immediately
    if (auth.user && auth.user.id === updatedUser.id) {
        setAuth(prev => ({ ...prev, user: updatedUser }));
        // Also update local storage if they are "remembered"
        if (localStorage.getItem('interiorPlusUser')) {
            localStorage.setItem('interiorPlusUser', JSON.stringify(updatedUser));
        }
    }

    setNotifications(prev => [{ id: Date.now(), text: `User profile updated for ${updatedUser.name}`, time: 'Just now', read: false, type: 'info' }, ...prev]);
  };

  const initiateDeleteUser = (user: User) => {
    setUserToDelete(user);
    setShowUserDeleteModal(true);
  };

  const confirmDeleteUser = () => {
    if (userToDelete) {
        setDeletedUsers(prev => [userToDelete, ...prev]);
        setUsers(users.filter(u => u.id !== userToDelete.id));
        setNotifications(prev => [{ id: Date.now(), text: `User ${userToDelete.name} moved to deleted items`, time: 'Just now', read: false, type: 'alert' }, ...prev]);
        setShowUserDeleteModal(false);
        setUserToDelete(null);
    }
  };

  const handleRestoreUser = (id: string) => {
    const userToRestore = deletedUsers.find(u => u.id === id);
    if (userToRestore) {
        setUsers(prev => [...prev, userToRestore]);
        setDeletedUsers(prev => prev.filter(u => u.id !== id));
        setNotifications(prev => [{ id: Date.now(), text: `User ${userToRestore.name} restored successfully`, time: 'Just now', read: false, type: 'success' }, ...prev]);
    }
  };

  const handlePermanentDeleteUser = (id: string) => {
      setDeletedUsers(prev => prev.filter(u => u.id !== id));
  };

  const initiateDeleteLead = (lead: Lead) => {
    setLeadToDelete(lead);
    setShowDeleteModal(true);
  };

  const confirmDeleteLead = () => {
    if (!leadToDelete) return;
    setDeletedLeads(prev => [leadToDelete, ...prev]);
    setLeads(prev => prev.filter(l => l.id !== leadToDelete.id));
    setNotifications(prev => [{ id: Date.now(), text: `Lead "${leadToDelete.name}" moved to trash`, time: 'Just now', read: false, type: 'alert' }, ...prev]);
    setShowDeleteModal(false);
    setLeadToDelete(null);
  };

  const handleRestoreLead = (id: string) => {
    const leadToRestore = deletedLeads.find(l => l.id === id);
    if (leadToRestore) {
      setLeads(prev => [leadToRestore, ...prev]);
      setDeletedLeads(prev => prev.filter(l => l.id !== id));
      setNotifications(prev => [{ id: Date.now(), text: `Lead "${leadToRestore.name}" restored`, time: 'Just now', read: false, type: 'success' }, ...prev]);
    }
  };

  const handlePermanentDelete = (id: string) => {
    setDeletedLeads(prev => prev.filter(l => l.id !== id));
  };

  // Notification Handlers
  const handleClearNotifications = () => {
    setNotifications([]);
  };

  const handleMarkRead = (id: number) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = { role: 'user' as const, text: chatInput };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsAiThinking(true);

    try {
      if (process.env.API_KEY) {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const systemInstruction = `You are a CRM assistant. Reply concisely.`;
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: userMsg.text,
          config: { systemInstruction }
        });
        setChatMessages(prev => [...prev, { role: 'ai', text: response.text }]);
      } else {
        setTimeout(() => {
             setChatMessages(prev => [...prev, { role: 'ai', text: "I'm in demo mode (no API key). But I can tell you that granular permissions are now active!" }]);
        }, 1000);
      }
    } catch (error) {
       console.error(error);
    } finally {
      setIsAiThinking(false);
    }
  };

  if (!auth.isAuthenticated) {
     const matchedUser = users.find(u => u.email.toLowerCase() === loginEmail.toLowerCase());
     const loginTitle = matchedUser 
        ? `${matchedUser.role.charAt(0).toUpperCase() + matchedUser.role.slice(1).toLowerCase()} Login` 
        : "Interior Plus Login";

     return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-100">
        <div className="min-h-full flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden my-8">
             <div className="bg-indigo-600 p-8 text-center flex flex-col items-center">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-lg">
                    <span className="text-3xl font-bold text-indigo-600">IP</span>
                </div>
                <h1 className="text-2xl font-bold text-white mb-2">{loginTitle}</h1>
                <p className="text-indigo-100 text-sm">Professional Lead Management System</p>
             </div>
             
             <div className="p-8">
                <form onSubmit={handleLogin} className="space-y-5" action="#" method="POST">
                   {loginError && (
                       <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg flex items-center gap-2">
                           <AlertCircle size={16} /> {loginError}
                       </div>
                   )}
                   <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="email">Email Address</label>
                      <div className="relative">
                        <UserIcon size={18} className="absolute left-3 top-2.5 text-slate-400" />
                        <input 
                            id="email"
                            type="email" 
                            name="email"
                            autoComplete="username"
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            placeholder="name@company.com"
                            />
                      </div>
                   </div>
                   <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="password">Password</label>
                      <div className="relative">
                        <KeyRound size={18} className="absolute left-3 top-2.5 text-slate-400" />
                        <input 
                            id="password"
                            type="password" 
                            name="password"
                            autoComplete="current-password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            placeholder="••••••••"
                            />
                      </div>
                   </div>

                   <div className="flex items-center">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input 
                          type="checkbox" 
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="text-sm text-slate-600">Remember me</span>
                      </label>
                   </div>

                   <button 
                     type="submit" 
                     className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2"
                   >
                     <LogIn size={18} />
                     Sign In
                   </button>
                </form>
             </div>
          </div>
        </div>
      </div>
    );
  }

  // --- PERMISSION RESOLUTION LOGIC ---
  const currentUser = auth.user!;
  
  // 1. Sidebar Permissions
  const effectiveRolePermissions = (currentUser.useCustomPermissions && currentUser.customRolePermissions) 
      ? currentUser.customRolePermissions 
      : rolePermissions[currentUser.role];

  // 2. Granular Permissions
  const effectiveGranularPermissions = (currentUser.useCustomPermissions && currentUser.customGranularPermissions)
      ? currentUser.customGranularPermissions
      : granularPermissions[currentUser.role];

  // Get current user's specific action permissions for each module
  const perms = effectiveGranularPermissions || {};

  // Logic to filter data based on permissions
  const visibleLeads = perms.leads?.view_all 
      ? leads 
      : leads.filter(l => l.assignedTo === currentUser.id);

  const visibleUsers = users.filter(u => {
      if (u.id === currentUser.id) return true;
      if (u.managerId === currentUser.id) return true; // Direct reports always visible
      
      const p = perms.users || {};
      // If user is OWNER/Admin type, assume visibility unless restricted? 
      // For this logic, we strictly follow the new keys.
      if (u.role === 'OWNER') return true; 
      if (u.role === 'MANAGER') return !!p.view_managers;
      if (u.role === 'AGENT') return !!p.view_agents;
      
      return !!p.view_all; // Legacy fallback
  });

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar 
        role={currentUser.role} 
        activePage={activePage} 
        onNavigate={setActivePage} 
        onLogout={handleLogout}
        isOpen={sidebarOpen}
        deletedCount={deletedLeads.length + deletedUsers.length}
        permissions={effectiveRolePermissions}
      />
      
      <div className={`flex-1 flex flex-col h-screen overflow-hidden transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-20'}`}>
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-10 shrink-0 relative">
           <div className="flex items-center gap-4">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 hover:bg-slate-100 rounded-lg text-slate-600">
                 <Menu size={20}/>
              </button>
              <div className="hidden md:flex items-center relative w-80" ref={searchRef}>
                 <Search size={16} className="absolute left-3 text-slate-400"/>
                 <input 
                   type="text" 
                   value={globalSearch}
                   onChange={(e) => setGlobalSearch(e.target.value)}
                   placeholder="Search..." 
                   className="w-full pl-9 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                 />
              </div>
           </div>

           <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowNotifications(!showNotifications)} 
                className="relative p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white ring-1 ring-white"></span>
                )}
              </button>

              <button onClick={() => setShowAI(true)} className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-full text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-95">
                 <SparklesIcon size={16} /> Ask AI
              </button>
              <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
                 <div className="text-right hidden md:block">
                    <p className="text-sm font-bold text-slate-800">{currentUser.name}</p>
                    <p className="text-xs text-slate-500 capitalize">{currentUser.role.toLowerCase()}</p>
                 </div>
                 <img src={currentUser.avatar} alt="Profile" className="w-10 h-10 rounded-full border-2 border-indigo-100" />
              </div>
           </div>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div ref={notificationRef} className="absolute top-16 right-6 w-80 bg-white rounded-xl shadow-2xl border border-slate-100 z-50 overflow-hidden animate-fade-in origin-top-right">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="font-bold text-slate-800">Notifications</h3>
                    <button onClick={() => { setActivePage('notifications'); setShowNotifications(false); }} className="text-xs text-indigo-600 font-bold hover:underline">View All</button>
                </div>
                <div className="max-h-[300px] overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.slice(0, 5).map(n => (
                        <div key={n.id} onClick={() => { handleMarkRead(n.id); setShowNotifications(false); setActivePage('notifications'); }} className={`p-3 border-b border-slate-50 hover:bg-slate-50 cursor-pointer flex gap-3 ${n.read ? 'opacity-60' : ''}`}>
                            <div className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${n.type === 'alert' ? 'bg-amber-500' : n.type === 'success' ? 'bg-green-500' : 'bg-indigo-500'}`}></div>
                            <div>
                              <p className="text-sm text-slate-800 font-medium leading-tight">{n.text}</p>
                              <p className="text-xs text-slate-400 mt-1">{n.time}</p>
                            </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-8 text-center text-slate-400 text-sm">No notifications</div>
                    )}
                </div>
              </div>
            )}
        </header>

        <main className="flex-1 overflow-hidden bg-slate-50 relative flex flex-col">
          {activePage === 'dashboard' && <Dashboard user={currentUser} leads={visibleLeads} permissions={perms.dashboard} />}
          {activePage === 'leads' && (
            <Leads 
              leads={visibleLeads} 
              users={visibleUsers} 
              callHistory={callHistory}
              onAddLead={handleAddLead} 
              onImportLeads={handleImportLeads} 
              onUpdateLead={handleUpdateLead} 
              onDeleteLead={initiateDeleteLead} 
              initialSearch={pageSearchTerm}
              permissions={perms.leads} 
            />
          )}
          {activePage === 'kanban' && (
             <div className="h-full">
                <Leads 
                   leads={visibleLeads} 
                   users={visibleUsers} 
                   callHistory={callHistory}
                   onAddLead={handleAddLead} 
                   onImportLeads={handleImportLeads} 
                   onUpdateLead={handleUpdateLead} 
                   onDeleteLead={initiateDeleteLead} 
                   initialSearch={pageSearchTerm}
                   permissions={perms.leads} 
                />
             </div>
          )}
          {activePage === 'users' && (
            <UsersPage 
                users={visibleUsers} 
                currentUser={currentUser} 
                onAddUser={handleAddUser} 
                onUpdateUser={handleUpdateUser} 
                onDeleteUser={initiateDeleteUser} 
                initialSearch={pageSearchTerm}
                permissions={perms.users}
                // Pass default configs for user setup
                defaultRolePermissions={rolePermissions}
                defaultGranularPermissions={granularPermissions}
            />
          )}
          {activePage === 'hierarchy' && (
            <Hierarchy 
              users={visibleUsers} 
              currentUser={currentUser}
              onUpdateUser={handleUpdateUser}
            />
          )}
          {activePage === 'reports' && <Reports permissions={perms.reports} />}
          {activePage === 'activity' && <LoginLogoutReport users={visibleUsers} permissions={perms.activity} currentUser={currentUser} />}
          {activePage === 'breaks' && <BreakReport users={visibleUsers} permissions={perms.breaks} currentUser={currentUser} />}
          {activePage === 'notifications' && (
            <NotificationsPage 
                notifications={notifications}
                onClearAll={handleClearNotifications}
                onMarkAsRead={handleMarkRead}
                onMarkAllRead={handleMarkAllRead}
                permissions={perms.notifications}
            />
          )}
          {activePage === 'settings' && (
              <SettingsPage 
                users={users}
                rolePermissions={rolePermissions} 
                granularPermissions={granularPermissions}
                onUpdatePermissions={setRolePermissions} 
                onUpdateGranularPermissions={handleUpdateGranularPermission}
                currentUserRole={currentUser.role} 
                currentUser={currentUser}
                onUpdateUser={handleUpdateUser}
              />
          )}
          {activePage === 'callcenter' && (
            <CallCenter 
                leads={visibleLeads} 
                currentUser={currentUser} 
                permissions={perms.callcenter} 
                callHistory={callHistory}
                onAddCallLog={handleAddCallLog}
            />
          )}
          {activePage === 'deleted' && (
            <DeletedItems 
              deletedLeads={deletedLeads} 
              onRestore={handleRestoreLead} 
              onPermanentDelete={handlePermanentDelete}
              deletedUsers={deletedUsers}
              onRestoreUser={handleRestoreUser}
              onPermanentDeleteUser={handlePermanentDeleteUser}
              permissions={perms.deleted}
            />
          )}
        </main>
      </div>

      {/* Delete Confirmation Modal (Lead) */}
      {showDeleteModal && leadToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-4">
           <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-scale-in">
              <div className="p-6 text-center">
                 <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Trash2 size={32} className="text-red-500" />
                 </div>
                 <h3 className="text-xl font-bold text-slate-800 mb-2">Delete Lead?</h3>
                 <p className="text-slate-500 text-sm mb-6">
                    Are you sure you want to move <strong>{leadToDelete.name}</strong> to the Deleted Items?
                 </p>
                 <div className="flex gap-3">
                    <button onClick={() => setShowDeleteModal(false)} className="flex-1 py-2.5 border border-slate-200 text-slate-700 rounded-lg font-medium">Cancel</button>
                    <button onClick={confirmDeleteLead} className="flex-1 py-2.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700">Yes, Delete</button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* User Delete Modal */}
      {showUserDeleteModal && userToDelete && (
         <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-4">
             <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-scale-in">
                 <div className="p-6 text-center">
                     <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                         <Trash2 size={32} className="text-red-500" />
                     </div>
                     <h3 className="text-xl font-bold text-slate-800 mb-2">Remove User?</h3>
                     <div className="flex gap-3">
                        <button onClick={() => setShowUserDeleteModal(false)} className="flex-1 py-2.5 border border-slate-200 text-slate-700 rounded-lg font-medium">Cancel</button>
                        <button onClick={confirmDeleteUser} className="flex-1 py-2.5 bg-red-600 text-white rounded-lg font-medium">Remove</button>
                     </div>
                 </div>
             </div>
         </div>
      )}
      
      {/* AI Chat (Placeholder Structure) */}
      {showAI && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
           <div className="bg-white rounded-2xl w-full max-w-lg h-[600px] flex flex-col">
              <div className="p-4 border-b flex justify-between">
                 <h3>AI Assistant</h3>
                 <button onClick={() => setShowAI(false)}><X/></button>
              </div>
              <div className="flex-1 p-4 bg-slate-50">
                 {/* Chat messages */}
                 {chatMessages.map((m, i) => <div key={i} className="mb-2">{m.text}</div>)}
              </div>
              <form onSubmit={handleSendMessage} className="p-4 border-t">
                 <input value={chatInput} onChange={e => setChatInput(e.target.value)} className="border p-2 w-full rounded" placeholder="Type..." />
              </form>
           </div>
        </div>
      )}

    </div>
  );
};

export default App;