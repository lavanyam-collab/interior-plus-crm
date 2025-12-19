import React, { useState } from 'react';
import { Trash2, RefreshCw, AlertCircle, CheckCircle, User as UserIcon, Lock, EyeOff } from 'lucide-react';
import { Lead, User } from '../types';

interface DeletedItemsProps {
  deletedLeads: Lead[];
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  deletedUsers: User[];
  onRestoreUser: (id: string) => void;
  onPermanentDeleteUser: (id: string) => void;
  permissions?: Record<string, boolean>;
}

const DeletedItems: React.FC<DeletedItemsProps> = ({ 
  deletedLeads, 
  onRestore, 
  onPermanentDelete,
  deletedUsers,
  onRestoreUser,
  onPermanentDeleteUser,
  permissions = { restore: true, permanent_delete: true, view_details: true }
}) => {
  const [activeTab, setActiveTab] = useState<'leads' | 'users'>('leads');

  return (
    <div className="h-full overflow-y-auto p-6 animate-fade-in bg-slate-50">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Deleted Items</h1>
        <p className="text-slate-500">Recover accidentally deleted items or permanently remove them.</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden min-h-[400px]">
        <div className="flex border-b border-slate-100">
           <button 
             onClick={() => setActiveTab('leads')}
             className={`px-6 py-4 text-sm font-semibold transition-colors relative ${activeTab === 'leads' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
           >
             Leads <span className="ml-2 bg-slate-100 text-slate-600 py-0.5 px-2 rounded-full text-xs">{permissions.view_details ? deletedLeads.length : '?'}</span>
             {activeTab === 'leads' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600"></div>}
           </button>
           <button 
             onClick={() => setActiveTab('users')}
             className={`px-6 py-4 text-sm font-semibold transition-colors relative ${activeTab === 'users' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
           >
             Users <span className="ml-2 bg-slate-100 text-slate-600 py-0.5 px-2 rounded-full text-xs">{permissions.view_details ? deletedUsers.length : '?'}</span>
             {activeTab === 'users' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600"></div>}
           </button>
        </div>

        {/* View Details Restriction Check */}
        {!permissions.view_details ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                    <EyeOff size={32} className="text-slate-300" />
                </div>
                <h3 className="text-lg font-semibold text-slate-700">Access Restricted</h3>
                <p className="text-sm">You do not have permission to view detailed deleted items.</p>
            </div>
        ) : (
            <>
                {activeTab === 'leads' && (
                <div className="p-0">
                    {deletedLeads.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                        {deletedLeads.map(lead => (
                            <div key={lead.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between hover:bg-slate-50 transition-colors gap-4">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-full bg-red-100 text-red-500 flex items-center justify-center shrink-0">
                                    <Trash2 size={18} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">{lead.name}</h3>
                                    <p className="text-sm text-slate-500">{lead.email}</p>
                                    <div className="flex gap-2 mt-1">
                                        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">{lead.projectType}</span>
                                        <span className="text-xs text-slate-400 flex items-center">Deleted</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-3 pl-13 sm:pl-0">
                                {permissions.restore ? (
                                    <button 
                                        onClick={() => onRestore(lead.id)}
                                        className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors border border-indigo-100"
                                    >
                                        <RefreshCw size={16} /> Restore
                                    </button>
                                ) : <span className="text-slate-300 text-xs px-2"><Lock size={12}/> Locked</span>}

                                {permissions.permanent_delete ? (
                                    <button 
                                        onClick={() => {
                                        if(window.confirm('Are you sure you want to permanently delete this lead? This action cannot be undone.')) {
                                            onPermanentDelete(lead.id);
                                        }
                                        }}
                                        className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-red-700 bg-white border border-slate-200 rounded-lg hover:bg-red-50 hover:border-red-200 transition-colors"
                                    >
                                        <Trash2 size={16} /> Delete Forever
                                    </button>
                                ) : null}
                            </div>
                            </div>
                        ))}
                    </div>
                    ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle size={40} className="text-green-500 opacity-50" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-700">Trash is empty</h3>
                        <p>Great job! No deleted leads here.</p>
                    </div>
                    )}
                </div>
                )}

                {activeTab === 'users' && (
                <div className="p-0">
                    {deletedUsers.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                        {deletedUsers.map(user => (
                            <div key={user.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between hover:bg-slate-50 transition-colors gap-4">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-full bg-red-100 text-red-500 flex items-center justify-center shrink-0">
                                    <UserIcon size={18} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">{user.name}</h3>
                                    <p className="text-sm text-slate-500">{user.email}</p>
                                    <div className="flex gap-2 mt-1">
                                        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">{user.role}</span>
                                        <span className="text-xs text-slate-400 flex items-center">Deleted</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-3 pl-13 sm:pl-0">
                                {permissions.restore ? (
                                    <button 
                                        onClick={() => onRestoreUser(user.id)}
                                        className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors border border-indigo-100"
                                    >
                                        <RefreshCw size={16} /> Restore
                                    </button>
                                ) : <span className="text-slate-300 text-xs px-2"><Lock size={12}/> Locked</span>}

                                {permissions.permanent_delete ? (
                                    <button 
                                        onClick={() => {
                                        if(window.confirm('Are you sure you want to permanently delete this user? This action cannot be undone.')) {
                                            onPermanentDeleteUser(user.id);
                                        }
                                        }}
                                        className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-red-700 bg-white border border-slate-200 rounded-lg hover:bg-red-50 hover:border-red-200 transition-colors"
                                    >
                                        <Trash2 size={16} /> Delete Forever
                                    </button>
                                ) : null}
                            </div>
                            </div>
                        ))}
                    </div>
                    ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle size={40} className="text-green-500 opacity-50" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-700">No deleted users</h3>
                        <p>All users are currently active.</p>
                    </div>
                    )}
                </div>
                )}
            </>
        )}
      </div>
    </div>
  );
};

export default DeletedItems;