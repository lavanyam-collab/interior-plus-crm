import React, { useState, useRef, useEffect } from 'react';
import { User } from '../types';
import { Coffee, AlertCircle, CheckCircle, Search, Download, Calendar, Timer, ChevronDown, Lock, X } from 'lucide-react';

interface BreakReportProps {
  users: User[];
  currentUser: User;
  permissions?: Record<string, boolean>;
}

const BreakReport: React.FC<BreakReportProps> = ({ 
    users, 
    currentUser,
    permissions = { view_all: true, export: true, view_details: true }
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showDateMenu, setShowDateMenu] = useState(false);
  const [activeModal, setActiveModal] = useState<{title: string, data: any[]} | null>(null);
  const dateMenuRef = useRef<HTMLDivElement>(null);
  
  // Helper to format date as YYYY-MM-DD (Local Time) to avoid UTC issues
  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Helper to get relative dates for mock data
  const getRelativeDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return formatDate(d);
  };

  // Initial State: Today
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: formatDate(new Date()),
    end: formatDate(new Date())
  });
  const [selectedPreset, setSelectedPreset] = useState('Today');

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dateMenuRef.current && !dateMenuRef.current.contains(event.target as Node)) {
        setShowDateMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (activeModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [activeModal]);

  const applyPreset = (preset: string) => {
    const today = new Date();
    let start = new Date();
    let end = new Date();

    switch (preset) {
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
        end = new Date(); // Reset end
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

  // Mock Break Data (Dynamic Dates)
  const breakData = [
    { id: 1, userId: '3', date: getRelativeDate(0), type: 'Lunch Break', start: '01:00 PM', end: '01:45 PM', duration: '45m', status: 'Completed', limit: '60m' },
    { id: 2, userId: '1', date: getRelativeDate(0), type: 'Tea Break', start: '11:00 AM', end: '-', duration: '15m (Running)', status: 'On Break', limit: '15m' },
    { id: 3, userId: '2', date: getRelativeDate(0), type: 'Tea Break', start: '11:15 AM', end: '11:35 AM', duration: '20m', status: 'Exceeded', limit: '15m' },
    // Yesterday
    { id: 4, userId: '1', date: getRelativeDate(1), type: 'Lunch Break', start: '01:30 PM', end: '02:30 PM', duration: '60m', status: 'Completed', limit: '60m' },
    { id: 5, userId: '3', date: getRelativeDate(1), type: 'Short Break', start: '04:00 PM', end: '04:10 PM', duration: '10m', status: 'Completed', limit: '15m' },
    { id: 6, userId: '4', date: getRelativeDate(1), type: 'Lunch Break', start: '01:00 PM', end: '02:15 PM', duration: '75m', status: 'Exceeded', limit: '60m' },
    // Historical
    { id: 7, userId: '2', date: getRelativeDate(5), type: 'Lunch Break', start: '01:00 PM', end: '02:00 PM', duration: '60m', status: 'Completed', limit: '60m' },
    { id: 8, userId: '1', date: getRelativeDate(12), type: 'Tea Break', start: '04:00 PM', end: '04:30 PM', duration: '30m', status: 'Exceeded', limit: '15m' },
    { id: 9, userId: '3', date: getRelativeDate(28), type: 'Lunch Break', start: '01:00 PM', end: '01:45 PM', duration: '45m', status: 'Completed', limit: '60m' },
  ];

  const filteredBreaks = breakData.filter(item => {
    // Permission Check
    if (!permissions.view_all && item.userId !== currentUser.id) {
        return false;
    }

    const user = users.find(u => u.id === item.userId);
    const userName = user?.name || 'Unknown';
    const matchesSearch = userName.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Date Range Check (String Comparison 'YYYY-MM-DD')
    const matchesDate = item.date >= dateRange.start && item.date <= dateRange.end;

    return matchesSearch && matchesDate;
  });

  // Safe Date Formatter for Display (Avoids timezone shifts)
  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getDisplayLabel = () => {
    if (selectedPreset === 'Custom') {
       return `${formatDisplayDate(dateRange.start)} - ${formatDisplayDate(dateRange.end)}`;
    }
    if (dateRange.start === dateRange.end) {
       if (dateRange.start === formatDate(new Date())) return 'Today';
       if (dateRange.start === getRelativeDate(1)) return 'Yesterday';
       return formatDisplayDate(dateRange.start);
    }
    return selectedPreset;
  };

  const handleExportCSV = () => {
    if (filteredBreaks.length === 0) {
        alert("No break data to export for the selected date.");
        return;
    }

    const headers = ['Employee', 'Date', 'Break Type', 'Start Time', 'End Time', 'Duration', 'Limit', 'Status'];
    const rows = filteredBreaks.map(item => {
      const user = users.find(u => u.id === item.userId);
      return [
        user?.name || 'Unknown',
        item.date,
        item.type,
        item.date,
        item.start,
        item.end,
        item.duration,
        item.limit,
        item.status
      ].map(field => `"${field}"`).join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Break_Report_${dateRange.start}_to_${dateRange.end}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Deep Dive Handlers
  const handleStatClick = (type: 'ALL' | 'EXCEEDED' | 'ON_BREAK') => {
      if (permissions.view_details === false) return;

      let title = "Break Details";
      let data = filteredBreaks;

      switch(type) {
          case 'EXCEEDED':
              title = "Policy Violations (Exceeded)";
              data = filteredBreaks.filter(b => b.status === 'Exceeded');
              break;
          case 'ON_BREAK':
              title = "Currently On Break";
              data = filteredBreaks.filter(b => b.status === 'On Break');
              break;
          default:
              title = "All Break Records";
              break;
      }
      setActiveModal({ title, data });
  };

  const handleRowClick = (userId: string) => {
      if (permissions.view_details === false) return;
      
      const user = users.find(u => u.id === userId);
      const data = filteredBreaks.filter(b => b.userId === userId);
      setActiveModal({ title: `Break History: ${user?.name || 'Unknown'}`, data });
  };

  const presets = ['Today', 'Yesterday', 'This Week', 'Last Week', 'Last 15 Days', 'Last 30 Days', 'Custom'];

  return (
    <div className="h-full overflow-y-auto p-6 animate-fade-in bg-slate-50">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
           <h1 className="text-2xl font-bold text-slate-800">Break Activity Report</h1>
           <p className="text-slate-500">Monitor break times, duration, and adherence to schedule.</p>
        </div>
        <div className="flex gap-2" ref={dateMenuRef}>
            {/* Advanced Date Range Picker */}
            <div className="relative">
                <button 
                  onClick={() => setShowDateMenu(!showDateMenu)}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:border-indigo-400 hover:bg-slate-50 transition-all shadow-sm font-medium min-w-[200px] justify-between"
                >
                   <div className="flex items-center gap-2">
                     <Calendar size={18} className="text-slate-500"/>
                     <span className="whitespace-nowrap">{getDisplayLabel()}</span>
                   </div>
                   <ChevronDown size={16} className={`text-slate-400 transition-transform ${showDateMenu ? 'rotate-180' : ''}`}/>
                </button>

                {showDateMenu && (
                  <div className="absolute right-0 top-full mt-2 bg-white rounded-xl shadow-xl border border-slate-100 z-50 w-72 overflow-hidden animate-scale-in origin-top-right">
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

            {permissions.export ? (
                <button 
                    onClick={handleExportCSV}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-md font-medium transition-colors active:scale-95"
                >
                <Download size={18}/>
                Export Report
                </button>
            ) : (
                <button disabled className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-400 rounded-lg cursor-not-allowed">
                    <Lock size={18} />
                </button>
            )}
        </div>
      </div>

       {/* Stats Cards */}
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
         <div 
            onClick={() => handleStatClick('ALL')}
            className={`bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between transition-all ${permissions.view_details ? 'cursor-pointer hover:shadow-md hover:scale-[1.02]' : ''}`}
         >
             <div>
                <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Filtered Records</p>
                <h3 className="text-2xl font-bold text-slate-800 mt-1">
                    {filteredBreaks.length} <span className="text-sm font-normal text-slate-400">breaks</span>
                </h3>
             </div>
             <div className="p-3 bg-yellow-50 text-yellow-600 rounded-lg">
                <Coffee size={24} />
             </div>
         </div>
         <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
             <div>
                <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Avg Duration</p>
                <h3 className="text-2xl font-bold text-slate-800 mt-1">48m</h3>
             </div>
             <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                <Timer size={24} />
             </div>
         </div>
         <div 
            onClick={() => handleStatClick('EXCEEDED')}
            className={`bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between transition-all ${permissions.view_details ? 'cursor-pointer hover:shadow-md hover:scale-[1.02]' : ''}`}
         >
             <div>
                <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Policy Violations</p>
                <h3 className="text-2xl font-bold text-slate-800 mt-1">
                    {filteredBreaks.filter(b => b.status === 'Exceeded').length} <span className="text-sm text-red-500 font-medium">(Filtered)</span>
                </h3>
             </div>
             <div className="p-3 bg-red-50 text-red-600 rounded-lg">
                <AlertCircle size={24} />
             </div>
         </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input 
              type="text" 
              placeholder="Search by employee..." 
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
            <tr>
              <th className="p-4 border-b border-slate-100 w-1/4">Employee</th>
              <th className="p-4 border-b border-slate-100">Date</th>
              <th className="p-4 border-b border-slate-100">Break Type</th>
              <th className="p-4 border-b border-slate-100">Timing</th>
              <th className="p-4 border-b border-slate-100">Duration</th>
              <th className="p-4 border-b border-slate-100 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filteredBreaks.map((item) => {
              const user = users.find(u => u.id === item.userId);
              return (
                <tr 
                    key={item.id} 
                    onClick={() => handleRowClick(item.userId)}
                    className={`transition-colors ${permissions.view_details ? 'hover:bg-slate-50 cursor-pointer' : ''}`}
                >
                  <td className="p-4">
                     <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 overflow-hidden shrink-0">
                           <img src={user?.avatar} alt={user?.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="font-medium text-slate-800">{user?.name}</div>
                     </div>
                  </td>
                  <td className="p-4 text-slate-600 font-medium whitespace-nowrap">{formatDisplayDate(item.date)}</td>
                  <td className="p-4 text-slate-600">{item.type}</td>
                  <td className="p-4 text-slate-600 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-700">
                           {item.start} 
                           <span className="mx-1 text-slate-400">-</span> 
                           {item.end === '-' ? <span className="text-indigo-600 italic text-xs">Ongoing</span> : item.end}
                        </span>
                      </div>
                  </td>
                  <td className="p-4">
                      <div className="flex items-center gap-1.5">
                         <span className={`font-bold ${item.status === 'On Break' ? 'text-indigo-600' : 'text-slate-700'}`}>
                            {item.duration.replace('(Running)', '').trim()}
                         </span>
                         <span className="text-xs text-slate-400">/ {item.limit}</span>
                      </div>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium border flex items-center gap-1 w-fit ${
                        item.status === 'Completed' ? 'bg-green-50 text-green-700 border-green-200' :
                        item.status === 'On Break' ? 'bg-yellow-50 text-yellow-700 border-yellow-200 animate-pulse' :
                        'bg-red-50 text-red-700 border-red-200'
                        }`}>
                        {item.status === 'On Break' && <Coffee size={10} />}
                        {item.status === 'Exceeded' && <AlertCircle size={10} />}
                        {item.status === 'Completed' && <CheckCircle size={10} />}
                        {item.status}
                        </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
         {filteredBreaks.length === 0 && (
            <div className="p-12 text-center text-slate-400">
               <p>No break records found for the selected range.</p>
               <p className="text-xs mt-2">Try selecting "Last 30 Days" or a different custom range.</p>
            </div>
        )}
      </div>

      {/* Deep Dive Modal */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden animate-scale-in">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">{activeModal.title}</h3>
                        <p className="text-sm text-slate-500">{activeModal.data.length} records found</p>
                    </div>
                    <button 
                        onClick={() => setActiveModal(null)}
                        className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>
                <div className="overflow-y-auto flex-1">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold sticky top-0 z-10">
                            <tr>
                                <th className="p-4 bg-slate-50">Employee</th>
                                <th className="p-4 bg-slate-50">Date</th>
                                <th className="p-4 bg-slate-50">Type</th>
                                <th className="p-4 bg-slate-50">Duration</th>
                                <th className="p-4 bg-slate-50">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {activeModal.data.map((record) => {
                                const user = users.find(u => u.id === record.userId);
                                return (
                                    <tr key={record.id} className="hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-none">
                                        <td className="p-4 font-medium text-slate-800">{user?.name}</td>
                                        <td className="p-4 text-slate-600">{record.date}</td>
                                        <td className="p-4 text-slate-600">{record.type}</td>
                                        <td className="p-4">
                                            <span className="font-bold text-slate-700">{record.duration}</span>
                                            <span className="text-xs text-slate-400 ml-1">/ {record.limit}</span>
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                                                record.status === 'Completed' ? 'bg-green-50 text-green-700 border-green-200' :
                                                record.status === 'Exceeded' ? 'bg-red-50 text-red-700 border-red-200' :
                                                'bg-yellow-50 text-yellow-700 border-yellow-200'
                                            }`}>
                                                {record.status}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default BreakReport;