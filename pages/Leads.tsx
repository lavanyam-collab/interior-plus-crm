import React, { useState, useEffect, useRef } from 'react';
import { Plus, Download, Search, Filter, Phone, Mail, MapPin, MoreHorizontal, Sparkles, Trash, Edit, ExternalLink, X, FileText, Upload, FileSpreadsheet, PhoneMissed, PhoneOff, ArrowUpRight, ArrowDownLeft, Clock, Calendar, ChevronDown } from 'lucide-react';
import { Lead, User, PermissionConfig, CallLog } from '../types';

interface LeadsProps {
  leads: Lead[];
  users: User[];
  onAddLead: (lead: Lead) => void;
  onImportLeads: (leads: Lead[]) => void;
  onUpdateLead: (lead: Lead) => void;
  onDeleteLead: (lead: Lead) => void; 
  initialSearch?: string;
  permissions?: Partial<PermissionConfig>;
  callHistory?: CallLog[]; // Optional to support existing calls, but we'll default it to empty
}

const statusColors: Record<string, string> = {
  'New': 'bg-blue-100 text-blue-700 border-blue-200',
  'Prospect': 'bg-purple-100 text-purple-700 border-purple-200',
  'In Progress': 'bg-yellow-100 text-yellow-700 border-yellow-200',
  'Completed': 'bg-green-100 text-green-700 border-green-200',
  'Lost': 'bg-red-100 text-red-700 border-red-200'
};

// Dropdown Menu Component
const ActionDropdown: React.FC<{ 
  onClose: () => void; 
  onDelete: () => void;
  onEdit: () => void;
  onView: () => void;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
}> = ({ onClose, onDelete, onEdit, onView, canEdit, canDelete, canViewDetails }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div ref={ref} className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-xl border border-slate-100 z-50 overflow-hidden animate-fade-in origin-top-right">
      <div className="py-1">
        {canViewDetails && (
            <button 
                onClick={(e) => {
                    e.stopPropagation();
                    onView();
                }}
                className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
            <ExternalLink size={14} /> View Details
            </button>
        )}
        {canEdit && (
            <button 
                onClick={(e) => {
                    e.stopPropagation();
                    onEdit();
                }}
                className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
            <Edit size={14} /> Edit Lead
            </button>
        )}
        <div className="border-t border-slate-100 my-1"></div>
        {canDelete && (
            <button 
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDelete();
            }} 
            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
            >
            <Trash size={14} /> Delete
            </button>
        )}
        {!canViewDetails && !canEdit && !canDelete && (
            <div className="px-4 py-2 text-xs text-slate-400">No actions available</div>
        )}
      </div>
    </div>
  );
};

