import React, { useState, useEffect } from 'react';
import { Users, Target, Clock, Phone, ArrowUp, ArrowDown, CheckCircle, AlertCircle, PhoneMissed, X, Mail, XCircle, Lock } from 'lucide-react';
import { User, Lead, StatCardProps } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';

interface DashboardProps {
  user: User;
  leads: Lead[];
  permissions?: Record<string, boolean>;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, subtext, icon, trend, trendValue, color = 'blue', onClick }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    red: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600',
  };

  return (
    <div 
      onClick={onClick}
      className={`bg-white p-6 rounded-xl shadow-sm border border-slate-100 transition-all ${onClick ? 'cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-[0.98]' : 'hover:shadow-md cursor-default'}`}
    >
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
          {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
      {(trend || trendValue) && (
        <div className="mt-4 flex items-center gap-2 text-xs font-medium">
          {trend === 'up' && <ArrowUp className="w-3 h-3 text-green-500" />}
          {trend === 'down' && <ArrowDown className="w-3 h-3 text-red-500" />}
          <span className={trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-500' : 'text-slate-500'}>
            {trendValue}
          </span>
          <span className="text-slate-400">vs last month</span>
        </div>
      )}
    </div>
  );
};

type ModalType = 'ALL' | 'PROSPECT' | 'IN_PROGRESS' | 'COMPLETED' | 'LOST' | 'CALLBACK_ALL' | 'CALLBACK_COMPLETED' | 'CALLBACK_PENDING' | 'CALLBACK_OVERDUE' | null;

const Dashboard: React.FC<DashboardProps> = ({ 
    user, 
    leads,
    permissions = { view_revenue: true, view_team_stats: true, view_details: true } 
}) => {
  const [activeModal, setActiveModal] = useState<ModalType>(null);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (activeModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [activeModal]);

  // If view_team_stats is false, filter leads to only assigned to current user
  const visibleLeads = permissions.view_team_stats ? leads : leads.filter(l => l.assignedTo === user.id);

  // Calculated stats from props
  const totalLeads = visibleLeads.length;
  const prospects = visibleLeads.filter(l => l.status === 'Prospect').length;
  const inProgress = visibleLeads.filter(l => l.status === 'In Progress').length;
  const completed = visibleLeads.filter(l => l.status === 'Completed').length;
  const lost = visibleLeads.filter(l => l.status === 'Lost').length;

  // Callback Stats Calculation
  const callbacksTotal = visibleLeads.length; // Assuming every lead needs a callback at some point
  const callbacksCompleted = visibleLeads.filter(l => l.lastContacted).length;
  const callbacksPending = visibleLeads.filter(l => !l.lastContacted).length;
  
  // Logic for overdue: Created more than 7 days ago and not yet contacted
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const callbacksOverdue = visibleLeads.filter(l => !l.lastContacted && new Date(l.createdAt) < sevenDaysAgo).length;

  const data = [
    { name: 'New', value: visibleLeads.filter(l => l.status === 'New').length, color: '#6366f1' },
    { name: 'In Progress', value: inProgress, color: '#eab308' },
    { name: 'Prospects', value: prospects, color: '#3b82f6' },
    { name: 'Completed', value: completed, color: '#22c55e' },
    { name: 'Lost', value: lost, color: '#ef4444' },
  ];

  const activityData = [
    { name: 'Mon', calls: 4, leads: 2 },
    { name: 'Tue', calls: 7, leads: 5 },
    { name: 'Wed', calls: 5, leads: 3 },
    { name: 'Thu', calls: 9, leads: 6 },
    { name: 'Fri', calls: 6, leads: 4 },
  ];

  const getModalData = () => {
    switch (activeModal) {
      case 'PROSPECT':
        return { title: 'Prospects', data: visibleLeads.filter(l => l.status === 'Prospect') };
      case 'IN_PROGRESS':
        return { title: 'In Progress Leads', data: visibleLeads.filter(l => l.status === 'In Progress') };
      case 'COMPLETED':
        return { title: 'Completed Sales', data: visibleLeads.filter(l => l.status === 'Completed') };
      case 'LOST':
        return { title: 'Lost Leads (Negative)', data: visibleLeads.filter(l => l.status === 'Lost') };
      case 'CALLBACK_ALL':
        return { title: 'All Callbacks', data: visibleLeads };
      case 'CALLBACK_COMPLETED':
        return { title: 'Completed Callbacks', data: visibleLeads.filter(l => l.lastContacted) };
      case 'CALLBACK_PENDING':
        return { title: 'Pending Callbacks', data: visibleLeads.filter(l => !l.lastContacted) };
      case 'CALLBACK_OVERDUE':
        return { title: 'Overdue Callbacks (>7 Days)', data: visibleLeads.filter(l => !l.lastContacted && new Date(l.createdAt) < sevenDaysAgo) };
      default:
        return { title: 'All Leads', data: visibleLeads };
    }
  };

  const modalContent = activeModal ? getModalData() : { title: '', data: [] };

  return (
    <div className="h-full overflow-y-auto p-6 animate-fade-in">
      <div className="space-y-6">
        {/* Welcome Section */}
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Welcome back, {user.name}!</h1>
            <p className="text-slate-500">
                {permissions.view_team_stats ? "Overview of company performance." : "Overview of your personal performance."}
            </p>
          </div>
          {!permissions.view_team_stats && (
              <div className="px-3 py-1 bg-yellow-50 text-yellow-700 rounded-full text-xs font-medium border border-yellow-200 flex items-center gap-1">
                  <Lock size={12}/> Limited View
              </div>
          )}
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          <StatCard 
            title="Total Leads" 
            value={totalLeads} 
            icon={<Users size={24} />} 
            trend="up" 
            trendValue="12%"
            color="blue"
            onClick={permissions.view_details ? () => setActiveModal('ALL') : undefined}
          />
          <StatCard 
            title="Prospects" 
            value={prospects} 
            subtext="Interested leads"
            icon={<Target size={24} />} 
            trend="up" 
            trendValue="5%"
            color="purple"
            onClick={permissions.view_details ? () => setActiveModal('PROSPECT') : undefined}
          />
          <StatCard 
            title="In Progress" 
            value={inProgress} 
            subtext="Follow-up needed"
            icon={<Clock size={24} />} 
            trend="down" 
            trendValue="2%"
            color="yellow"
            onClick={permissions.view_details ? () => setActiveModal('IN_PROGRESS') : undefined}
          />
          <StatCard 
            title="Total Sales" 
            value={completed} 
            subtext="Closed deals"
            icon={<CheckCircle size={24} />} 
            trend="up" 
            trendValue="8%"
            color="green"
            onClick={permissions.view_details ? () => setActiveModal('COMPLETED') : undefined}
          />
          {permissions.view_revenue ? (
             <StatCard 
               title="Revenue (Est.)" 
               value={"₹" + (completed * 12.5).toFixed(1) + "L"} 
               subtext="Based on sales"
               icon={<div className="font-bold text-xl">₹</div>} 
               trend="up" 
               trendValue="4%"
               color="green"
             />
          ) : (
            <StatCard 
            title="Lost Leads" 
            value={lost} 
            subtext="Negative outcomes"
            icon={<XCircle size={24} />} 
            trend="down" 
            trendValue="1%"
            color="red"
            onClick={permissions.view_details ? () => setActiveModal('LOST') : undefined}
          />
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Charts */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 lg:col-span-2">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Weekly Performance</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityData}>
                  <defs>
                    <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                  <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Area type="monotone" dataKey="calls" stroke="#6366f1" fillOpacity={1} fill="url(#colorCalls)" />
                  <Area type="monotone" dataKey="leads" stroke="#22c55e" fillOpacity={1} fill="url(#colorLeads)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Lead Status Distribution */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Lead Distribution</h2>
            <div className="h-64 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
              {/* Center Text */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
                <p className="text-2xl font-bold text-slate-800">{totalLeads}</p>
                <p className="text-xs text-slate-500 uppercase">Total</p>
              </div>
            </div>
             <div className="flex justify-center gap-4 mt-2 flex-wrap">
                {data.map(d => (
                  <div key={d.name} className="flex items-center gap-1 text-xs text-slate-500">
                    <div className="w-2 h-2 rounded-full" style={{backgroundColor: d.color}}></div>
                    {d.name}
                  </div>
                ))}
              </div>
          </div>
        </div>

        {/* Recent Leads & Callbacks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Leads List */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-slate-800">Recent Leads</h2>
              <button className="text-sm text-indigo-600 font-medium hover:text-indigo-800">View All</button>
            </div>
            <div className="space-y-4">
              {visibleLeads.slice(0, 4).map(lead => (
                <div key={lead.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                      {lead.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800">{lead.name}</h4>
                      <p className="text-xs text-slate-500">{lead.projectType} • {lead.budget}</p>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium whitespace-nowrap
                    ${lead.status === 'New' ? 'bg-blue-100 text-blue-700' : 
                      lead.status === 'Prospect' ? 'bg-purple-100 text-purple-700' : 
                      lead.status === 'Completed' ? 'bg-green-100 text-green-700' : 
                      lead.status === 'Lost' ? 'bg-red-100 text-red-700' :
                      'bg-slate-100 text-slate-700'}`}>
                    {lead.status}
                  </span>
                </div>
              ))}
              {visibleLeads.length === 0 && (
                  <div className="text-center text-slate-400 py-4 text-sm">No leads assigned to you.</div>
              )}
            </div>
          </div>

          {/* Callback Status */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
             <h2 className="text-lg font-bold text-slate-800 mb-4">Callback Status Overview</h2>
             <div className="grid grid-cols-2 gap-4">
                <div 
                  onClick={permissions.view_details ? () => setActiveModal('CALLBACK_ALL') : undefined}
                  className={`p-4 rounded-lg bg-slate-50 border border-slate-100 flex flex-col items-center justify-center text-center transition-all active:scale-[0.98] ${permissions.view_details ? 'cursor-pointer hover:shadow-md hover:bg-blue-50' : 'cursor-default'}`}
                >
                   <div className="bg-blue-100 p-2 rounded-full mb-2"><Phone size={20} className="text-blue-600"/></div>
                   <span className="text-2xl font-bold text-slate-800">{callbacksTotal}</span>
                   <span className="text-xs text-slate-500">Total Callbacks</span>
                </div>
                <div 
                  onClick={permissions.view_details ? () => setActiveModal('CALLBACK_COMPLETED') : undefined}
                  className={`p-4 rounded-lg bg-slate-50 border border-slate-100 flex flex-col items-center justify-center text-center transition-all active:scale-[0.98] ${permissions.view_details ? 'cursor-pointer hover:shadow-md hover:bg-green-50' : 'cursor-default'}`}
                >
                   <div className="bg-green-100 p-2 rounded-full mb-2"><CheckCircle size={20} className="text-green-600"/></div>
                   <span className="text-2xl font-bold text-slate-800">{callbacksCompleted}</span>
                   <span className="text-xs text-slate-500">Completed</span>
                </div>
                 <div 
                  onClick={permissions.view_details ? () => setActiveModal('CALLBACK_PENDING') : undefined}
                  className={`p-4 rounded-lg bg-slate-50 border border-slate-100 flex flex-col items-center justify-center text-center transition-all active:scale-[0.98] ${permissions.view_details ? 'cursor-pointer hover:shadow-md hover:bg-yellow-50' : 'cursor-default'}`}
                >
                   <div className="bg-yellow-100 p-2 rounded-full mb-2"><AlertCircle size={20} className="text-yellow-600"/></div>
                   <span className="text-2xl font-bold text-slate-800">{callbacksPending}</span>
                   <span className="text-xs text-slate-500">Pending</span>
                </div>
                <div 
                  onClick={permissions.view_details ? () => setActiveModal('CALLBACK_OVERDUE') : undefined}
                  className={`p-4 rounded-lg bg-slate-50 border border-slate-100 flex flex-col items-center justify-center text-center transition-all active:scale-[0.98] ${permissions.view_details ? 'cursor-pointer hover:shadow-md hover:bg-red-50' : 'cursor-default'}`}
                >
                   <div className="bg-red-100 p-2 rounded-full mb-2"><PhoneMissed size={20} className="text-red-600"/></div>
                   <span className="text-2xl font-bold text-slate-800">{callbacksOverdue}</span>
                   <span className="text-xs text-slate-500">Overdue</span>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Leads Modal */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden animate-scale-in">
             <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0">
                <div>
                    <h3 className="text-xl font-bold text-slate-800">{modalContent.title}</h3>
                    <p className="text-sm text-slate-500">{modalContent.data.length} records found</p>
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
                         <th className="p-4 bg-slate-50">Name / Project</th>
                         <th className="p-4 bg-slate-50">Contact</th>
                         <th className="p-4 bg-slate-50">Status</th>
                         <th className="p-4 bg-slate-50">Last Contact</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-100">
                      {modalContent.data.length > 0 ? (
                        modalContent.data.map(lead => (
                          <tr key={lead.id} className="hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-none">
                              <td className="p-4">
                                  <div className="font-medium text-slate-800">{lead.name}</div>
                                  <div className="text-xs text-slate-500">{lead.projectType} • {lead.budget}</div>
                              </td>
                              <td className="p-4">
                                  <div className="flex flex-col gap-1 text-sm text-slate-600">
                                      <div className="flex items-center gap-2"><Mail size={12}/> {lead.email}</div>
                                      <div className="flex items-center gap-2"><Phone size={12}/> {lead.phone}</div>
                                  </div>
                              </td>
                              <td className="p-4">
                                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${
                                      lead.status === 'New' ? 'bg-blue-100 text-blue-700 border-blue-200' : 
                                      lead.status === 'Prospect' ? 'bg-purple-100 text-purple-700 border-purple-200' : 
                                      lead.status === 'Completed' ? 'bg-green-100 text-green-700 border-green-200' : 
                                      lead.status === 'In Progress' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                      lead.status === 'Lost' ? 'bg-red-100 text-red-700 border-red-200' :
                                      'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}>
                                      {lead.status}
                                  </span>
                              </td>
                              <td className="p-4 text-sm text-slate-500">
                                {lead.lastContacted ? (
                                  <span className="text-green-600 font-medium">{new Date(lead.lastContacted).toLocaleDateString()}</span>
                                ) : (
                                  <span className="text-slate-400 italic">Never</span>
                                )}
                              </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-slate-400">
                             No records found for this category.
                          </td>
                        </tr>
                      )}
                   </tbody>
                </table>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;