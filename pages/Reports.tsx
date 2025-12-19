import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Download, Calendar, ArrowRight, Lock, TrendingUp, PieChart as PieChartIcon, Filter, X, Table, ExternalLink, ChevronDown } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area } from 'recharts';

interface ReportsProps {
    permissions?: Record<string, boolean>;
}

const Reports: React.FC<ReportsProps> = ({ 
    permissions = { view_financials: true, export: true, view_details: true }
}) => {
  const [activeModal, setActiveModal] = useState<{title: string, columns: string[], data: any[]} | null>(null);
  
  // --- Date Picker State & Logic ---
  const [showDateMenu, setShowDateMenu] = useState(false);
  const dateMenuRef = useRef<HTMLDivElement>(null);
  
  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: formatDate(new Date(new Date().setDate(new Date().getDate() - 30))), // Default Last 30 Days
    end: formatDate(new Date())
  });
  const [selectedPreset, setSelectedPreset] = useState('Last 30 Days');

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
        start = new Date('2023-01-01'); // Start from a reasonable past date
        end = new Date();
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
  
  // --- Dynamic Data Generation based on Range ---
  // This simulates the "acting as per dates" requirement for charts and KPIs
  const dynamicData = useMemo(() => {
      const s = new Date(dateRange.start);
      const e = new Date(dateRange.end);
      const diffTime = Math.abs(e.getTime() - s.getTime());
      const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1); // Ensure at least 1 day

      // 1. KPI Calculations
      const baseCallsPerDay = 15;
      const baseRevenuePerDay = 45000; // ~45k per day
      
      // Add randomness
      const randomFactor = 0.8 + Math.random() * 0.4;
      
      const totalCalls = Math.floor(diffDays * baseCallsPerDay * randomFactor);
      const totalLeads = Math.floor(totalCalls / (3 + Math.random() * 2)); // roughly 3-5 calls per lead
      const avgCalls = (totalCalls / (totalLeads || 1)).toFixed(1);
      
      const conversionRateVal = (12 + Math.random() * 10).toFixed(1); // 12% - 22%
      
      const revenueRaw = Math.floor(diffDays * baseRevenuePerDay * randomFactor);
      let revenueDisplay = '';
      if (revenueRaw > 10000000) {
          revenueDisplay = `₹${(revenueRaw / 10000000).toFixed(2)} Cr`;
      } else if (revenueRaw > 100000) {
          revenueDisplay = `₹${(revenueRaw / 100000).toFixed(2)} L`;
      } else {
          revenueDisplay = `₹${revenueRaw.toLocaleString()}`;
      }

      // 2. Activity Data Generator
      const generateActivityData = () => {
          const dataPoints = [];
          
          // Only sample if range is extremely large (> 90 days), otherwise show daily
          let step = 1;
          if (diffDays > 90) step = Math.ceil(diffDays / 60);

          for (let i = 0; i < diffDays; i += step) {
              const current = new Date(s);
              current.setDate(current.getDate() + i);
              if (current > e) break; 

              // For very long ranges, just show Month/Year in tooltip, but axis handles formatting
              const dayName = current.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              
              dataPoints.push({
                  name: diffDays > 365 ? current.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }) : dayName,
                  leads: Math.floor(Math.random() * 40) + 5,
                  calls: Math.floor(Math.random() * 60) + 10,
                  sales: Math.floor(Math.random() * 8)
              });
          }
          return dataPoints;
      };

      // 3. Revenue Trend Generator
      const generateRevenueData = () => {
          const trendData = [];
          const isMonthly = diffDays > 60;
          const points = isMonthly ? 6 : Math.min(diffDays, 7);
          const interval = Math.ceil(diffDays / points);
          
          for(let i=0; i<points; i++) {
              const d = new Date(s);
              d.setDate(d.getDate() + (i * interval));
              if (d > e && i > 0) break;

              const label = isMonthly 
                ? d.toLocaleDateString('en-US', { month: 'short' })
                : d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
              
              trendData.push({
                  month: label,
                  current: Math.floor(Math.random() * 50) + 20,
                  previous: Math.floor(Math.random() * 40) + 15
              });
          }
          return trendData;
      };

      // 4. Funnel Generator
      const baseFunnel = Math.max(20, totalLeads); // Ensure chart looks good even with 0 leads
      const funnel = [
        { stage: 'Total Inquiries', count: Math.floor(baseFunnel), fill: '#e0e7ff' },
        { stage: 'Qualified Leads', count: Math.floor(baseFunnel * 0.75), fill: '#818cf8' },
        { stage: 'Design Proposed', count: Math.floor(baseFunnel * 0.45), fill: '#6366f1' },
        { stage: 'Negotiation', count: Math.floor(baseFunnel * 0.25), fill: '#4f46e5' },
        { stage: 'Closed Won', count: Math.floor(baseFunnel * (Number(conversionRateVal) / 100)), fill: '#312e81' },
      ];

      return {
          activity: generateActivityData(),
          revenueTrend: generateRevenueData(),
          kpis: {
              revenue: revenueDisplay,
              conversion: conversionRateVal,
              avgCalls: avgCalls
          },
          funnel: funnel
      };
  }, [dateRange]);

  // Use the dynamic data
  const data = dynamicData.activity;
  const revenueTrendData = dynamicData.revenueTrend;
  const funnelData = dynamicData.funnel;
  const kpis = dynamicData.kpis;

  // Project Distribution Data (Static relative percentages)
  const projectData = [
    { name: 'Full Renovation', value: 35, color: '#6366f1' },
    { name: 'Kitchen Remodel', value: 25, color: '#8b5cf6' },
    { name: 'Living Room', value: 20, color: '#ec4899' },
    { name: 'Commercial', value: 15, color: '#f43f5e' },
    { name: 'Bathroom', value: 5, color: '#eab308' },
  ];

  // --- Detailed Mock Data for Drill Downs ---
  const detailedAgentData = [
      { agent: 'Priya Sharma', role: 'Sales Manager', leads: 45, calls: 120, conversion: '22%', revenue: '₹12.5L', avgTime: '2h 15m' },
      { agent: 'Vikram Singh', role: 'Senior Executive', leads: 62, calls: 180, conversion: '18%', revenue: '₹8.2L', avgTime: '1h 45m' },
      { agent: 'Rajesh Kumar', role: 'Owner', leads: 15, calls: 40, conversion: '35%', revenue: '₹25.0L', avgTime: '0h 30m' },
      { agent: 'Anjali Desai', role: 'Design Consultant', leads: 28, calls: 95, conversion: '15%', revenue: '₹5.5L', avgTime: '3h 10m' },
      { agent: 'Rahul Verma', role: 'Sales Intern', leads: 12, calls: 50, conversion: '8%', revenue: '₹1.2L', avgTime: '4h 20m' },
  ];

  const revenueDetails = [
      { month: 'January', category: 'Residential', clients: 5, value: '₹22.5L', growth: '+12%' },
      { month: 'January', category: 'Commercial', clients: 2, value: '₹22.5L', growth: '+5%' },
      { month: 'February', category: 'Residential', clients: 6, value: '₹28.0L', growth: '+24%' },
      { month: 'February', category: 'Commercial', clients: 3, value: '₹24.0L', growth: '+8%' },
      { month: 'March', category: 'Residential', clients: 4, value: '₹18.0L', growth: '-10%' },
      { month: 'March', category: 'Commercial', clients: 4, value: '₹30.0L', growth: '+15%' },
  ];

  const funnelDetails = [
      { stage: 'Total Inquiries', count: 120, dropoff: '0%', avg_days: '0 days' },
      { stage: 'Qualified Leads', count: 85, dropoff: '29%', avg_days: '2 days' },
      { stage: 'Design Proposed', count: 45, dropoff: '47%', avg_days: '5 days' },
      { stage: 'Negotiation', count: 20, dropoff: '55%', avg_days: '8 days' },
      { stage: 'Closed Won', count: 12, dropoff: '40%', avg_days: '14 days' },
  ];

  const projectDetails = [
      { type: 'Full Renovation', leads: 45, closed: 8, avg_budget: '₹18L', conversion: '17%' },
      { type: 'Kitchen Remodel', leads: 30, closed: 6, avg_budget: '₹8L', conversion: '20%' },
      { type: 'Living Room', leads: 25, closed: 5, avg_budget: '₹5L', conversion: '20%' },
      { type: 'Commercial', leads: 15, closed: 2, avg_budget: '₹40L', conversion: '13%' },
      { type: 'Bathroom', leads: 5, closed: 1, avg_budget: '₹3L', conversion: '20%' },
  ];

  const handleOpenReport = (type: string) => {
      if (!permissions.view_details) return;

      switch(type) {
          case 'AGENT':
              const showRevenue = permissions.view_financials;
              const agentColumns = ['Agent', 'Role', 'Leads', 'Calls', 'Conversion', 'Avg Time'];
              if (showRevenue) {
                  // Insert 'Revenue' before 'Avg Time'
                  agentColumns.splice(5, 0, 'Revenue');
              }
              
              const agentData = detailedAgentData.map(d => {
                  const { revenue, ...rest } = d;
                  return showRevenue ? d : rest;
              });

              setActiveModal({
                  title: 'Agent Performance Details',
                  columns: agentColumns,
                  data: agentData
              });
              break;
          case 'REVENUE':
              setActiveModal({
                  title: 'Revenue Breakdown (Monthly)',
                  columns: ['Month', 'Category', 'Clients', 'Value', 'Growth'],
                  data: revenueDetails
              });
              break;
          case 'FUNNEL':
              setActiveModal({
                  title: 'Funnel Stage Analysis',
                  columns: ['Stage', 'Count', 'Dropoff Rate', 'Avg Days in Stage'],
                  data: funnelDetails
              });
              break;
          case 'PROJECT':
              setActiveModal({
                  title: 'Project Category Performance',
                  columns: ['Type', 'Total Leads', 'Closed Deals', 'Avg Budget', 'Conversion Rate'],
                  data: projectDetails
              });
              break;
      }
  };

  const handleExportReport = () => {
    // Generate CSV Content
    let csvContent = `Interior Plus CRM Report\n`;
    csvContent += `Generated On,${new Date().toLocaleString()}\n`;
    csvContent += `Period,${getDisplayLabel()}\n\n`;

    // KPI Section
    csvContent += `KPI Summary\n`;
    csvContent += `Total Revenue,${kpis.revenue}\n`;
    csvContent += `Avg Calls/Lead,${kpis.avgCalls}\n`;
    csvContent += `Conversion Rate,${kpis.conversion}%\n\n`;

    // Daily Activity Section
    csvContent += `Daily Activity Log\n`;
    csvContent += `Date,Leads,Calls,Sales\n`;
    data.forEach(row => {
        // Simple sanitization to remove commas in date if any
        csvContent += `"${row.name}",${row.leads},${row.calls},${row.sales}\n`;
    });
    csvContent += `\n`;

    // Agent Performance Section
    csvContent += `Agent Performance\n`;
    csvContent += `Agent,Role,Leads Handled,Calls Made,Conversion,Revenue,Avg Time\n`;
    detailedAgentData.forEach(agent => {
        // Permissions check for revenue in CSV
        const revenue = permissions.view_financials ? agent.revenue : 'N/A';
        csvContent += `"${agent.agent}","${agent.role}",${agent.leads},${agent.calls},"${agent.conversion}","${revenue}","${agent.avgTime}"\n`;
    });

    // Create Blob and Download with BOM for UTF-8 compatibility (fixes Rupee symbol issue)
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `CRM_Report_${dateRange.start}_${dateRange.end}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6 animate-fade-in bg-slate-50">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
           <h1 className="text-2xl font-bold text-slate-800">Reports & Analytics</h1>
           <p className="text-slate-500">Comprehensive insights into your CRM performance.</p>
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
                    onClick={handleExportReport}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-md font-medium transition-colors"
                >
                <Download size={18}/>
                Export
                </button>
            ) : (
                <button disabled className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-400 rounded-lg cursor-not-allowed">
                <Lock size={18}/>
                </button>
            )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 text-center transition-transform hover:scale-[1.02]">
             <p className="text-slate-500 text-sm font-medium">Avg Calls/Lead</p>
             <h3 className="text-3xl font-bold text-slate-800 mt-2">{kpis.avgCalls}</h3>
             <span className="text-xs text-green-600 font-bold bg-green-50 px-2 py-1 rounded-full mt-2 inline-block border border-green-100">High Efficiency</span>
         </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 text-center transition-transform hover:scale-[1.02]">
             <p className="text-slate-500 text-sm font-medium">Conversion Rate</p>
             <h3 className="text-3xl font-bold text-slate-800 mt-2">{kpis.conversion}%</h3>
              <span className="text-xs text-blue-600 font-bold bg-blue-50 px-2 py-1 rounded-full mt-2 inline-block border border-blue-100">+2.4% vs last week</span>
         </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 text-center relative overflow-hidden transition-transform hover:scale-[1.02]">
             <p className="text-slate-500 text-sm font-medium">Total Revenue</p>
             {permissions.view_financials ? (
                <>
                    <h3 className="text-3xl font-bold text-slate-800 mt-2">{kpis.revenue}</h3>
                    <span className="text-xs text-indigo-600 font-bold bg-indigo-50 px-2 py-1 rounded-full mt-2 inline-block border border-indigo-100">On Track</span>
                </>
             ) : (
                <div className="mt-4 flex flex-col items-center justify-center opacity-50">
                    <Lock size={24} className="mb-2" />
                    <span className="text-sm font-bold">Access Restricted</span>
                </div>
             )}
         </div>
      </div>

      {/* Strategic Insights Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Trend */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 relative group">
              <div className="flex justify-between items-center mb-6">
                  <div>
                      <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                          <TrendingUp size={20} className="text-indigo-600"/> Revenue Trend
                      </h2>
                      <p className="text-xs text-slate-500">Comparison over time (in Lakhs)</p>
                  </div>
                  <div className="flex gap-2">
                    {permissions.view_details ? (
                        <button onClick={() => handleOpenReport('REVENUE')} className="text-slate-400 hover:text-indigo-600 p-1.5 rounded hover:bg-slate-50">
                            <ExternalLink size={18} />
                        </button>
                    ) : <Lock size={16} className="text-slate-300"/>}
                  </div>
              </div>
              <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={revenueTrendData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10}/>
                          <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                          <Tooltip 
                              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                          />
                          <Legend wrapperStyle={{paddingTop: '20px'}}/>
                          <Line type="monotone" dataKey="current" name="Current" stroke="#6366f1" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                          <Line type="monotone" dataKey="previous" name="Previous" stroke="#cbd5e1" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                      </LineChart>
                  </ResponsiveContainer>
              </div>
          </div>

          {/* Lead Conversion Funnel */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 relative group">
              <div className="flex justify-between items-center mb-6">
                  <div>
                      <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                          <Filter size={20} className="text-indigo-600"/> Lead Conversion Funnel
                      </h2>
                      <p className="text-xs text-slate-500">Pipeline efficiency from inquiry to close</p>
                  </div>
                  <div className="flex gap-2">
                    {permissions.view_details ? (
                        <button onClick={() => handleOpenReport('FUNNEL')} className="text-slate-400 hover:text-indigo-600 p-1.5 rounded hover:bg-slate-50">
                            <ExternalLink size={18} />
                        </button>
                    ) : <Lock size={16} className="text-slate-300"/>}
                  </div>
              </div>
              <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={funnelData} layout="vertical" margin={{ left: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9"/>
                          <XAxis type="number" hide />
                          <YAxis dataKey="stage" type="category" width={100} axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 11, fontWeight: 500}} />
                          <Tooltip 
                              cursor={{fill: '#f8fafc'}}
                              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                          />
                          <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={32}>
                              {funnelData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.fill} />
                              ))}
                          </Bar>
                      </BarChart>
                  </ResponsiveContainer>
              </div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Activity Overview */}
         <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 lg:col-span-2 relative group">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-lg font-bold text-slate-800">Activity Overview</h2>
                    <p className="text-xs text-slate-500">Team performance across channels</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex gap-4 text-xs font-medium text-slate-500">
                        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-indigo-500"></div>Leads</span>
                        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-blue-400"></div>Calls</span>
                        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-green-400"></div>Sales</span>
                    </div>
                </div>
            </div>
            <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                {data.length > 20 ? (
                    <AreaChart data={data}>
                        <defs>
                            <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#60a5fa" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#4ade80" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#4ade80" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                        <XAxis 
                            dataKey="name" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fill: '#64748b', fontSize: 11}} 
                            dy={10} 
                            minTickGap={30}
                        />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}}/>
                        <Tooltip 
                            cursor={{stroke: '#6366f1', strokeWidth: 1, strokeDasharray: '5 5'}}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Area type="monotone" dataKey="leads" stackId="1" stroke="#6366f1" fill="url(#colorLeads)" />
                        <Area type="monotone" dataKey="calls" stackId="1" stroke="#60a5fa" fill="url(#colorCalls)" />
                        <Area type="monotone" dataKey="sales" stackId="1" stroke="#4ade80" fill="url(#colorSales)" />
                    </AreaChart>
                ) : (
                    <BarChart data={data} barSize={16}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                        <XAxis 
                            dataKey="name" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fill: '#64748b', fontSize: 11}} 
                            dy={10} 
                            interval={0}
                        />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}}/>
                        <Tooltip 
                            cursor={{fill: '#f8fafc'}}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Bar dataKey="leads" stackId="a" fill="#6366f1" radius={[0, 0, 4, 4]} />
                        <Bar dataKey="calls" stackId="a" fill="#60a5fa" />
                        <Bar dataKey="sales" stackId="a" fill="#4ade80" radius={[4, 4, 0, 0]} />
                    </BarChart>
                )}
                </ResponsiveContainer>
            </div>
         </div>

         {/* Project Type Distribution */}
         <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 relative group">
            <div className="mb-4 flex justify-between items-start">
                <div>
                    <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <PieChartIcon size={20} className="text-indigo-600"/> Project Mix
                    </h2>
                    <p className="text-xs text-slate-500">Distribution by project type</p>
                </div>
                <div className="flex gap-2">
                    {permissions.view_details ? (
                        <button onClick={() => handleOpenReport('PROJECT')} className="text-slate-400 hover:text-indigo-600 p-1.5 rounded hover:bg-slate-50">
                            <ExternalLink size={18} />
                        </button>
                    ) : <Lock size={16} className="text-slate-300"/>}
                </div>
            </div>
            <div className="h-56 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={projectData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                        >
                            {projectData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip />
                    </PieChart>
                </ResponsiveContainer>
                {/* Center Text */}
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                    <p className="text-2xl font-bold text-slate-800">100%</p>
                </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3 mt-4">
                {projectData.slice(0, 3).map((entry, index) => (
                    <div key={index} className="flex items-center gap-1.5 text-xs text-slate-600">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></div>
                        {entry.name}
                    </div>
                ))}
            </div>
         </div>
      </div>
      
      {/* Agent Performance Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
         <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <div>
                <h2 className="text-lg font-bold text-slate-800">Agent Performance Board</h2>
                <p className="text-xs text-slate-500">Top performers this month</p>
            </div>
            {permissions.view_details ? (
                <button 
                    onClick={() => handleOpenReport('AGENT')}
                    className="text-indigo-600 text-sm font-bold hover:text-indigo-800 flex items-center gap-1 transition-colors"
                >
                Full Report <ArrowRight size={16}/>
                </button>
            ) : <span className="text-xs text-slate-400 flex items-center gap-1"><Lock size={12}/> Locked</span>}
         </div>
         <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                    <th className="p-4">Agent</th>
                    <th className="p-4 text-center">Leads Handled</th>
                    <th className="p-4 text-center">Calls Made</th>
                    <th className="p-4 text-center">Conversion</th>
                    <th className="p-4 w-1/3">Target Progress</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                <tr className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">PS</div>
                            <div>
                                <p className="font-bold text-slate-800">Priya Sharma</p>
                                <p className="text-xs text-slate-500">Sales Manager</p>
                            </div>
                        </div>
                    </td>
                    <td className="p-4 text-center font-medium text-slate-700">45</td>
                    <td className="p-4 text-center font-medium text-slate-700">120</td>
                    <td className="p-4 text-center text-green-600 font-bold">22%</td>
                    <td className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                                <div className="bg-green-500 h-2 rounded-full transition-all duration-1000" style={{width: '92%'}}></div>
                            </div>
                            <span className="text-xs font-bold text-slate-600">92%</span>
                        </div>
                    </td>
                </tr>
                <tr className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">VS</div>
                            <div>
                                <p className="font-bold text-slate-800">Vikram Singh</p>
                                <p className="text-xs text-slate-500">Senior Executive</p>
                            </div>
                        </div>
                    </td>
                    <td className="p-4 text-center font-medium text-slate-700">62</td>
                    <td className="p-4 text-center font-medium text-slate-700">180</td>
                    <td className="p-4 text-center text-green-600 font-bold">18%</td>
                    <td className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                                <div className="bg-indigo-500 h-2 rounded-full transition-all duration-1000" style={{width: '85%'}}></div>
                            </div>
                            <span className="text-xs font-bold text-slate-600">85%</span>
                        </div>
                    </td>
                </tr>
                </tbody>
            </table>
         </div>
      </div>

      {/* Generic Report Drill-Down Modal */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden animate-scale-in">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                           <Table size={20} />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-slate-800">{activeModal.title}</h3>
                            <p className="text-sm text-slate-500">Detailed breakdown of the selected report.</p>
                        </div>
                    </div>
                    <button 
                        onClick={() => setActiveModal(null)}
                        className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>
                <div className="overflow-y-auto flex-1 p-6">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                            <tr>
                                {activeModal.columns.map((col, idx) => (
                                    <th key={idx} className={`p-4 ${idx === 0 ? 'rounded-tl-lg' : ''} ${idx === activeModal.columns.length - 1 ? 'rounded-tr-lg text-center' : 'text-left'}`}>
                                        {col}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {activeModal.data.map((row, index) => (
                                <tr key={index} className="hover:bg-slate-50 transition-colors">
                                    {Object.values(row).map((val: any, vIdx) => (
                                        <td key={vIdx} className={`p-4 ${vIdx === Object.values(row).length - 1 ? 'text-center font-medium' : 'text-slate-700'}`}>
                                            {val}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                    <button onClick={() => setActiveModal(null)} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">Close Report</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Reports;