import React, { useState } from 'react';
import { Role, GranularPermissions, User } from '../types';
import { Shield, Lock, CheckCircle2, Circle, ChevronDown, ChevronRight, CornerDownRight, Building2, BellRing, Save, UserCircle, Smartphone, Mail, AlertTriangle, Volume2, Users } from 'lucide-react';

interface SettingsPageProps {
  users?: User[]; 
  rolePermissions: Record<Role, string[]>;
  granularPermissions: Record<Role, GranularPermissions>;
  onUpdatePermissions: (newPermissions: Record<Role, string[]>) => void;
  onUpdateGranularPermissions: (role: Role, module: string, action: string, value: boolean) => void;
  currentUserRole: Role;
  currentUser: User;
  onUpdateUser: (user: User) => void;
}

const SettingsPage: React.FC<SettingsPageProps> = ({ 
  users = [],
  rolePermissions, 
  granularPermissions, 
  onUpdatePermissions, 
  onUpdateGranularPermissions,
  currentUserRole,
  currentUser,
  onUpdateUser
}) => {
  
  // Determine default active tab based on permissions
  const settingsPerms = granularPermissions[currentUserRole]?.settings || {};
  
  // Access Control
  const canViewGeneral = true; // Everyone can view their own profile
  const canViewCompanyProfile = settingsPerms.view_company_profile; // Only admins can view company details
  const canViewPermissions = settingsPerms.view_access_control;
  const canViewNotifications = settingsPerms.view_notification_config;
  
  const [activeTab, setActiveTab] = useState<'general' | 'permissions' | 'employee_access' | 'notifications'>('general');
  
  const [expandedModules, setExpandedModules] = useState<string[]>([]);
  const [expandedUserModules, setExpandedUserModules] = useState<string[]>([]);
  
  // Employee Access Control State
  const [selectedUserId, setSelectedUserId] = useState<string>(users.length > 0 ? users[0].id : '');
  
  const selectedUser = users.find(u => u.id === selectedUserId);

  // Profile Form State
  const [profileData, setProfileData] = useState({
      name: currentUser.name,
      email: currentUser.email,
      phone: currentUser.phone,
      password: currentUser.password || '',
      currentPassword: ''
  });

  // Detailed Permission Checks for "Your Profile" Section
  const { canEditProfileDetails, canManageCredentials } = (() => {
      const userPerms = granularPermissions[currentUserRole]?.users || {};
      
      // 1. Can Edit Basic Details (Name, Email, Phone)
      let editDetails = false;
      if (currentUserRole === 'OWNER') editDetails = true;
      else if (currentUserRole === 'MANAGER') editDetails = !!userPerms.edit_managers;
      else if (currentUserRole === 'AGENT') editDetails = !!userPerms.edit_agents;

      // 2. Can Manage Credentials (Password)
      // This is now strictly controlled by 'manage_credentials' for non-owners, or implicit for owners
      const manageCreds = currentUserRole === 'OWNER' || !!userPerms.manage_credentials;

      return { canEditProfileDetails: editDetails, canManageCredentials: manageCreds };
  })();

  const handleProfileUpdate = (e: React.FormEvent) => {
      e.preventDefault();
      // Update the user object
      onUpdateUser({
          ...currentUser,
          name: profileData.name,
          email: profileData.email,
          phone: profileData.phone,
          password: profileData.password
      });
      alert("Profile updated successfully.");
  };

  const handleUserPermissionChange = (module: string, action: string) => {
      if (!selectedUser || !settingsPerms.edit_access_control) return;

      const currentPerms = selectedUser.customGranularPermissions?.[module] || {};
      // If we are editing, we are likely in Custom Mode.
      // If customGranularPermissions is undefined, we should probably start with the default role permissions
      const basePerms = selectedUser.customGranularPermissions ? currentPerms : (granularPermissions[selectedUser.role]?.[module] || {});
      
      const newVal = !basePerms[action];
      
      const updatedUser: User = {
          ...selectedUser,
          customGranularPermissions: {
              ...(selectedUser.customGranularPermissions || granularPermissions[selectedUser.role]),
              [module]: {
                  ...(selectedUser.customGranularPermissions?.[module] || granularPermissions[selectedUser.role]?.[module] || {}),
                  [action]: newVal
              }
          }
      };
      
      onUpdateUser(updatedUser);
  };

  const toggleUserCustomPermissions = () => {
      if (!selectedUser || !settingsPerms.edit_access_control) return;
      
      const newValue = !selectedUser.useCustomPermissions;
      
      // If turning ON custom permissions, initialize them with current role defaults if missing
      let updatedUser = { ...selectedUser, useCustomPermissions: newValue };
      
      if (newValue && !selectedUser.customGranularPermissions) {
          updatedUser.customGranularPermissions = JSON.parse(JSON.stringify(granularPermissions[selectedUser.role]));
          updatedUser.customRolePermissions = [...rolePermissions[selectedUser.role]];
      }

      onUpdateUser(updatedUser);
  };

  // Permissions Table Data
  const features = [
    { 
      id: 'dashboard', 
      label: 'Dashboard Overview', 
      description: 'Access main KPI cards and charts.',
      subPermissions: [
          { key: 'view_revenue', label: 'View Revenue Stats' },
          { key: 'view_team_stats', label: 'View Team Performance' },
          { key: 'view_details', label: 'View Drill-down Details' }
      ] 
    },
    { 
      id: 'notifications', 
      label: 'Activity & Alerts', 
      description: 'View system notifications.',
      subPermissions: [
          { key: 'clear_all', label: 'Clear Global Alerts' }
      ] 
    },
    { 
      id: 'leads', 
      label: 'Leads Management', 
      description: 'Pipeline and contact management.',
      subPermissions: [
        { key: 'create', label: 'Create New Leads' },
        { key: 'view_details', label: 'View Deep Dive Details' },
        { key: 'edit', label: 'Edit Lead Details' },
        { key: 'delete', label: 'Delete Leads' },
        { key: 'import', label: 'Import CSV Data' },
        { key: 'assign_agent', label: 'Assign Agents' },
        { key: 'view_all', label: 'View All Leads' }
      ]
    },
    { id: 'kanban', label: 'Pipeline Board', description: 'Visual pipeline view for leads.', 
      subPermissions: [
          { key: 'drag_drop', label: 'Drag & Drop Cards' }
      ] 
    },
    { id: 'callcenter', label: 'Call Center', description: 'Access telephony features.', 
      subPermissions: [
          { key: 'make_calls', label: 'Make Outbound Calls' },
          { key: 'listen_recordings', label: 'Listen to Recordings' },
          { key: 'view_all_history', label: 'View Team History' }
      ] 
    },
    { 
      id: 'users', 
      label: 'User Management', 
      description: 'Employee access control.',
      subPermissions: [
        { key: 'create', label: 'Add New Users' },
        { key: 'delete', label: 'Remove Users' },
        { key: 'view_managers', label: 'View Manager Profiles' },
        { key: 'edit_managers', label: 'Edit Manager Profiles' },
        { key: 'view_agents', label: 'View Agent Profiles' },
        { key: 'edit_agents', label: 'Edit Agent Profiles' },
        { key: 'manage_credentials', label: 'Manage Credentials' }
      ] 
    },
    { 
        id: 'reports', 
        label: 'Analytics Reports', 
        description: 'View performance graphs.',
        subPermissions: [
            { key: 'view_financials', label: 'View Financial Data' },
            { key: 'view_details', label: 'View Drill-down Details' },
            { key: 'export', label: 'Export Data (CSV/PDF)' }
        ]
    },
    { id: 'activity', label: 'Login/Logout Report', description: 'Track employee attendance.', 
      subPermissions: [
          { key: 'view_all', label: 'View All Employees' },
          { key: 'view_details', label: 'View Deep Dive Logs' },
          { key: 'export', label: 'Export Logs' }
      ] 
    },
    { id: 'breaks', label: 'Break Reports', description: 'Track employee breaks.', 
      subPermissions: [
          { key: 'view_all', label: 'View All Employees' },
          { key: 'view_details', label: 'View Deep Dive Logs' },
          { key: 'export', label: 'Export Logs' }
      ] 
    },
    { id: 'deleted', label: 'Deleted Items', description: 'Restore or permanently delete items.', 
      subPermissions: [
          { key: 'view_page', label: 'Access Deleted Page' },
          { key: 'view_details', label: 'View Drill-down Details' },
          { key: 'restore', label: 'Restore Items' },
          { key: 'permanent_delete', label: 'Permanently Delete' }
      ] 
    },
    { id: 'settings', label: 'System Settings', description: 'Configure permissions and system options.', 
      subPermissions: [
          { key: 'view_company_profile', label: 'View Company Profile' },
          { key: 'edit_company_profile', label: 'Edit Company Profile' },
          { key: 'view_access_control', label: 'View Access Permissions' },
          { key: 'edit_access_control', label: 'Edit Access Permissions' },
          { key: 'view_notification_config', label: 'View Notification Rules' },
          { key: 'edit_notification_config', label: 'Edit Notification Rules' }
      ] 
    },
  ];

  const handleToggleModule = (role: Role, featureId: string) => {
    // Only allow editing if user has permission
    if (!settingsPerms.edit_access_control && currentUserRole !== 'OWNER') {
        alert("You do not have permission to modify access controls.");
        return;
    }

    // Safety check for Owner trying to disable their own access to critical modules
    if (role === 'OWNER' && (featureId === 'settings' || featureId === 'users') && rolePermissions['OWNER'].includes(featureId)) {
        const confirm = window.confirm(
            `WARNING: You are about to remove access to "${featureId}" for the Owner role. \n\n` + 
            `This may lock you out of configuring the system or managing users. Are you sure you want to proceed?`
        );
        if (!confirm) return;
    }

    const currentList = rolePermissions[role];
    let newList: string[];

    if (currentList.includes(featureId)) {
        newList = currentList.filter(id => id !== featureId);
    } else {
        newList = [...currentList, featureId];
    }

    onUpdatePermissions({
        ...rolePermissions,
        [role]: newList
    });
  };

  const handleToggleGranular = (role: Role, module: string, action: string) => {
      // Only allow editing if user has permission
      if (!settingsPerms.edit_access_control && currentUserRole !== 'OWNER') {
        alert("You do not have permission to modify access controls.");
        return;
      }
      
      // Get current value
      const currentVal = granularPermissions[role]?.[module]?.[action] ?? false;
      const newVal = !currentVal;
      
      onUpdateGranularPermissions(role, module, action, newVal);

      // UX Improvement: If a granular permission is turned ON, ensure the main module is also visible/enabled
      if (newVal && !rolePermissions[role].includes(module)) {
          const newList = [...rolePermissions[role], module];
          onUpdatePermissions({
              ...rolePermissions,
              [role]: newList
          });
      }
  };

  const toggleExpand = (id: string) => {
      setExpandedModules(prev => 
        prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
      );
  };

  const toggleUserModuleExpand = (id: string) => {
      setExpandedUserModules(prev => 
        prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
      );
  };

  if (!canViewGeneral && !canViewPermissions && !canViewNotifications) {
      return (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-500">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                  <Lock size={32} className="text-slate-400" />
              </div>
              <h2 className="text-xl font-bold text-slate-800">Access Restricted</h2>
              <p>You do not have permission to view system settings.</p>
          </div>
      );
  }

  return (
    <div className="flex h-full bg-slate-50 overflow-hidden">
        {/* Internal Settings Sidebar */}
        <div className="w-64 bg-white border-r border-slate-200 flex-shrink-0 flex flex-col">
            <div className="p-6 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-800">Settings</h2>
                <p className="text-xs text-slate-500 mt-1">Configure your workspace</p>
            </div>
            <nav className="p-3 space-y-1">
                {canViewGeneral && (
                    <button 
                        onClick={() => setActiveTab('general')}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'general' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                    >
                        <Building2 size={18} /> Company & Profile
                    </button>
                )}
                {canViewPermissions && (
                    <>
                        <button 
                            onClick={() => setActiveTab('permissions')}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'permissions' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                        >
                            <Shield size={18} /> Role Access Control
                        </button>
                        <button 
                            onClick={() => setActiveTab('employee_access')}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'employee_access' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                        >
                            <Users size={18} /> Employee Access
                        </button>
                    </>
                )}
                {canViewNotifications && (
                    <button 
                        onClick={() => setActiveTab('notifications')}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'notifications' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                    >
                        <BellRing size={18} /> Notifications
                    </button>
                )}
            </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto">
            
            {/* Company & Profile Tab */}
            {activeTab === 'general' && (
                <div className="p-8 max-w-4xl animate-fade-in space-y-8">
                    
                    {/* User Profile Section - Available to All Users */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 relative">
                        {/* Overlay only if NEITHER permission is present */}
                        {!canEditProfileDetails && !canManageCredentials && (
                            <div className="absolute inset-0 bg-white/50 z-10 cursor-not-allowed flex items-center justify-center">
                                <div className="bg-white p-3 rounded shadow text-sm font-bold flex gap-2"><Lock size={16}/> Editing Disabled</div>
                            </div>
                        )}
                        <div className="mb-6 flex items-center gap-3">
                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                                <UserCircle size={24} />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-slate-800">Your Profile</h2>
                                <p className="text-sm text-slate-500">Manage your personal details and login credentials.</p>
                            </div>
                        </div>
                        <form onSubmit={handleProfileUpdate}>
                            <div className="flex items-start gap-6 mb-6">
                                <div className="w-20 h-20 bg-slate-100 rounded-full shrink-0 overflow-hidden border-2 border-slate-100">
                                    <img src={currentUser.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=random`} alt="Profile" className="w-full h-full object-cover" />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                                        <input 
                                            disabled={!canEditProfileDetails}
                                            type="text" 
                                            value={profileData.name} 
                                            onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                                            className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50 disabled:text-slate-500" 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                                        <input 
                                            disabled={!canEditProfileDetails}
                                            type="email" 
                                            value={profileData.email} 
                                            onChange={(e) => setProfileData({...profileData, email: e.target.value})}
                                            className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50 disabled:text-slate-500" 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                                        <input 
                                            disabled={!canEditProfileDetails}
                                            type="tel" 
                                            value={profileData.phone} 
                                            onChange={(e) => setProfileData({...profileData, phone: e.target.value})}
                                            className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50 disabled:text-slate-500" 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">
                                            New Password 
                                            {!canManageCredentials && <span className="text-xs text-red-400 font-normal ml-2">(Locked)</span>}
                                        </label>
                                        <input 
                                            disabled={!canManageCredentials}
                                            type="password" 
                                            value={profileData.password} 
                                            onChange={(e) => setProfileData({...profileData, password: e.target.value})}
                                            placeholder={canManageCredentials ? "Leave blank to keep current" : "********"}
                                            className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed" 
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-end pt-4 border-t border-slate-100">
                                <button disabled={!canEditProfileDetails && !canManageCredentials} type="submit" className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed">
                                    <Save size={16} /> Update Profile
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Organization Profile Section - Conditional Access */}
                    {canViewCompanyProfile && (
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 relative">
                            {!settingsPerms.edit_company_profile && <div className="absolute inset-0 bg-white/50 z-10 cursor-not-allowed"></div>}
                            <div className="mb-6 flex items-center gap-3">
                                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                                    <Building2 size={24} />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-slate-800">Organization Profile</h2>
                                    <p className="text-sm text-slate-500">Update company details visible on reports and invoices.</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
                                    <input disabled={!settingsPerms.edit_company_profile} type="text" defaultValue="Interior Plus" className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Support Email</label>
                                    <input disabled={!settingsPerms.edit_company_profile} type="email" defaultValue="support@interiorplus.in" className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                                    <input disabled={!settingsPerms.edit_company_profile} type="tel" defaultValue="+91 80 1234 5678" className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Website</label>
                                    <input disabled={!settingsPerms.edit_company_profile} type="url" defaultValue="https://interiorplus.in" className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50" />
                                </div>
                            </div>
                            {settingsPerms.edit_company_profile && (
                                <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
                                    <button className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium">
                                        <Save size={16} /> Save Company Details
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Permissions Tab (Role Based) */}
            {activeTab === 'permissions' && canViewPermissions && (
                <div className="p-8 animate-fade-in relative">
                    {!settingsPerms.edit_access_control && <div className="absolute inset-0 bg-white/50 z-10 cursor-not-allowed"></div>}
                    <div className="mb-8">
                        <h1 className="text-2xl font-bold text-slate-800">System Permissions (Role Based)</h1>
                        <p className="text-slate-500">Configure global access controls for each role.</p>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                            <Shield className="text-indigo-600" size={24} />
                            <div>
                                <h2 className="text-lg font-bold text-slate-800">Role Capabilities</h2>
                                <p className="text-sm text-slate-500">Expand modules to configure specific actions.</p>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold border-b border-slate-200">
                                        <th className="p-4 w-1/3">Feature Module</th>
                                        <th className="p-4 text-center w-1/6">Owner (Admin)</th>
                                        <th className="p-4 text-center w-1/6">Manager (TL)</th>
                                        <th className="p-4 text-center w-1/6">Agent</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-sm">
                                    {features.map((feature) => (
                                        <React.Fragment key={feature.id}>
                                            <tr className={`transition-colors ${expandedModules.includes(feature.id) ? 'bg-slate-50' : 'hover:bg-slate-50'}`}>
                                                <td className="p-4">
                                                    <div className="flex items-center gap-2">
                                                        {feature.subPermissions.length > 0 ? (
                                                            <button onClick={() => toggleExpand(feature.id)} className="p-1 hover:bg-slate-200 rounded text-slate-400">
                                                                {expandedModules.includes(feature.id) ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}
                                                            </button>
                                                        ) : (
                                                            <div className="w-6"></div>
                                                        )}
                                                        <div>
                                                            <p className="font-bold text-slate-800">{feature.label}</p>
                                                            <p className="text-xs text-slate-500">{feature.description}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                
                                                <td className="p-4 text-center">
                                                    <div className="flex justify-center">
                                                        <button 
                                                            disabled={!settingsPerms.edit_access_control}
                                                            onClick={() => handleToggleModule('OWNER', feature.id)}
                                                            className={`transition-all duration-200 ${rolePermissions['OWNER'].includes(feature.id) ? 'text-indigo-600' : 'text-slate-300 hover:text-slate-400'}`}
                                                            title="Toggle Admin Access"
                                                        >
                                                            {rolePermissions['OWNER'].includes(feature.id) ? <CheckCircle2 size={24} fill="#e0e7ff" /> : <Circle size={24} />}
                                                        </button>
                                                    </div>
                                                </td>

                                                <td className="p-4 text-center">
                                                    <div className="flex justify-center">
                                                        <button 
                                                            disabled={!settingsPerms.edit_access_control}
                                                            onClick={() => handleToggleModule('MANAGER', feature.id)}
                                                            className={`transition-all duration-200 ${rolePermissions['MANAGER'].includes(feature.id) ? 'text-indigo-600' : 'text-slate-300 hover:text-slate-400'}`}
                                                        >
                                                            {rolePermissions['MANAGER'].includes(feature.id) ? <CheckCircle2 size={24} fill="#e0e7ff" /> : <Circle size={24} />}
                                                        </button>
                                                    </div>
                                                </td>

                                                <td className="p-4 text-center">
                                                    <div className="flex justify-center">
                                                        <button 
                                                            disabled={!settingsPerms.edit_access_control}
                                                            onClick={() => handleToggleModule('AGENT', feature.id)}
                                                            className={`transition-all duration-200 ${rolePermissions['AGENT'].includes(feature.id) ? 'text-indigo-600' : 'text-slate-300 hover:text-slate-400'}`}
                                                        >
                                                            {rolePermissions['AGENT'].includes(feature.id) ? <CheckCircle2 size={24} fill="#e0e7ff" /> : <Circle size={24} />}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>

                                            {expandedModules.includes(feature.id) && feature.subPermissions.map(sub => (
                                                <tr key={`${feature.id}-${sub.key}`} className="bg-slate-50/50">
                                                    <td className="p-4 pl-12 border-l-4 border-indigo-100">
                                                        <div className="flex items-center gap-2 text-slate-600">
                                                            <CornerDownRight size={14} className="text-slate-400" />
                                                            <span className="text-sm font-medium">{sub.label}</span>
                                                        </div>
                                                    </td>

                                                    <td className="p-4 text-center">
                                                        <div className="flex justify-center">
                                                            <button 
                                                                disabled={!settingsPerms.edit_access_control}
                                                                onClick={() => handleToggleGranular('OWNER', feature.id, sub.key)}
                                                                className={`${granularPermissions['OWNER']?.[feature.id]?.[sub.key] ? 'text-indigo-600' : 'text-slate-300'}`}
                                                            >
                                                                {granularPermissions['OWNER']?.[feature.id]?.[sub.key] ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                                                            </button>
                                                        </div>
                                                    </td>

                                                    <td className="p-4 text-center">
                                                        <div className="flex justify-center">
                                                            <button 
                                                                disabled={!settingsPerms.edit_access_control}
                                                                onClick={() => handleToggleGranular('MANAGER', feature.id, sub.key)}
                                                                className={`${granularPermissions['MANAGER']?.[feature.id]?.[sub.key] ? 'text-indigo-600' : 'text-slate-300'}`}
                                                            >
                                                                {granularPermissions['MANAGER']?.[feature.id]?.[sub.key] ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                                                            </button>
                                                        </div>
                                                    </td>

                                                    <td className="p-4 text-center">
                                                        <div className="flex justify-center">
                                                            <button 
                                                                disabled={!settingsPerms.edit_access_control}
                                                                onClick={() => handleToggleGranular('AGENT', feature.id, sub.key)}
                                                                className={`${granularPermissions['AGENT']?.[feature.id]?.[sub.key] ? 'text-indigo-600' : 'text-slate-300'}`}
                                                            >
                                                                {granularPermissions['AGENT']?.[feature.id]?.[sub.key] ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Employee Access Tab - Added Missing Section */}
            {activeTab === 'employee_access' && canViewPermissions && (
                <div className="p-8 animate-fade-in relative">
                    {!settingsPerms.edit_access_control && <div className="absolute inset-0 bg-white/50 z-10 cursor-not-allowed"></div>}
                    <div className="mb-8">
                        <h1 className="text-2xl font-bold text-slate-800">Employee Access Control</h1>
                        <p className="text-slate-500">Override permissions for specific employees.</p>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
                        <label className="block text-sm font-bold text-slate-700 mb-2">Select Employee</label>
                        <select 
                            value={selectedUserId} 
                            onChange={(e) => setSelectedUserId(e.target.value)}
                            className="w-full max-w-md p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white outline-none"
                        >
                            {users.map(u => (
                                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                            ))}
                        </select>
                    </div>

                    {selectedUser && (
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <UserCircle className="text-indigo-600" size={24} />
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-800">{selectedUser.name}'s Permissions</h2>
                                        <p className="text-sm text-slate-500">
                                            {selectedUser.useCustomPermissions 
                                                ? "Currently using custom permission overrides." 
                                                : `Currently using default ${selectedUser.role} permissions.`}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="text-sm font-medium text-slate-700">Enable Custom Overrides</span>
                                    <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                                        <input 
                                            type="checkbox" 
                                            checked={selectedUser.useCustomPermissions || false} 
                                            onChange={toggleUserCustomPermissions}
                                            disabled={!settingsPerms.edit_access_control}
                                            className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer peer checked:right-0 right-6"
                                            id="toggle-custom-perms"
                                        />
                                        <label 
                                            htmlFor="toggle-custom-perms" 
                                            className={`toggle-label block overflow-hidden h-6 rounded-full cursor-pointer transition-colors ${selectedUser.useCustomPermissions ? 'bg-indigo-600' : 'bg-slate-300'}`}
                                        ></label>
                                    </div>
                                </div>
                            </div>

                            {selectedUser.useCustomPermissions && (
                                <div className="p-6">
                                     {features.map(feature => {
                                         // Logic to determine if enabled for user
                                         const isModuleEnabled = selectedUser.customRolePermissions?.includes(feature.id) || false;
                                         const isExpanded = expandedUserModules.includes(feature.id);
                                         
                                         return (
                                            <div key={feature.id} className="mb-6 border border-slate-200 rounded-lg overflow-hidden transition-all">
                                                <div className="p-4 bg-slate-50 flex items-center justify-between">
                                                    <div 
                                                        className="flex items-center gap-3 cursor-pointer group" 
                                                        onClick={() => toggleUserModuleExpand(feature.id)}
                                                    >
                                                        <button 
                                                            type="button"
                                                            className="p-1 group-hover:bg-slate-200 rounded text-slate-400 transition-colors"
                                                        >
                                                            {isExpanded ? <ChevronDown size={20}/> : <ChevronRight size={20}/>}
                                                        </button>
                                                        <span className="font-bold text-slate-800">{feature.label}</span>
                                                    </div>
                                                    {/* Toggle Module visibility for user */}
                                                     <button 
                                                        disabled={!settingsPerms.edit_access_control}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            const current = selectedUser.customRolePermissions || [];
                                                            const updated = current.includes(feature.id) 
                                                                ? current.filter(id => id !== feature.id)
                                                                : [...current, feature.id];
                                                            
                                                            // Auto-expand if enabling
                                                            if (!isModuleEnabled) {
                                                                toggleUserModuleExpand(feature.id);
                                                            }

                                                            onUpdateUser({
                                                                ...selectedUser,
                                                                customRolePermissions: updated
                                                            });
                                                        }}
                                                        className={`${isModuleEnabled ? 'text-indigo-600' : 'text-slate-300'}`}
                                                    >
                                                        {isModuleEnabled ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                                                    </button>
                                                </div>
                                                
                                                {isExpanded && feature.subPermissions.length > 0 && (
                                                    <div className={`p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-t border-slate-100 ${!isModuleEnabled ? 'opacity-50 grayscale' : ''}`}>
                                                        {feature.subPermissions.map(sub => {
                                                            const isActionEnabled = selectedUser.customGranularPermissions?.[feature.id]?.[sub.key] || false;
                                                            return (
                                                                <button 
                                                                    key={sub.key}
                                                                    disabled={!settingsPerms.edit_access_control || !isModuleEnabled}
                                                                    onClick={() => handleUserPermissionChange(feature.id, sub.key)}
                                                                    className={`flex items-center gap-2 p-3 rounded-lg border text-sm transition-all ${isActionEnabled ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'} ${!isModuleEnabled ? 'cursor-not-allowed' : ''}`}
                                                                >
                                                                    {isActionEnabled ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                                                                    {sub.label}
                                                                </button>
                                                            )
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                         );
                                     })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Notifications Tab - Added Missing Section */}
            {activeTab === 'notifications' && canViewNotifications && (
                <div className="p-8 animate-fade-in relative">
                    {!settingsPerms.edit_notification_config && <div className="absolute inset-0 bg-white/50 z-10 cursor-not-allowed"></div>}
                    <div className="mb-8">
                        <h1 className="text-2xl font-bold text-slate-800">Notification Settings</h1>
                        <p className="text-slate-500">Configure how and when you receive alerts.</p>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden divide-y divide-slate-100">
                        {/* Email Alerts */}
                        <div className="p-6 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                                    <Mail size={24} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">Email Notifications</h3>
                                    <p className="text-sm text-slate-500">Receive daily summaries and urgent alerts via email.</p>
                                </div>
                            </div>
                             <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                                <input type="checkbox" defaultChecked name="toggle-email" id="toggle-email" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer peer checked:right-0 right-6"/>
                                <label htmlFor="toggle-email" className="toggle-label block overflow-hidden h-6 rounded-full bg-indigo-600 cursor-pointer peer-checked:bg-indigo-600 bg-slate-300"></label>
                            </div>
                        </div>

                        {/* Push Notifications */}
                        <div className="p-6 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
                                    <Smartphone size={24} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">Push Notifications</h3>
                                    <p className="text-sm text-slate-500">Get real-time updates on your mobile device.</p>
                                </div>
                            </div>
                             <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                                <input type="checkbox" defaultChecked name="toggle-push" id="toggle-push" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer peer checked:right-0 right-6"/>
                                <label htmlFor="toggle-push" className="toggle-label block overflow-hidden h-6 rounded-full bg-indigo-600 cursor-pointer peer-checked:bg-indigo-600 bg-slate-300"></label>
                            </div>
                        </div>

                         {/* Sound Alerts */}
                         <div className="p-6 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
                                    <Volume2 size={24} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">Sound Alerts</h3>
                                    <p className="text-sm text-slate-500">Play a sound when a new lead arrives or a call is missed.</p>
                                </div>
                            </div>
                             <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                                <input type="checkbox" defaultChecked name="toggle-sound" id="toggle-sound" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer peer checked:right-0 right-6"/>
                                <label htmlFor="toggle-sound" className="toggle-label block overflow-hidden h-6 rounded-full bg-indigo-600 cursor-pointer peer-checked:bg-indigo-600 bg-slate-300"></label>
                            </div>
                        </div>

                        {/* System Alerts */}
                        <div className="p-6 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-red-50 text-red-600 rounded-lg">
                                    <AlertTriangle size={24} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">Critical System Alerts</h3>
                                    <p className="text-sm text-slate-500">Notify me about security issues or system downtime.</p>
                                </div>
                            </div>
                             <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                                <input type="checkbox" defaultChecked disabled name="toggle-sys" id="toggle-sys" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer peer checked:right-0 right-6"/>
                                <label htmlFor="toggle-sys" className="toggle-label block overflow-hidden h-6 rounded-full bg-indigo-600 cursor-pointer peer-checked:bg-indigo-600 opacity-50"></label>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    </div>
  );
};

export default SettingsPage;