const KanbanColumn: React.FC<{ 
  status: string, 
  items: Lead[], 
  openMenuId: string | null, 
  onToggleMenu: (id: string, e: React.MouseEvent) => void,
  onCloseMenu: () => void,
  onDeleteLead: (lead: Lead) => void;
  onEditLead: (lead: Lead) => void;
  onViewLead: (lead: Lead) => void;
  permissions?: Partial<PermissionConfig>;
}> = ({ status, items, openMenuId, onToggleMenu, onCloseMenu, onDeleteLead, onEditLead, onViewLead, permissions }) => (
  <div className="flex-1 min-w-[300px] bg-slate-100 rounded-xl p-4 flex flex-col h-full">
    <div className={`font-semibold mb-4 px-2 py-1 rounded-md inline-block text-sm whitespace-nowrap ${statusColors[status]}`}>
      {status} <span className="ml-1 opacity-75">({items.length})</span>
    </div>
    <div className="space-y-3 overflow-y-auto flex-1 pr-2 scrollbar-thin pb-20"> 
      {items.map(lead => (
        <div key={lead.id} onClick={() => onViewLead(lead)} className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 cursor-pointer hover:shadow-md transition-shadow group relative">
          <div className="flex justify-between items-start mb-2">
            <h4 className="font-semibold text-slate-800 hover:text-indigo-600 transition-colors">{lead.name}</h4>
            <div className="relative">
              <button 
                onClick={(e) => onToggleMenu(lead.id, e)}
                className={`text-slate-400 hover:text-indigo-600 transition-opacity p-1 rounded-md hover:bg-slate-100 ${openMenuId === lead.id ? 'opacity-100 bg-slate-100 text-indigo-600' : 'opacity-0 group-hover:opacity-100'}`}
              >
                 <MoreHorizontal size={16} />
              </button>
              {openMenuId === lead.id && (
                <ActionDropdown 
                  onClose={onCloseMenu}
                  onDelete={() => { onCloseMenu(); onDeleteLead(lead); }}
                  onEdit={() => { onCloseMenu(); onEditLead(lead); }}
                  onView={() => { onCloseMenu(); onViewLead(lead); }}
                  canEdit={permissions?.edit !== false}
                  canDelete={permissions?.delete !== false}
                  canViewDetails={permissions?.view_details !== false}
                />
              )}
            </div>
          </div>
          <p className="text-xs text-slate-500 mb-2 truncate">{lead.email}</p>
          <div className="flex flex-wrap gap-2 text-xs mb-3">
            <span className="bg-slate-50 px-2 py-1 rounded border border-slate-100 text-slate-600">{lead.projectType}</span>
            <span className="bg-slate-50 px-2 py-1 rounded border border-slate-100 text-slate-600">{lead.budget}</span>
          </div>
           <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
               <div className="text-xs text-slate-400">{new Date(lead.createdAt).toLocaleDateString('en-IN')}</div>
               <div className="flex gap-2">
                  <button className="p-1.5 hover:bg-indigo-50 rounded-full text-slate-400 hover:text-indigo-600 transition-colors" title="Call"><Phone size={14}/></button>
                  <button className="p-1.5 hover:bg-indigo-50 rounded-full text-slate-400 hover:text-indigo-600 transition-colors" title="Email"><Mail size={14}/></button>
               </div>
           </div>
        </div>
      ))}
    </div>
  </div>
);

