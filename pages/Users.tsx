import React, { useState, useRef, useEffect } from 'react';
import { User, Role, PermissionConfig, GranularPermissions } from '../types';
import { Search, Plus, Mail, Phone, MapPin, MoreHorizontal, Edit, Trash2, Briefcase, User as UserIcon, X, Camera, Check, Eye, EyeOff, Lock, Shield, CheckCircle2, Circle, ChevronDown, ChevronRight, Layout, Network, Link2, Link2Off } from 'lucide-react';

interface UsersPageProps {
  users: User[];
  currentUser: User;
  onAddUser: (user: User) => void;
  onUpdateUser: (user: User) => void;
  onDeleteUser: (user: User) => void;
  initialSearch?: string;
  permissions?: Partial<PermissionConfig>;
  defaultRolePermissions?: Record<Role, string[]>;
  defaultGranularPermissions?: Record<Role, GranularPermissions>;
}

// Define the permission structure locally to avoid circular dependencies or cluttering types
const PERMISSION_STRUCTURE = [
    { 
      id: 'dashboard', label: 'Dashboard', 
      sub: [
          { k: 'view_revenue', l: 'View Revenue' }, 
          { k: 'view_team_stats', l: 'View Team Stats' },
          { k: 'view_details', l: 'View Drill-down Details' }
      ] 
    },
    { 
      id: 'notifications', label: 'Notifications', 
      sub: [{ k: 'clear_all', l: 'Clear All Alerts' }] 
    },
    { 
      id: 'leads', label: 'Leads Management', 
      sub: [
        { k: 'view_all', l: 'View All Leads' },
        { k: 'view_details', l: 'View Deep Dive Details' },
        { k: 'create', l: 'Create Lead' },
        { k: 'edit', l: 'Edit Lead' },
        { k: 'delete', l: 'Delete Lead' },
        { k: 'import', l: 'Import Leads' },
        { k: 'assign_agent', l: 'Assign Agents' }
      ]
    },
    { id: 'kanban', label: 'Pipeline Board', sub: [{ k: 'drag_drop', l: 'Drag & Drop Cards' }] },
    { 
        id: 'callcenter', label: 'Call Center', 
        sub: [{ k: 'make_calls', l: 'Make Calls' }, { k: 'listen_recordings', l: 'Listen Recordings' }, { k: 'view_all_history', l: 'View Team History' }] 
    },
    { 
      id: 'users', label: 'User Management', 
      sub: [
          { k: 'create', l: 'Add New Users' }, 
          { k: 'delete', l: 'Delete Users' },
          { k: 'view_managers', l: 'View Manager Profiles' },
          { k: 'edit_managers', l: 'Edit Manager Profiles' },
          { k: 'view_agents', l: 'View Agent Profiles' },
          { k: 'edit_agents', l: 'Edit Agent Profiles' },
          { k: 'manage_credentials', l: 'Manage Credentials' }
      ] 
    },
    { 
      id: 'reports', label: 'Analytics Reports', 
      sub: [{ k: 'view_financials', l: 'View Financials' }, { k: 'view_details', l: 'View Drill-down Details' }, { k: 'export', l: 'Export Data' }] 
    },
    { 
      id: 'activity', label: 'Login/Logout Logs', 
      sub: [{ k: 'view_all', l: 'View All Logs' }, { k: 'view_details', l: 'View Deep Dive Logs' }, { k: 'export', l: 'Export Logs' }] 
    },
    { 
      id: 'breaks', label: 'Break Reports', 
      sub: [{ k: 'view_all', l: 'View All Breaks' }, { k: 'view_details', l: 'View Deep Dive Breaks' }, { k: 'export', l: 'Export Logs' }] 
    },
    { 
      id: 'deleted', label: 'Deleted Items', 
      sub: [{ k: 'view_page', l: 'Access Deleted Page' }, { k: 'view_details', l: 'View Drill-down Details' }, { k: 'restore', l: 'Restore Items' }, { k: 'permanent_delete', l: 'Permanently Delete' }] 
    },
    { 
      id: 'settings', label: 'System Settings', 
      sub: [
          { k: 'view_company_profile', l: 'View Profile' }, { k: 'edit_company_profile', l: 'Edit Profile' },
          { k: 'view_access_control', l: 'View Permissions' }, { k: 'edit_access_control', l: 'Edit Permissions' },
          { k: 'view_notification_config', l: 'View Notification Rules' }, { k: 'edit_notification_config', l: 'Edit Notification Rules' }
      ] 
    },
];

