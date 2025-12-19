import React, { useState } from 'react';
import { User, Role } from '../types';
import { Search, MoreHorizontal, ArrowRight, ShieldCheck, Shield, Briefcase, Mail, User as UserIcon, PlusCircle, LayoutGrid, Users, Check, XCircle } from 'lucide-react';

interface HierarchyProps {
  users: User[];
  currentUser: User;
  onUpdateUser: (user: User) => void;
}

const getRoleBadge = (role: Role) => {
    switch(role) {
        case 'OWNER': return <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-[10px] font-bold border border-purple-200 flex items-center gap-1 w-fit"><ShieldCheck size={10}/> Admin</span>;
        case 'MANAGER': return <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold border border-blue-200 flex items-center gap-1 w-fit"><Shield size={10}/> Manager</span>;
        default: return <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold border border-emerald-200 flex items-center gap-1 w-fit"><Briefcase size={10}/> Agent</span>;
    }
};

interface UserCardProps {
    user: User;
    compact?: boolean;
    showRole?: boolean;
    menuOpenId: string | null;
    setMenuOpenId: (id: string | null) => void;
    onAssignManager: (userId: string, managerId: string) => void;
    allUsers: User[];
}

const UserCard: React.FC<UserCardProps> = ({ 
    user, 
    compact = false, 
    showRole = true,
    menuOpenId,
    setMenuOpenId,
    onAssignManager,
    allUsers
}) => {
    const isMenuOpen = menuOpenId === user.id;

    // Filter potential parents
    const potentialOwners = allUsers.filter(u => u.role === 'OWNER' && u.id !== user.id);
    const potentialManagers = allUsers.filter(u => u.role === 'MANAGER' && u.id !== user.id);
    
    return (
      <div className={`relative bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3 transition-all hover:shadow-md ${compact ? 'py-2' : ''} ${isMenuOpen ? 'z-50 border-indigo-300 ring-2 ring-indigo-100 shadow-lg' : ''}`}>
          <div className="relative shrink-0">
              <img src={user.avatar} alt={user.name} className={`${compact ? 'w-8 h-8' : 'w-10 h-10'} rounded-full object-cover border border-slate-100`} />
              <div className={`absolute bottom-0 right-0 ${compact ? 'w-2 h-2' : 'w-2.5 h-2.5'} rounded-full border-2 border-white ${user.status === 'active' ? 'bg-green-500' : 'bg-slate-300'}`}></div>
          </div>
          
          <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                  <h4 className={`font-bold text-slate-800 truncate ${compact ? 'text-xs' : 'text-sm'}`}>{user.name}</h4>
                  {showRole && getRoleBadge(user.role)}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500" title="Designation / Post">
                  <Briefcase size={10} className="text-slate-400" />
                  <span className="truncate font-medium">{user.designation || user.role}</span>
              </div>
          </div>

          <div className="relative">
              <button 
                  onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpenId(isMenuOpen ? null : user.id);
                  }}
                  className={`p-1.5 rounded transition-colors ${isMenuOpen ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-600'}`}
              >
                  <MoreHorizontal size={16} />
              </button>

              {isMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-lg shadow-xl border border-slate-100 z-[100] overflow-hidden animate-fade-in origin-top-right">
                      <div className="p-3 bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-500 uppercase flex justify-between items-center">
                          <span>Reassign {user.name}</span>
                          <button onClick={(e) => { e.stopPropagation(); setMenuOpenId(null); }} className="text-slate-400 hover:text-slate-600"><XCircle size={14}/></button>
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                          
                          {/* Option 1: Unassign */}
                          <div className="p-1">
                            <button 
                                onClick={(e) => { e.stopPropagation(); onAssignManager(user.id, ''); }}
                                className={`w-full text-left px-3 py-2 text-xs rounded flex items-center gap-3 transition-colors ${!user.managerId ? 'bg-slate-50 text-slate-400 cursor-default' : 'text-red-600 hover:bg-red-50'}`}
                                disabled={!user.managerId}
                            >
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${!user.managerId ? 'bg-slate-200' : 'bg-red-100 text-red-500'}`}>
                                    <Users size={14} />
                                </div>
                                <div>
                                    <span className="font-bold block">{!user.managerId ? 'Currently Unassigned' : 'Move to Unassigned'}</span>
                                    <span className="text-[10px] opacity-70">
                                        {!user.managerId ? 'User has no manager' : 'Remove current manager'}
                                    </span>
                                </div>
                                {!user.managerId && <Check size={14} className="ml-auto text-slate-400"/>}
                            </button>
                          </div>

                          {/* Option 2: Owners */}
                          {potentialOwners.length > 0 && (
                              <div className="mt-1">
                                  <div className="px-3 py-1.5 text-[10px] font-bold text-purple-700 bg-purple-50 border-y border-purple-100 tracking-wider flex items-center gap-1">
                                      <ShieldCheck size={10}/> Leadership (Owners)
                                  </div>
                                  <div className="p-1">
                                    {potentialOwners.map(mgr => (
                                        <button 
                                            key={mgr.id}
                                            onClick={(e) => { e.stopPropagation(); onAssignManager(user.id, mgr.id); }}
                                            className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 rounded flex items-center justify-between group mb-0.5"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <img src={mgr.avatar} className="w-8 h-8 rounded-full border border-slate-100 shrink-0"/>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-bold truncate">{mgr.name}</span>
                                                    <span className="text-[10px] text-slate-500 group-hover:text-indigo-600 truncate">{mgr.designation || 'Owner'}</span>
                                                </div>
                                            </div>
                                            {user.managerId === mgr.id && <Check size={14} className="text-green-500 shrink-0"/>}
                                        </button>
                                    ))}
                                  </div>
                              </div>
                          )}

                          {/* Option 3: Managers */}
                          {potentialManagers.length > 0 && (
                              <div className="mt-1">
                                  <div className="px-3 py-1.5 text-[10px] font-bold text-blue-700 bg-blue-50 border-y border-blue-100 tracking-wider flex items-center gap-1">
                                      <Shield size={10}/> Team Managers
                                  </div>
                                  <div className="p-1">
                                    {potentialManagers.map(mgr => (
                                        <button 
                                            key={mgr.id}
                                            onClick={(e) => { e.stopPropagation(); onAssignManager(user.id, mgr.id); }}
                                            className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 rounded flex items-center justify-between group mb-0.5"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <img src={mgr.avatar} className="w-8 h-8 rounded-full border border-slate-100 shrink-0"/>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-bold truncate">{mgr.name}</span>
                                                    <span className="text-[10px] text-slate-500 group-hover:text-indigo-600 truncate">{mgr.designation || 'Manager'}</span>
                                                </div>
                                            </div>
                                            {user.managerId === mgr.id && <Check size={14} className="text-green-500 shrink-0"/>}
                                        </button>
                                    ))}
                                  </div>
                              </div>
                          )}
                      </div>
                  </div>
              )}
          </div>
      </div>
    );
};

const Hierarchy: React.FC<HierarchyProps> = ({ users, currentUser, onUpdateUser }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  // Filter users based on search
  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.designation?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Grouping Logic
  const owners = filteredUsers.filter(u => u.role === 'OWNER');
  const managers = filteredUsers.filter(u => u.role === 'MANAGER');
  // Agents who have a manager
  const agentsWithManagers = filteredUsers.filter(u => u.role === 'AGENT' && u.managerId);
  // Everyone else (Agents without managers, or odd roles not caught)
  const unassigned = filteredUsers.filter(u => !u.managerId && u.role !== 'OWNER');

  const handleAssignManager = (userId: string, newManagerId: string) => {
      const userToUpdate = users.find(u => u.id === userId);
      if (userToUpdate) {
          onUpdateUser({ ...userToUpdate, managerId: newManagerId });
          setMenuOpenId(null);
      }
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-hidden" onClick={() => setMenuOpenId(null)}>
      {/* Header */}
      <div className="px-8 py-6 border-b border-slate-200 bg-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
          <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                  <LayoutGrid className="text-indigo-600"/> Team Structure
              </h1>
              <p className="text-slate-500 text-sm mt-1">Organize your teams into operational pods.</p>
          </div>
          <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                  type="text" 
                  placeholder="Find employee..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
          </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-7xl mx-auto space-y-10 pb-40"> {/* Increased bottom padding to accommodate popups */}
              
              {/* 1. Executive Leadership - Only show if there are owners visible */}
              {owners.length > 0 && (
                  <section>
                      <div className="flex items-center gap-4 mb-6">
                          <div className="h-px flex-1 bg-slate-200"></div>
                          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">Executive Leadership</h2>
                          <div className="h-px flex-1 bg-slate-200"></div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 justify-center">
                          {owners.map(owner => {
                              const directReports = users.filter(u => u.managerId === owner.id);
                              
                              return (
                                <div key={owner.id} className="bg-white border border-purple-100 rounded-2xl shadow-sm flex flex-col h-full hover:shadow-md transition-shadow relative group">
                                    <div className="p-4 bg-purple-50/30 border-b border-purple-100 rounded-t-2xl relative">
                                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-t-2xl"></div>
                                        <p className="text-[10px] font-bold text-purple-400 uppercase tracking-wider mb-2 mt-1">Executive</p>
                                        <UserCard 
                                          user={owner} 
                                          menuOpenId={menuOpenId} 
                                          setMenuOpenId={setMenuOpenId} 
                                          onAssignManager={handleAssignManager} 
                                          allUsers={users}
                                        />
                                    </div>
                                    
                                    <div className="p-4 flex-1 bg-white rounded-b-2xl">
                                        <div className="flex justify-between items-center mb-3">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                                Direct Reports ({directReports.length})
                                            </p>
                                        </div>
                                        
                                        <div className="space-y-3">
                                            {directReports.length > 0 ? (
                                                directReports.map(member => (
                                                    <UserCard 
                                                      key={member.id} 
                                                      user={member} 
                                                      compact 
                                                      showRole={true} 
                                                      menuOpenId={menuOpenId} 
                                                      setMenuOpenId={setMenuOpenId} 
                                                      onAssignManager={handleAssignManager} 
                                                      allUsers={users}
                                                    />
                                                ))
                                            ) : (
                                                <div className="py-6 flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-50 rounded-xl">
                                                    <span className="text-xs italic">No direct reports</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                              );
                          })}
                      </div>
                  </section>
              )}

              {/* 2. Operational Teams (Managers + their Reports) */}
              <section>
                  <div className="flex items-center gap-4 mb-6">
                      <div className="h-px flex-1 bg-slate-200"></div>
                      <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">Operational Teams</h2>
                      <div className="h-px flex-1 bg-slate-200"></div>
                  </div>
                  
                  {managers.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                          {managers.map(manager => {
                              // Find direct reports for this manager
                              const teamMembers = users.filter(u => u.managerId === manager.id);
                              
                              return (
                                  <div key={manager.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col h-full hover:shadow-md transition-shadow overflow-visible">
                                      {/* Team Head */}
                                      <div className="p-4 bg-slate-50 border-b border-slate-100 rounded-t-2xl relative z-10">
                                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Team Lead</p>
                                          <UserCard 
                                            user={manager} 
                                            menuOpenId={menuOpenId} 
                                            setMenuOpenId={setMenuOpenId} 
                                            onAssignManager={handleAssignManager} 
                                            allUsers={users}
                                          />
                                      </div>
                                      
                                      {/* Team Members */}
                                      <div className="p-4 flex-1 bg-white rounded-b-2xl relative z-0">
                                          <div className="flex justify-between items-center mb-3">
                                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                                  Team Members ({teamMembers.length})
                                              </p>
                                          </div>
                                          
                                          <div className="space-y-3 min-h-[100px]">
                                              {teamMembers.length > 0 ? (
                                                  teamMembers.map(member => (
                                                      <UserCard 
                                                        key={member.id} 
                                                        user={member} 
                                                        compact 
                                                        showRole={false} 
                                                        menuOpenId={menuOpenId} 
                                                        setMenuOpenId={setMenuOpenId} 
                                                        onAssignManager={handleAssignManager} 
                                                        allUsers={users}
                                                      />
                                                  ))
                                              ) : (
                                                  <div className="h-full flex flex-col items-center justify-center text-slate-300 py-6 border-2 border-dashed border-slate-100 rounded-xl">
                                                      <UserIcon size={24} className="mb-1 opacity-50"/>
                                                      <span className="text-xs">No team members assigned</span>
                                                  </div>
                                              )}
                                          </div>
                                      </div>
                                  </div>
                              );
                          })}
                      </div>
                  ) : (
                      <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-xl">
                          <p className="text-slate-400">No managers found. Promote users to 'Manager' role to create teams.</p>
                      </div>
                  )}
              </section>

              {/* 3. Unassigned Pool */}
              {unassigned.length > 0 && (
                  <section className="bg-slate-100 rounded-2xl p-6 border border-slate-200">
                      <div className="flex items-center justify-between mb-6">
                          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                              <Users size={16} /> Unassigned Talent Pool 
                              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-xs">{unassigned.length}</span>
                          </h2>
                          <p className="text-xs text-slate-400 hidden sm:block">Assign these users to a manager to move them into a team.</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                          {unassigned.map(user => (
                              <UserCard 
                                key={user.id} 
                                user={user} 
                                compact 
                                menuOpenId={menuOpenId} 
                                setMenuOpenId={setMenuOpenId} 
                                onAssignManager={handleAssignManager} 
                                allUsers={users}
                              />
                          ))}
                      </div>
                  </section>
              )}
          </div>
      </div>
    </div>
  );
};

export default Hierarchy;