const Leads: React.FC<LeadsProps> = ({ 
    leads: initialLeads, 
    users, 
    onAddLead, 
    onImportLeads, 
    onUpdateLead, 
    onDeleteLead, 
    initialSearch = '',
    permissions = { create: true, edit: true, delete: true, import: true, view_details: true },
    callHistory = []
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedStatus, setSelectedStatus] = useState('All Status');
  
  // --- Date Picker Logic ---
  const [showDateMenu, setShowDateMenu] = useState(false);
  const dateMenuRef = useRef<HTMLDivElement>(null);
  
  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: '2000-01-01', // Default to All Time so user sees data initially
    end: formatDate(new Date())
  });
  const [selectedPreset, setSelectedPreset] = useState('All Time');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dateMenuRef.current && !dateMenuRef.current.contains(event.target as Node)) {
        setShowDateMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const applyPreset = (preset: string) => {
    const today = new Date();
    let start = new Date();
    let end = new Date();

    switch (preset) {
      case 'All Time':
        start = new Date('2000-01-01'); // Far past
        end = new Date(); // Today
        break;
      case 'Today':
        break;
      case 'Yesterday':
        start.setDate(today.getDate() - 1);
        end.setDate(today.getDate() - 1);
        break;
      case 'This Week':
        const day = today.getDay();
        const diff = today.getDate() - day + (day === 0 ? -6 : 1);
        start.setDate(diff);
        break;
      case 'Last Week':
        const lastWeekDay = today.getDay();
        const lastWeekDiff = today.getDate() - lastWeekDay + (lastWeekDay === 0 ? -6 : 1) - 7;
        start.setDate(lastWeekDiff);
        const endDiff = lastWeekDiff + 6;
        end = new Date(); 
        end.setDate(endDiff);
        break;
      case 'Last 15 Days':
        start.setDate(today.getDate() - 15);
        break;
      case 'Last 30 Days':
        start.setDate(today.getDate() - 30);
        break;
      case 'Custom':
        break;
      default:
        break;
    }

    if (preset !== 'Custom') {
      setDateRange({ start: formatDate(start), end: formatDate(end) });
      setShowDateMenu(false);
    }
    setSelectedPreset(preset);
  };

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getDisplayLabel = () => {
    if (selectedPreset === 'All Time') return 'All Time';
    if (selectedPreset === 'Custom') {
      return `${formatDisplayDate(dateRange.start)} - ${formatDisplayDate(dateRange.end)}`;
    }
    if (dateRange.start === dateRange.end) {
        const todayStr = formatDate(new Date());
        const yestStr = formatDate(new Date(new Date().setDate(new Date().getDate() - 1)));
        if (dateRange.start === todayStr) return 'Today';
        if (dateRange.start === yestStr) return 'Yesterday';
        return formatDisplayDate(dateRange.start);
    }
    return selectedPreset;
  };

  const presets = ['All Time', 'Today', 'Yesterday', 'This Week', 'Last Week', 'Last 15 Days', 'Last 30 Days', 'Custom'];
  // -------------------------

  // Update local search term if prop changes (e.g. from Global Search)
  useEffect(() => {
    if (initialSearch) {
      setSearchTerm(initialSearch);
    }
  }, [initialSearch]);
  
  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [viewLead, setViewLead] = useState<Lead | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [importText, setImportText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Lock body scroll when modal is open
  useEffect(() => {
    if (showAddModal || showImportModal || viewLead) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [showAddModal, showImportModal, viewLead]);

  const [newLead, setNewLead] = useState<Partial<Lead>>({
    name: '',
    email: '',
    phone: '',
    location: '',
    budget: '',
    projectType: '',
    notes: '',
    status: 'New'
  });

  const filteredLeads = initialLeads.filter(l => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = l.name.toLowerCase().includes(searchLower) || 
                          l.email.toLowerCase().includes(searchLower) ||
                          l.phone.includes(searchTerm) ||
                          l.location.toLowerCase().includes(searchLower) ||
                          l.projectType.toLowerCase().includes(searchLower) ||
                          l.budget.toLowerCase().includes(searchLower) ||
                          l.status.toLowerCase().includes(searchLower);
    
    const matchesStatus = selectedStatus === 'All Status' || l.status === selectedStatus;
    
    // Date Filtering based on createdAt
    const leadDate = l.createdAt.split('T')[0]; // Extract YYYY-MM-DD
    const matchesDate = leadDate >= dateRange.start && leadDate <= dateRange.end;

    return matchesSearch && matchesStatus && matchesDate;
  });

  const allStatuses = ['New', 'Prospect', 'In Progress', 'Completed', 'Lost'];
  const statusesToShow = selectedStatus === 'All Status' ? allStatuses : [selectedStatus];

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing && newLead.id) {
       onUpdateLead(newLead as Lead);
    } else {
       const lead: Lead = {
         ...newLead as Lead,
         id: Math.random().toString(36).substr(2, 9),
         createdAt: new Date().toISOString()
       };
       onAddLead(lead);
    }
    setShowAddModal(false);
    resetForm();
  };

  const handleImportSubmit = () => {
    if (!importText.trim()) return;

    const lines = importText.trim().split('\n');
    const parsedLeads: Lead[] = [];

    lines.forEach(line => {
      const parts = line.split(',').map(p => p.trim());
      if (parts.length < 3) return;
      
      const agentName = parts[6] || '';
      const matchedAgent = users.find(u => u.name.toLowerCase() === agentName.toLowerCase());

      parsedLeads.push({
        id: Math.random().toString(36).substr(2, 9),
        name: parts[0] || 'Unknown',
        email: parts[1] || '',
        phone: parts[2] || '',
        projectType: parts[3] || 'General',
        budget: parts[4] || 'TBD',
        location: parts[5] || 'Unknown',
        status: 'New',
        assignedTo: matchedAgent?.id,
        notes: 'Imported from Sheets',
        createdAt: new Date().toISOString()
      });
    });

    if (parsedLeads.length > 0) {
      onImportLeads(parsedLeads);
      setShowImportModal(false);
      setImportText('');
      alert(`Successfully imported ${parsedLeads.length} leads.`);
    } else {
      alert("Could not parse any leads. Please check the format.");
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setImportText(text);
      };
      reader.readAsText(file);
    }
  };

  const resetForm = () => {
    setNewLead({
       name: '', email: '', phone: '', location: '', budget: '', projectType: '', notes: '', status: 'New'
    });
    setIsEditing(false);
  };

  const openAddModal = () => {
     resetForm();
     setShowAddModal(true);
  };

  const handleEditClick = (lead: Lead) => {
     setNewLead(lead);
     setIsEditing(true);
     setShowAddModal(true);
  };

  const handleViewClick = (lead: Lead) => {
     if (permissions.view_details === false) return; // Strict permission check
     setViewLead(lead);
  };

  const handleToggleMenu = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenMenuId(openMenuId === id ? null : id);
  };

  // Helper to filter calls for the viewed lead
  const getLeadCalls = (lead: Lead) => {
      if (!callHistory) return [];
      const normalizedPhone = lead.phone.replace(/\D/g, '');
      return callHistory.filter(c => {
          const callPhone = c.number.replace(/\D/g, '');
          // Basic check: match last 10 digits to handle country codes roughly
          return callPhone.endsWith(normalizedPhone) || normalizedPhone.endsWith(callPhone) || c.name.toLowerCase() === lead.name.toLowerCase();
      }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  return (
    <div className="flex flex-col h-full bg-slate-50" onClick={() => setOpenMenuId(null)}>
      {/* Header Actions */}
      <div className="p-6 pb-0 flex-none">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Lead Management</h1>
            <p className="text-slate-500">Manage all leads and assign them to agents.</p>
          </div>
          <div className="flex gap-3">
             <button 
               onClick={(e) => { e.stopPropagation(); setViewMode(viewMode === 'list' ? 'kanban' : 'list'); }}
               className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
             >
               {viewMode === 'list' ? <Sparkles size={18} className="text-purple-500"/> : <Filter size={18}/>}
               {viewMode === 'list' ? 'Kanban View' : 'List View'}
             </button>
            {/* Permission Check: Import */}
            {permissions.import !== false && (
                <button 
                onClick={(e) => { e.stopPropagation(); setShowImportModal(true); }}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                >
                <Download size={18} />
                Import
                </button>
            )}
            
            {/* Permission Check: Create */}
            {permissions.create !== false && (
                <button 
                onClick={(e) => { e.stopPropagation(); openAddModal(); }}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/30 font-medium"
                >
                <Plus size={18} />
                Add Lead
                </button>
            )}
          </div>
        </div>

        {/* Filters & Search & Date Picker */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 mb-6 flex flex-col xl:flex-row gap-4 justify-between items-center">
          <div className="flex flex-col sm:flex-row gap-4 w-full xl:w-auto">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  type="text" 
                  placeholder="Search leads..." 
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>

              {/* Date Picker Component */}
              <div className="relative z-20" ref={dateMenuRef}>
                <button 
                  onClick={(e) => { e.stopPropagation(); setShowDateMenu(!showDateMenu); }}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:border-indigo-400 hover:bg-slate-50 transition-all font-medium min-w-[200px] justify-between w-full sm:w-auto"
                >
                   <div className="flex items-center gap-2">
                     <Calendar size={18} className="text-slate-500"/>
                     <span className="whitespace-nowrap">{getDisplayLabel()}</span>
                   </div>
                   <ChevronDown size={16} className={`text-slate-400 transition-transform ${showDateMenu ? 'rotate-180' : ''}`}/>
                </button>

                {showDateMenu && (
                  <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 bg-white rounded-xl shadow-xl border border-slate-100 z-50 w-72 overflow-hidden animate-scale-in origin-top-right" onClick={(e) => e.stopPropagation()}>
                      <div className="p-2 grid grid-cols-2 gap-1 border-b border-slate-100">
                          {presets.filter(p => p !== 'Custom').map(preset => (
                              <button
                                key={preset}
                                onClick={() => applyPreset(preset)}
                                className={`px-3 py-2 text-sm text-left rounded-lg transition-colors ${selectedPreset === preset ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-slate-600 hover:bg-slate-50'}`}
                              >
                                  {preset}
                              </button>
                          ))}
                      </div>
                      
                      <div className="p-4 bg-slate-50/50">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Custom Range</p>
                          <div className="space-y-3">
                              <div>
                                  <label className="text-xs text-slate-500 block mb-1">From</label>
                                  <input 
                                    type="date" 
                                    value={dateRange.start}
                                    onChange={(e) => {
                                        setDateRange(prev => ({ ...prev, start: e.target.value }));
                                        setSelectedPreset('Custom');
                                    }}
                                    max={dateRange.end}
                                    className="w-full text-sm p-2 border border-slate-200 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                                  />
                              </div>
                              <div>
                                  <label className="text-xs text-slate-500 block mb-1">To</label>
                                  <input 
                                    type="date" 
                                    value={dateRange.end}
                                    onChange={(e) => {
                                        setDateRange(prev => ({ ...prev, end: e.target.value }));
                                        setSelectedPreset('Custom');
                                    }}
                                    min={dateRange.start}
                                    className="w-full text-sm p-2 border border-slate-200 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                                  />
                              </div>
                              <button 
                                onClick={() => setShowDateMenu(false)}
                                className="w-full py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm"
                              >
                                  Apply Filter
                              </button>
                          </div>
                      </div>
                  </div>
                )}
            </div>
          </div>

          <div className="flex gap-2 w-full xl:w-auto overflow-x-auto pb-1" onClick={(e) => e.stopPropagation()}>
               {['All Status', 'New', 'Prospect', 'In Progress', 'Completed', 'Lost'].map(status => (
                   <button 
                    key={status} 
                    onClick={() => setSelectedStatus(status)}
                    className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors border border-transparent 
                      ${selectedStatus === status 
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30' 
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 focus:border-indigo-500'}`}
                   >
                      {status}
                   </button>
               ))}
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden px-6 pb-6">
        {viewMode === 'list' ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col h-full overflow-hidden">
            <div className="overflow-auto flex-1 pb-24"> 
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 z-10 shadow-sm">
                  <tr className="text-slate-500 text-xs uppercase font-semibold">
                    <th className="p-4 bg-slate-50">Name</th>
                    <th className="p-4 bg-slate-50">Contact Info</th>
                    <th className="p-4 bg-slate-50">Project Details</th>
                    <th className="p-4 bg-slate-50">Status</th>
                    <th className="p-4 bg-slate-50">Assigned Agent</th>
                    <th className="p-4 bg-slate-50 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredLeads.map(lead => (
                    <tr key={lead.id} className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => handleViewClick(lead)}>
                      <td className="p-4 font-medium text-slate-800 hover:text-indigo-600 transition-colors">{lead.name}</td>
                      <td className="p-4 text-slate-600">
                        <div className="flex flex-col gap-1">
                          <span className="flex items-center gap-1.5"><Mail size={12}/> {lead.email}</span>
                          <span className="flex items-center gap-1.5"><Phone size={12}/> {lead.phone}</span>
                        </div>
                      </td>
                      <td className="p-4 text-slate-600">
                         <div className="flex flex-col gap-1">
                            <span className="font-medium">{lead.projectType}</span>
                            <span className="text-xs text-slate-400">{lead.budget} • {lead.location}</span>
                         </div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${statusColors[lead.status]}`}>
                          {lead.status}
                        </span>
                      </td>
                      <td className="p-4 text-slate-600">
                          {lead.assignedTo ? (
                              <div className="flex items-center gap-2">
                                  <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                                    {users.find(u => u.id === lead.assignedTo)?.name.charAt(0) || 'A'}
                                  </div>
                                  <span>{users.find(u => u.id === lead.assignedTo)?.name || 'Unknown Agent'}</span>
                              </div>
                          ) : <span className="text-slate-400 italic">Unassigned</span>}
                      </td>
                      <td className="p-4 text-right">
                         <div className="relative inline-block text-left">
                           <button 
                              onClick={(e) => handleToggleMenu(lead.id, e)}
                              className={`text-slate-400 hover:text-indigo-600 transition-colors p-2 rounded-full hover:bg-slate-100 ${openMenuId === lead.id ? 'bg-slate-100 text-indigo-600' : ''}`}
                           >
                               <MoreHorizontal size={18}/>
                           </button>
                           {openMenuId === lead.id && (
                             <ActionDropdown 
                                onClose={() => setOpenMenuId(null)}
                                onDelete={() => { setOpenMenuId(null); onDeleteLead(lead); }}
                                onEdit={() => { setOpenMenuId(null); handleEditClick(lead); }}
                                onView={() => { setOpenMenuId(null); handleViewClick(lead); }}
                                canEdit={permissions.edit !== false}
                                canDelete={permissions.delete !== false}
                                canViewDetails={permissions.view_details !== false}
                             />
                           )}
                         </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredLeads.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                      <Search size={48} className="mb-4 opacity-20" />
                      <p className="font-medium">No leads found</p>
                      <p className="text-sm mt-1">Try adjusting your search or date filter.</p>
                  </div>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full flex gap-4 overflow-x-auto pb-2">
             {statusesToShow.map(status => (
               <KanbanColumn 
                  key={status} 
                  status={status} 
                  items={filteredLeads.filter(l => l.status === status)}
                  openMenuId={openMenuId}
                  onToggleMenu={handleToggleMenu}
                  onCloseMenu={() => setOpenMenuId(null)}
                  onDeleteLead={onDeleteLead}
                  onEditLead={handleEditClick}
                  onViewLead={handleViewClick}
                  permissions={permissions}
               />
             ))}
          </div>
        )}
      </div>

      {/* Add Lead Modal */}
      {showAddModal && permissions.create !== false && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in px-4">
              <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all scale-100 flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex-none flex justify-between items-center">
              <div>
                 <h3 className="text-xl font-bold text-slate-800">{isEditing ? 'Edit Lead' : 'Add New Lead'}</h3>
                 <p className="text-slate-500 text-sm">Enter the details of the potential client.</p>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400"><X size={20}/></button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
               {/* ... Form Fields ... */}
               <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
                  <input required type="text" className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" 
                    value={newLead.name} onChange={e => setNewLead({...newLead, name: e.target.value})} placeholder="e.g. Rahul Sharma" />
               </div>
               <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email Address *</label>
                    <input required type="email" className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    value={newLead.email} onChange={e => setNewLead({...newLead, email: e.target.value})} placeholder="rahul@example.com" />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number *</label>
                    <input required type="tel" className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    value={newLead.phone} onChange={e => setNewLead({...newLead, phone: e.target.value})} placeholder="+91 98765 43210" />
                 </div>
               </div>
               
               <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Project Type</label>
                    <input type="text" className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    value={newLead.projectType} onChange={e => setNewLead({...newLead, projectType: e.target.value})} placeholder="e.g. Kitchen" />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Budget</label>
                    <select className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                        value={newLead.budget} onChange={e => setNewLead({...newLead, budget: e.target.value})}>
                        <option value="">Select Range</option>
                        <option value="< ₹5L">&lt; ₹5L</option>
                        <option value="₹5L - ₹10L">₹5L - ₹10L</option>
                        <option value="₹10L - ₹20L">₹10L - ₹20L</option>
                        <option value="₹20L+">₹20L+</option>
                    </select>
                 </div>
               </div>

               <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Location / Address</label>
                  <input type="text" className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    value={newLead.location} onChange={e => setNewLead({...newLead, location: e.target.value})} placeholder="e.g. Whitefield, Bangalore" />
               </div>

               <div>
                   <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                   <select className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                        value={newLead.status} onChange={e => setNewLead({...newLead, status: e.target.value as any})}>
                        {allStatuses.map(s => <option key={s} value={s}>{s}</option>)}
                   </select>
               </div>

               <div>
                   <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                   <textarea className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none h-24 resize-none"
                    value={newLead.notes} onChange={e => setNewLead({...newLead, notes: e.target.value})} placeholder="Client requirements..."></textarea>
               </div>

            </form>
            <div className="p-6 pt-0 flex gap-3 flex-none">
              <button onClick={() => setShowAddModal(false)} className="flex-1 py-2.5 border border-slate-200 text-slate-700 rounded-lg font-medium">Cancel</button>
              <button onClick={handleAddSubmit} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg font-medium">{isEditing ? 'Save Changes' : 'Add Lead'}</button>
            </div>
          </div>
         </div>
      )}

      {/* Import Modal */}
      {showImportModal && permissions.import !== false && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in px-4">
               <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                 <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">Import Leads</h3>
                    </div>
                    <button onClick={() => setShowImportModal(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400"><X size={20}/></button>
                 </div>
                 <div className="p-6 flex-1 overflow-y-auto">
                     <textarea 
                        className="w-full h-32 p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm font-mono"
                        value={importText}
                        onChange={(e) => setImportText(e.target.value)}
                        placeholder="Paste CSV data here..."
                     ></textarea>
                 </div>
                 <div className="p-6 pt-0 flex gap-3">
                     <button onClick={() => setShowImportModal(false)} className="flex-1 py-2.5 border border-slate-200 text-slate-700 rounded-lg font-medium">Cancel</button>
                     <button onClick={handleImportSubmit} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg font-medium">Import Leads</button>
                 </div>
             </div>
          </div>
      )}

       {/* Detailed View Lead Modal */}
       {viewLead && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in px-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden transform transition-all scale-100 flex flex-col max-h-[90vh]">
               {/* Modal Header */}
               <div className="p-6 border-b border-slate-100 flex-none flex justify-between items-start bg-slate-50">
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-xl font-bold">
                        {viewLead.name.charAt(0)}
                     </div>
                     <div>
                        <h3 className="text-2xl font-bold text-slate-800">{viewLead.name}</h3>
                        <div className="flex items-center gap-2 mt-1">
                           <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusColors[viewLead.status]}`}>
                              {viewLead.status}
                           </span>
                           <span className="text-xs text-slate-500">Added on {new Date(viewLead.createdAt).toLocaleDateString()}</span>
                        </div>
                     </div>
                  </div>
                  <button onClick={() => setViewLead(null)} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors"><X size={24}/></button>
               </div>
               
               {/* Modal Body */}
               <div className="flex-1 overflow-y-auto p-6">
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      {/* Left Column: Lead Details */}
                      <div className="md:col-span-1 space-y-6">
                         <div>
                            <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Contact Information</h4>
                            <div className="space-y-3">
                               <div className="flex items-center gap-3 text-slate-700 p-2 bg-slate-50 rounded-lg">
                                  <Mail size={16} className="text-slate-400"/> 
                                  <span className="text-sm font-medium">{viewLead.email}</span>
                               </div>
                               <div className="flex items-center gap-3 text-slate-700 p-2 bg-slate-50 rounded-lg">
                                  <Phone size={16} className="text-slate-400"/> 
                                  <span className="text-sm font-medium">{viewLead.phone}</span>
                               </div>
                               <div className="flex items-center gap-3 text-slate-700 p-2 bg-slate-50 rounded-lg">
                                  <MapPin size={16} className="text-slate-400"/> 
                                  <span className="text-sm font-medium">{viewLead.location}</span>
                               </div>
                            </div>
                         </div>
                         
                         <div>
                            <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Project Details</h4>
                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                               <div>
                                  <span className="text-xs text-slate-500 block">Project Type</span>
                                  <span className="font-medium text-slate-800">{viewLead.projectType}</span>
                               </div>
                               <div>
                                  <span className="text-xs text-slate-500 block">Budget Range</span>
                                  <span className="font-medium text-slate-800">{viewLead.budget}</span>
                               </div>
                               <div>
                                  <span className="text-xs text-slate-500 block">Assigned Agent</span>
                                  <div className="flex items-center gap-2 mt-1">
                                    <div className="w-5 h-5 rounded-full bg-slate-200 text-xs flex items-center justify-center font-bold">
                                       {users.find(u => u.id === viewLead.assignedTo)?.name.charAt(0) || 'A'}
                                    </div>
                                    <span className="text-sm font-medium text-slate-700">
                                       {users.find(u => u.id === viewLead.assignedTo)?.name || 'Unassigned'}
                                    </span>
                                  </div>
                               </div>
                            </div>
                         </div>

                         <div>
                            <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Notes</h4>
                            <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100 text-sm text-yellow-800 italic">
                               "{viewLead.notes || 'No notes available.'}"
                            </div>
                         </div>
                      </div>

                      {/* Right Column: Call History & Activity */}
                      <div className="md:col-span-2 border-l border-slate-100 pl-8">
                         <div className="flex items-center justify-between mb-4">
                            <h4 className="text-lg font-bold text-slate-800">Communication History</h4>
                            <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded-full font-medium">
                                {getLeadCalls(viewLead).length} Calls
                            </span>
                         </div>
                         
                         <div className="space-y-4">
                            {getLeadCalls(viewLead).length > 0 ? (
                               getLeadCalls(viewLead).map((call) => (
                                  <div key={call.id} className="flex gap-4 items-start p-4 bg-white border border-slate-100 rounded-xl hover:shadow-sm transition-shadow">
                                     <div className={`mt-1 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                        call.type === 'missed' ? 'bg-red-100 text-red-500' : 
                                        call.status === 'no-answer' ? 'bg-slate-100 text-slate-500' :
                                        call.type === 'inbound' ? 'bg-green-100 text-green-500' : 
                                        'bg-blue-100 text-blue-500'
                                     }`}>
                                        {call.type === 'missed' ? <PhoneMissed size={14}/> : 
                                         call.status === 'no-answer' ? <PhoneOff size={14}/> :
                                         call.type === 'inbound' ? <ArrowDownLeft size={14}/> : 
                                         <ArrowUpRight size={14}/>}
                                     </div>
                                     <div className="flex-1">
                                        <div className="flex justify-between items-start">
                                           <div>
                                              <p className="font-bold text-slate-800 text-sm capitalize">{call.type} Call</p>
                                              <div className="flex items-center gap-2 mt-1">
                                                 <Clock size={12} className="text-slate-400"/>
                                                 <span className="text-xs text-slate-500">{new Date(call.date).toLocaleString()}</span>
                                              </div>
                                           </div>
                                           <div className="text-right">
                                              <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                                                 call.status === 'completed' ? 'bg-green-50 text-green-600 border-green-100' : 'bg-slate-50 text-slate-500 border-slate-100'
                                              }`}>
                                                 {call.status}
                                              </span>
                                              {call.duration && <p className="text-xs text-slate-400 mt-1 font-mono">{call.duration}</p>}
                                           </div>
                                        </div>
                                     </div>
                                  </div>
                               ))
                            ) : (
                               <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                  <PhoneOff size={32} className="text-slate-300 mx-auto mb-2"/>
                                  <p className="text-slate-500 font-medium">No calls recorded yet</p>
                                  <p className="text-xs text-slate-400">Calls made via Call Center will appear here.</p>
                               </div>
                            )}
                         </div>
                      </div>
                   </div>
               </div>
               
               {/* Modal Footer Actions */}
               <div className="p-6 border-t border-slate-100 flex justify-end gap-3 bg-slate-50 flex-none">
                  {permissions.edit !== false && (
                    <button onClick={() => { setViewLead(null); handleEditClick(viewLead); }} className="px-6 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors shadow-sm">
                        Edit Lead
                    </button>
                  )}
                  <button 
                    onClick={() => { window.open(`tel:${viewLead.phone}`); }}
                    className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-500/30"
                  >
                     <Phone size={18} /> Call Now
                  </button>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};

export default Leads;