const SIDEBAR_ITEMS = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'notifications', label: 'Activity & Alerts' },
    { id: 'leads', label: 'Leads' },
    { id: 'kanban', label: 'Pipeline Board' },
    { id: 'callcenter', label: 'Call Center' },
    { id: 'users', label: 'Manage Users' },
    { id: 'reports', label: 'Reports' },
    { id: 'activity', label: 'Login/Logout Report' },
    { id: 'breaks', label: 'Break Report' },
    { id: 'deleted', label: 'Deleted Items' },
    { id: 'settings', label: 'Settings' },
];

const UsersPage: React.FC<UsersPageProps> = ({ 
    users, 
    currentUser, 
    onAddUser, 
    onUpdateUser, 
    onDeleteUser, 
    initialSearch = '',
    permissions = { create: true, edit: true, delete: true, edit_managers: true, edit_agents: true, manage_credentials: true },
    defaultRolePermissions,
    defaultGranularPermissions
}) => {
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [teamSearchTerm, setTeamSearchTerm] = useState('');
  
  useEffect(() => {
    if (initialSearch) {
      setSearchTerm(initialSearch);
    }
  }, [initialSearch]);

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'permissions' | 'team'>('profile');
  const [expandedModules, setExpandedModules] = useState<string[]>([]);
  const [subordinateIds, setSubordinateIds] = useState<Set<string>>(new Set());

  // Form State
  const [formData, setFormData] = useState<Partial<User>>({
    name: '',
    email: '',
    phone: '',
    role: 'AGENT',
    status: 'active',
    employeeId: '',
    designation: '',
    managerId: '',
    avatar: '',
    password: '',
    useCustomPermissions: false,
    customRolePermissions: [],
    customGranularPermissions: {}
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.designation?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenModal = (user?: User) => {
    setShowPassword(false);
    setActiveTab('profile');
    if (user) {
      setEditingUser(user);
      // Ensure custom permission fields exist if they are undefined on the user object
      setFormData({ 
          ...user,
          useCustomPermissions: user.useCustomPermissions || false,
          customRolePermissions: user.customRolePermissions || (defaultRolePermissions ? defaultRolePermissions[user.role] : []),
          customGranularPermissions: user.customGranularPermissions || (defaultGranularPermissions ? defaultGranularPermissions[user.role] : {})
      });
      // Initialize team hierarchy state
      const subs = new Set(users.filter(u => u.managerId === user.id).map(u => u.id));
      setSubordinateIds(subs);
    } else {
      setEditingUser(null);
      const defaultRole = 'AGENT';
      setFormData({
        name: '',
        email: '',
        phone: '',
        role: defaultRole,
        status: 'active',
        employeeId: '',
        designation: '',
        managerId: '',
        avatar: `https://ui-avatars.com/api/?name=New+User&background=random`,
        password: '1234',
        useCustomPermissions: false,
        customRolePermissions: defaultRolePermissions ? defaultRolePermissions[defaultRole] : [],
        customGranularPermissions: defaultGranularPermissions ? defaultGranularPermissions[defaultRole] : {}
      });
      setSubordinateIds(new Set());
    }
    setShowModal(true);
    setActiveMenuId(null);
  };

  // Update permissions when role changes in the form (only if not using custom)
  useEffect(() => {
      if (!formData.useCustomPermissions && formData.role && defaultRolePermissions && defaultGranularPermissions) {
          setFormData(prev => ({
              ...prev,
              customRolePermissions: defaultRolePermissions[formData.role as Role],
              customGranularPermissions: defaultGranularPermissions[formData.role as Role]
          }));
      }
  }, [formData.role, formData.useCustomPermissions, defaultRolePermissions, defaultGranularPermissions]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, avatar: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleSidebarItem = (itemId: string) => {
      if (!formData.customRolePermissions) return;
      
      const current = formData.customRolePermissions;
      const updated = current.includes(itemId) 
        ? current.filter(id => id !== itemId)
        : [...current, itemId];
        
      setFormData(prev => ({ ...prev, customRolePermissions: updated }));
  };

  const toggleGranularPermission = (moduleId: string, key: string) => {
      const currentModulePerms = formData.customGranularPermissions?.[moduleId] || {};
      const updatedModulePerms = { ...currentModulePerms, [key]: !currentModulePerms[key] };
      
      setFormData(prev => ({
          ...prev,
          customGranularPermissions: {
              ...(prev.customGranularPermissions || {}),
              [moduleId]: updatedModulePerms
          }
      }));
  };

  const handleToggleSubordinate = (userId: string) => {
      const newSet = new Set(subordinateIds);
      if (newSet.has(userId)) {
          newSet.delete(userId);
      } else {
          newSet.add(userId);
      }
      setSubordinateIds(newSet);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clean up permission data if custom permissions are disabled
    const submissionData = { ...formData };
    if (!submissionData.useCustomPermissions) {
        delete submissionData.customRolePermissions;
        delete submissionData.customGranularPermissions;
    }

    const userId = editingUser ? editingUser.id : Math.random().toString(36).substr(2, 9);
    const targetUser: User = {
        ...submissionData as User,
        id: userId,
        created_at: editingUser ? editingUser.created_at : new Date().toISOString(),
        avatar: formData.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name || 'User')}&background=random`
    };

    // 1. Update the Main User
    if (editingUser) {
      onUpdateUser(targetUser);
    } else {
      onAddUser(targetUser);
    }

    // 2. Process Hierarchy Assignments (Side Effects)
    // Only process if the user role supports having subordinates
    if (targetUser.role === 'MANAGER' || targetUser.role === 'OWNER') {
        users.forEach(u => {
            // Skip self
            if (u.id === userId) return;

            const shouldBeSub = subordinateIds.has(u.id);
            const isCurrentlySub = u.managerId === userId;

            // Case A: Is now assigned to this manager, but wasn't before
            if (shouldBeSub && !isCurrentlySub) {
                 onUpdateUser({ ...u, managerId: userId });
            } 
            // Case B: Was assigned to this manager, but is now removed
            else if (!shouldBeSub && isCurrentlySub) {
                 onUpdateUser({ ...u, managerId: '' });
            }
        });
    }

    setShowModal(false);
  };

  const getRoleColor = (role: Role) => {
    switch(role) {
      case 'OWNER': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'MANAGER': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'AGENT': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedModules(prev => 
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  // Helper to determine if current logged in user can edit the target user based on permissions
  const canEditUser = (targetUser: User) => {
      // Admins usually can edit everyone
      if (currentUser.role === 'OWNER') return true;
      
      // If granular permissions exist
      if (targetUser.role === 'MANAGER') return !!permissions.edit_managers;
      if (targetUser.role === 'AGENT') return !!permissions.edit_agents;
      
      // Fallback
      return permissions.edit !== false;
  };

  return (
    <div className="flex flex-col h-full bg-slate-50" onClick={() => setActiveMenuId(null)}>
      {/* Header */}
      <div className="p-6 pb-0 flex-none">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Manage Users</h1>
            <p className="text-slate-500">Add or edit employee profiles, roles, and access.</p>
          </div>
          {/* Permission Check: Create */}
          {permissions.create !== false ? (
            <button 
                onClick={() => handleOpenModal()}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/30 font-medium"
            >
                <Plus size={18} />
                Add New User
            </button>
          ) : (
             <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-400 rounded-lg cursor-not-allowed">
                 <Lock size={16} /> Add Restricted
             </div>
          )}
        </div>

        {/* Search */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input 
              type="text" 
              placeholder="Search by name, email, or designation..." 
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* User List */}
      <div className="flex-1 overflow-auto px-6 pb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredUsers.map(user => (
            <div key={user.id} className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow relative overflow-hidden group">
              <div className={`absolute top-0 right-0 w-16 h-16 transform rotate-45 translate-x-8 -translate-y-8 ${user.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`}></div>
              
              <div className="p-6">
                <div className="flex items-start gap-4 mb-4">
                  <div className="relative">
                    <img 
                      src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`} 
                      alt={user.name} 
                      className="w-16 h-16 rounded-full object-cover border-2 border-slate-100 shadow-sm"
                    />
                    <div className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white ${user.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-bold text-slate-800 truncate">{user.name}</h3>
                    <p className="text-sm text-slate-500 truncate mb-1">{user.designation || 'No Designation'}</p>
                    <div className="flex gap-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${getRoleColor(user.role)}`}>
                        {user.role}
                        </span>
                        {user.useCustomPermissions && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border bg-amber-50 text-amber-700 border-amber-200" title="Custom Permissions Active">
                                Custom Access
                            </span>
                        )}
                    </div>
                  </div>
                  <div className="relative">
                     <button 
                        onClick={(e) => { e.stopPropagation(); setActiveMenuId(activeMenuId === user.id ? null : user.id); }}
                        className="text-slate-400 hover:text-indigo-600 p-1 rounded-full hover:bg-slate-50"
                     >
                        <MoreHorizontal size={20} />
                     </button>
                     {activeMenuId === user.id && (
                        <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-xl border border-slate-100 z-20 animate-fade-in origin-top-right">
                           {/* Permission Check: Edit */}
                           {canEditUser(user) ? (
                                <button onClick={(e) => { e.stopPropagation(); handleOpenModal(user); }} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                                    <Edit size={14} /> Edit Profile
                                </button>
                           ) : (
                                <div className="w-full text-left px-4 py-2 text-sm text-slate-400 flex items-center gap-2 cursor-not-allowed">
                                    <Lock size={14} /> Edit Locked
                                </div>
                           )}
                           {/* Permission Check: Delete */}
                           {user.id !== currentUser.id && (
                               permissions.delete !== false ? (
                                 <button onClick={(e) => { e.stopPropagation(); onDeleteUser(user); setActiveMenuId(null); }} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                                    <Trash2 size={14} /> Remove User
                                 </button>
                               ) : (
                                 <div className="w-full text-left px-4 py-2 text-sm text-slate-400 flex items-center gap-2 cursor-not-allowed">
                                    <Lock size={14} /> Delete Locked
                                 </div>
                               )
                           )}
                           {canEditUser(user) === false && permissions.delete === false && (
                               <div className="px-4 py-2 text-xs text-slate-400">No actions available</div>
                           )}
                        </div>
                     )}
                  </div>
                </div>

                <div className="space-y-2 text-sm text-slate-600 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2">
                    <Mail size={16} className="text-slate-400"/> {user.email}
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={16} className="text-slate-400"/> {user.phone}
                  </div>
                  <div className="flex items-center gap-2">
                    <Briefcase size={16} className="text-slate-400"/> {user.employeeId || 'No ID'}
                  </div>
                  {user.managerId && (
                    <div className="flex items-center gap-2">
                       <UserIcon size={16} className="text-slate-400"/> 
                       Manager: <span className="font-medium text-slate-800">{users.find(u => u.id === user.managerId)?.name || 'Unknown'}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in px-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-xl font-bold text-slate-800">{editingUser ? 'Edit User Profile' : 'Add New User'}</h3>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-200 rounded-full text-slate-500"><X size={20}/></button>
            </div>
            
            {/* Tabs */}
            <div className="flex border-b border-slate-100">
                <button 
                    onClick={() => setActiveTab('profile')}
                    className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'profile' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700 bg-slate-50'}`}
                >
                    Profile Information
                </button>
                <button 
                    onClick={() => setActiveTab('permissions')}
                    className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'permissions' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700 bg-slate-50'}`}
                >
                    Access Rights
                </button>
                {/* Only Show Hierarchy Tab if Role is Manager or Owner */}
                {(formData.role === 'MANAGER' || formData.role === 'OWNER') && (
                  <button 
                      onClick={() => setActiveTab('team')}
                      className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'team' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700 bg-slate-50'}`}
                  >
                     Team Hierarchy
                  </button>
                )}
            </div>
            
            <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-0">
                
              {activeTab === 'profile' && (
                  <div className="p-8">
                    <div className="flex flex-col md:flex-row gap-8">
                        {/* Avatar Section */}
                        <div className="flex flex-col items-center gap-4">
                        <div className="relative group">
                            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-slate-100 shadow-md">
                                <img 
                                src={formData.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name || 'User')}`} 
                                alt="Preview" 
                                className="w-full h-full object-cover"
                                />
                            </div>
                            <button 
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                                <Camera className="text-white" size={32} />
                            </button>
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                onChange={handleImageUpload} 
                                className="hidden" 
                                accept="image/*"
                            />
                        </div>
                        <p className="text-xs text-slate-400 text-center">Click image to upload<br/>new profile picture</p>
                        </div>

                        {/* Fields Section */}
                        <div className="flex-1 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Full Name</label>
                                <input required type="text" className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                    value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. John Doe"/>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Employee ID</label>
                                <input type="text" className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                    value={formData.employeeId} onChange={e => setFormData({...formData, employeeId: e.target.value})} placeholder="e.g. EMP005"/>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Email Address</label>
                                <input required type="email" className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                    value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})}/>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Phone Number</label>
                                <input required type="tel" className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                    value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})}/>
                            </div>
                        </div>

                        {/* Password & Role */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">
                                    Login Password 
                                    {!permissions.manage_credentials && <span className="text-xs text-red-400 font-normal ml-2">(Locked)</span>}
                                </label>
                                {permissions.manage_credentials ? (
                                    <div className="relative">
                                        <input 
                                        type={showPassword ? "text" : "password"} 
                                        className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none pr-10"
                                        value={formData.password || ''} 
                                        onChange={e => setFormData({...formData, password: e.target.value})} 
                                        placeholder="Set user password"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-3 text-slate-400 hover:text-indigo-600 focus:outline-none"
                                        >
                                            {showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="relative">
                                        <input 
                                            type="password" 
                                            disabled 
                                            className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-lg text-slate-400 cursor-not-allowed"
                                            value="********"
                                        />
                                        <Lock size={16} className="absolute right-3 top-3 text-slate-400" />
                                    </div>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">System Role</label>
                                <select className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                                    value={formData.role} onChange={e => setFormData({...formData, role: e.target.value as Role})}>
                                    <option value="AGENT">Agent</option>
                                    <option value="MANAGER">Manager</option>
                                    <option value="OWNER">Owner (Admin)</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Designation / Post</label>
                                <input type="text" className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                    value={formData.designation} onChange={e => setFormData({...formData, designation: e.target.value})} placeholder="e.g. Sales Executive"/>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Reporting Manager</label>
                                <select className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                                    value={formData.managerId} onChange={e => setFormData({...formData, managerId: e.target.value})}>
                                    <option value="">No Manager</option>
                                    {users.filter(u => u.id !== (editingUser?.id)).map(u => (
                                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Account Status</label>
                            <div className="flex gap-4 mt-2">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="radio" name="status" checked={formData.status === 'active'} onChange={() => setFormData({...formData, status: 'active'})} className="text-indigo-600 focus:ring-indigo-500"/>
                                    <span className="text-sm text-slate-700">Active</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="radio" name="status" checked={formData.status === 'inactive'} onChange={() => setFormData({...formData, status: 'inactive'})} className="text-indigo-600 focus:ring-indigo-500"/>
                                    <span className="text-sm text-slate-700">Inactive</span>
                                </label>
                            </div>
                        </div>

                        </div>
                    </div>
                  </div>
              )}

              {activeTab === 'permissions' && (
                  <div className="p-8">
                      <div className="flex items-center justify-between mb-6 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                          <div>
                              <h4 className="font-bold text-slate-800">Custom Permission Override</h4>
                              <p className="text-xs text-slate-500">Enable this to manually configure specific access for this user, bypassing their role default.</p>
                          </div>
                          <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                                <input 
                                    type="checkbox" 
                                    name="toggle" 
                                    id="toggle" 
                                    checked={formData.useCustomPermissions} 
                                    onChange={() => setFormData(prev => ({...prev, useCustomPermissions: !prev.useCustomPermissions}))}
                                    className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer peer checked:right-0 right-6"
                                    style={{ transition: 'right 0.2s' }}
                                />
                                <label 
                                    htmlFor="toggle" 
                                    className={`toggle-label block overflow-hidden h-6 rounded-full cursor-pointer transition-colors ${formData.useCustomPermissions ? 'bg-indigo-600' : 'bg-slate-300'}`}
                                ></label>
                          </div>
                      </div>

                      <div className={`transition-opacity duration-300 ${!formData.useCustomPermissions ? 'opacity-50 pointer-events-none' : ''}`}>
                          {/* Sidebar Access Section */}
                          <div className="mb-8">
                              <h5 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-2">
                                  <Layout size={16} /> Sidebar Navigation Access
                              </h5>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                  {SIDEBAR_ITEMS.map(item => (
                                      <label key={item.id} className="flex items-center gap-2 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                                          <input 
                                            type="checkbox" 
                                            checked={formData.customRolePermissions?.includes(item.id) || false} 
                                            onChange={() => toggleSidebarItem(item.id)}
                                            className="text-indigo-600 rounded focus:ring-indigo-500" 
                                          />
                                          <span className="text-sm font-medium text-slate-700">{item.label}</span>
                                      </label>
                                  ))}
                              </div>
                          </div>

                          {/* Granular Actions Section */}
                          <div>
                              <h5 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-2">
                                  <Shield size={16} /> Granular Action Permissions
                              </h5>
                              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
                                  {PERMISSION_STRUCTURE.map(module => (
                                      <div key={module.id} className="bg-white">
                                          <button 
                                            type="button"
                                            onClick={() => toggleExpand(module.id)}
                                            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left"
                                          >
                                              <span className="font-semibold text-slate-800 text-sm">{module.label}</span>
                                              <div className="flex items-center gap-2 text-slate-400">
                                                  <span className="text-xs">{formData.customGranularPermissions?.[module.id] ? Object.keys(formData.customGranularPermissions[module.id]).filter(k => formData.customGranularPermissions?.[module.id][k]).length : 0} / {module.sub.length}</span>
                                                  {expandedModules.includes(module.id) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                              </div>
                                          </button>
                                          
                                          {expandedModules.includes(module.id) && (
                                              <div className="p-4 bg-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-100">
                                                  {module.sub.map(action => (
                                                      <label key={action.k} className="flex items-center gap-3 p-2 bg-white border border-slate-200 rounded-lg cursor-pointer hover:border-indigo-200 transition-colors">
                                                          <button 
                                                            type="button"
                                                            onClick={() => toggleGranularPermission(module.id, action.k)}
                                                            className={`shrink-0 ${formData.customGranularPermissions?.[module.id]?.[action.k] ? 'text-indigo-600' : 'text-slate-300'}`}
                                                          >
                                                              {formData.customGranularPermissions?.[module.id]?.[action.k] ? <CheckCircle2 size={20} fill="#e0e7ff" /> : <Circle size={20} />}
                                                          </button>
                                                          <span className="text-sm text-slate-700">{action.l}</span>
                                                      </label>
                                                  ))}
                                              </div>
                                          )}
                                      </div>
                                  ))}
                              </div>
                          </div>
                      </div>
                  </div>
              )}

              {activeTab === 'team' && (
                  <div className="p-8">
                     <div className="mb-6 flex items-center justify-between">
                         <div>
                            <h4 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                                <Network size={20} className="text-indigo-600" /> 
                                Team Hierarchy
                            </h4>
                            <p className="text-sm text-slate-500">Select users who report directly to <strong>{formData.name || 'this manager'}</strong>.</p>
                         </div>
                         <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                            <input 
                              type="text" 
                              placeholder="Search employees..." 
                              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              value={teamSearchTerm}
                              onChange={(e) => setTeamSearchTerm(e.target.value)}
                            />
                         </div>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                        {users
                            .filter(u => u.id !== editingUser?.id && u.role !== 'OWNER' && (u.name.toLowerCase().includes(teamSearchTerm.toLowerCase()) || u.role.toLowerCase().includes(teamSearchTerm.toLowerCase())))
                            .map(u => {
                                const isSelected = subordinateIds.has(u.id);
                                return (
                                    <div 
                                        key={u.id} 
                                        onClick={() => handleToggleSubordinate(u.id)}
                                        className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-all ${isSelected ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'}`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden">
                                                <img src={u.avatar} alt={u.name} className="w-full h-full object-cover"/>
                                            </div>
                                            <div>
                                                <p className={`font-bold text-sm ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>{u.name}</p>
                                                <p className="text-xs text-slate-500">{u.designation || u.role}</p>
                                            </div>
                                        </div>
                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${isSelected ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300 bg-white'}`}>
                                            {isSelected && <Check size={12} className="text-white" />}
                                        </div>
                                    </div>
                                );
                            })
                        }
                        {users.filter(u => u.id !== editingUser?.id && u.role !== 'OWNER').length === 0 && (
                            <div className="col-span-2 text-center py-8 text-slate-400 border-2 border-dashed border-slate-200 rounded-lg">
                                No eligible employees found to add to team.
                            </div>
                        )}
                     </div>
                  </div>
              )}

            </form>
            
            {/* Modal Footer */}
            <div className="p-6 pt-0 flex gap-3 flex-none bg-white mt-auto pt-4 border-t border-slate-100">
              <button 
                type="button" 
                onClick={() => setShowModal(false)} 
                className="flex-1 py-2.5 border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSubmit} 
                className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/30"
              >
                {editingUser ? 'Save Changes' : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersPage;