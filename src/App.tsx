/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Clock, 
  FileText, 
  Settings, 
  LogOut, 
  Search, 
  Bell, 
  Plus, 
  MoreHorizontal,
  AlertCircle,
  CheckCircle2,
  Timer,
  FileSearch,
  X,
  Briefcase,
  UserCheck,
  Calendar
} from 'lucide-react';
import { 
  QueryClient, 
  QueryClientProvider, 
  useQuery, 
  useMutation, 
  useQueryClient 
} from '@tanstack/react-query';
import { 
  flexRender, 
  getCoreRowModel, 
  useReactTable, 
  getSortedRowModel, 
  SortingState,
  getFilteredRowModel
} from '@tanstack/react-table';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { format, isBefore, addHours } from 'date-fns';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { cn } from './lib/utils';
import { Task, DashboardStats, Client, Staff } from './types';

const queryClient = new QueryClient();

const taskSchema = z.object({
  client_id: z.string().min(1, "Client is required"),
  title: z.string().min(3, "Title must be at least 3 characters"),
  category: z.string().min(1, "Category is required"),
  maker_id: z.string().min(1, "Maker is required"),
  checker_id: z.string().min(1, "Checker is required"),
  approver_id: z.string().min(1, "Approver is required"),
  budgeted_hours: z.number().min(0.5, "Minimum 0.5 hours"),
  deadline: z.string().min(1, "Deadline is required"),
});

type TaskFormValues = z.infer<typeof taskSchema>;

function Sidebar({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (t: string) => void }) {
  const menuItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'clients', icon: Users, label: 'Clients' },
    { id: 'timesheets', icon: Clock, label: 'Timesheets' },
    { id: 'reports', icon: FileText, label: 'Reports' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <aside className="w-64 border-r border-brand-border h-screen sticky top-0 flex flex-col p-6 bg-white/50 backdrop-blur-md">
      <div className="flex items-center gap-3 mb-12 px-2">
        <div className="w-10 h-10 bg-brand-ink rounded-xl flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-brand-accent rounded-full border-t-transparent animate-spin-slow" />
        </div>
        <span className="font-bold text-xl tracking-tight">PracticePartner</span>
      </div>

      <nav className="flex-1 flex flex-col gap-2">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={cn(
              "nav-item w-full text-left",
              activeTab === item.id ? "nav-item-active" : "nav-item-inactive"
            )}
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="mt-auto pt-6 border-t border-brand-border">
        <button className="nav-item nav-item-inactive w-full">
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

function NewTaskModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: clients } = useQuery<Client[]>({ queryKey: ['clients'], queryFn: () => fetch('/api/clients').then(res => res.json()) });
  const { data: staff } = useQuery<Staff[]>({ queryKey: ['staff'], queryFn: () => fetch('/api/staff').then(res => res.json()) });

  const { register, handleSubmit, formState: { errors }, reset } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      budgeted_hours: 1,
    }
  });

  const mutation = useMutation({
    mutationFn: (newTask: TaskFormValues) => 
      fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newTask,
          client_id: parseInt(newTask.client_id),
          maker_id: parseInt(newTask.maker_id),
          checker_id: parseInt(newTask.checker_id),
          approver_id: parseInt(newTask.approver_id),
        }),
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      onClose();
      reset();
    },
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
      >
        <div className="p-6 border-b border-brand-border flex justify-between items-center">
          <h2 className="text-xl font-bold">Create New Task</h2>
          <button onClick={onClose} className="p-2 hover:bg-black/5 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1">Client</label>
              <select {...register('client_id')} className="w-full p-3 bg-black/5 rounded-xl border-none focus:ring-2 focus:ring-brand-accent">
                <option value="">Select Client</option>
                {clients?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {errors.client_id && <p className="text-red-500 text-[10px] mt-1">{errors.client_id.message}</p>}
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1">Task Title</label>
              <input {...register('title')} placeholder="e.g. GST Filing March" className="w-full p-3 bg-black/5 rounded-xl border-none focus:ring-2 focus:ring-brand-accent" />
              {errors.title && <p className="text-red-500 text-[10px] mt-1">{errors.title.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1">Category</label>
              <select {...register('category')} className="w-full p-3 bg-black/5 rounded-xl border-none focus:ring-2 focus:ring-brand-accent">
                <option value="">Select Category</option>
                <option value="GST">GST</option>
                <option value="Tax">Income Tax</option>
                <option value="Audit">Audit</option>
                <option value="Advisory">Advisory</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1">Deadline</label>
              <input type="date" {...register('deadline')} className="w-full p-3 bg-black/5 rounded-xl border-none focus:ring-2 focus:ring-brand-accent" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1">Maker</label>
              <select {...register('maker_id')} className="w-full p-3 bg-black/5 rounded-xl border-none focus:ring-2 focus:ring-brand-accent">
                <option value="">Select Maker</option>
                {staff?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1">Checker</label>
              <select {...register('checker_id')} className="w-full p-3 bg-black/5 rounded-xl border-none focus:ring-2 focus:ring-brand-accent">
                <option value="">Select Checker</option>
                {staff?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1">Approver</label>
              <select {...register('approver_id')} className="w-full p-3 bg-black/5 rounded-xl border-none focus:ring-2 focus:ring-brand-accent">
                <option value="">Select Approver</option>
                {staff?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1">Budgeted Hours</label>
              <input type="number" step="0.5" {...register('budgeted_hours', { valueAsNumber: true })} className="w-full p-3 bg-black/5 rounded-xl border-none focus:ring-2 focus:ring-brand-accent" />
            </div>
          </div>
          <button 
            type="submit" 
            disabled={mutation.isPending}
            className="w-full py-4 bg-brand-ink text-white rounded-2xl font-bold hover:opacity-90 transition-opacity disabled:opacity-50 mt-4"
          >
            {mutation.isPending ? 'Creating...' : 'Create Task'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

function ClientsView() {
  const { data: clients, isLoading } = useQuery<Client[]>({ queryKey: ['clients'], queryFn: () => fetch('/api/clients').then(res => res.json()) });

  if (isLoading) return <div className="p-8">Loading clients...</div>;

  return (
    <div className="p-8">
      <header className="mb-10 flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">Client Master</h1>
          <p className="text-brand-muted font-medium mt-1">Manage entity details and frequencies.</p>
        </div>
        <button className="bg-brand-ink text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2">
          <Plus size={20} /> Add Client
        </button>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {clients?.map(client => (
          <div key={client.id} className="glass-card p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 bg-brand-accent/20 rounded-2xl flex items-center justify-center text-brand-ink font-bold">
                {client.name.substring(0, 2).toUpperCase()}
              </div>
              <span className="px-2 py-1 bg-green-100 text-green-700 text-[10px] font-bold rounded-lg uppercase tracking-widest">Active</span>
            </div>
            <h3 className="text-xl font-bold mb-1">{client.name}</h3>
            <p className="text-brand-muted text-sm mb-4">{client.email}</p>
            <div className="space-y-2 border-t border-brand-border pt-4">
              <div className="flex justify-between text-xs">
                <span className="text-brand-muted">PAN</span>
                <span className="font-mono font-medium">{client.pan}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-brand-muted">GSTIN</span>
                <span className="font-mono font-medium">{client.gstin}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimesheetsView() {
  const { data: timesheets, isLoading } = useQuery<any[]>({ queryKey: ['timesheets'], queryFn: () => fetch('/api/timesheets').then(res => res.json()) });

  if (isLoading) return <div className="p-8">Loading timesheets...</div>;

  return (
    <div className="p-8">
      <header className="mb-10">
        <h1 className="text-4xl font-black tracking-tighter">Daily Timesheets</h1>
        <p className="text-brand-muted font-medium mt-1">The Golden Rule: Log by 7:00 PM daily.</p>
      </header>
      <div className="glass-card overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-black/2 text-brand-muted text-xs uppercase tracking-widest">
            <tr>
              <th className="px-6 py-4">Staff</th>
              <th className="px-6 py-4">Task</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4 text-right">Hours</th>
              <th className="px-6 py-4">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {timesheets?.map(ts => (
              <tr key={ts.id} className="hover:bg-brand-accent/5 transition-colors">
                <td className="px-6 py-4 font-semibold">{ts.staff_name}</td>
                <td className="px-6 py-4 text-sm">{ts.task_title}</td>
                <td className="px-6 py-4 text-sm text-brand-muted">{format(new Date(ts.date), 'MMM dd, yyyy')}</td>
                <td className="px-6 py-4 text-sm text-right font-bold">{ts.hours}h</td>
                <td className="px-6 py-4 text-sm text-brand-muted italic">{ts.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, trend, color }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="stat-card"
    >
      <div className="flex justify-between items-start">
        <div className={cn("p-3 rounded-2xl", color)}>
          <Icon size={24} className="text-brand-ink" />
        </div>
        {trend !== undefined && (
          <span className={cn("text-xs font-medium px-2 py-1 rounded-full", trend > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>
            {trend > 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <div className="mt-4">
        <p className="text-brand-muted text-sm font-medium">{title}</p>
        <h3 className="text-3xl font-bold tracking-tight mt-1">{value}</h3>
      </div>
    </motion.div>
  );
}

function TaskTable({ tasks }: { tasks: Task[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const columns = useMemo(() => [
    {
      accessorKey: 'client_name',
      header: 'Client',
      cell: (info: any) => <span className="font-semibold">{info.getValue()}</span>,
    },
    {
      accessorKey: 'title',
      header: 'Task',
    },
    {
      accessorKey: 'category',
      header: 'Category',
      cell: (info: any) => (
        <span className="px-2 py-1 bg-black/5 rounded-lg text-xs font-medium">
          {info.getValue()}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: (info: any) => {
        const status = info.getValue();
        const colors: any = {
          'Pending Docs': 'bg-orange-100 text-orange-700',
          'In-Progress': 'bg-blue-100 text-blue-700',
          'Review Requested': 'bg-purple-100 text-purple-700',
          'Filed / Completed': 'bg-green-100 text-green-700',
        };
        return (
          <span className={cn("px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider", colors[status])}>
            {status}
          </span>
        );
      },
    },
    {
      accessorKey: 'deadline',
      header: 'Deadline',
      cell: (info: any) => {
        const date = new Date(info.getValue());
        const isUrgent = isBefore(date, addHours(new Date(), 48));
        return (
          <div className="flex items-center gap-2">
            <span className={cn(isUrgent ? "text-red-600 font-bold" : "text-brand-muted")}>
              {format(date, 'MMM dd, yyyy')}
            </span>
            {isUrgent && <AlertCircle size={14} className="text-red-600" />}
          </div>
        );
      },
    },
    {
      id: 'actions',
      cell: () => <button className="p-2 hover:bg-black/5 rounded-lg"><MoreHorizontal size={18} /></button>,
    }
  ], []);

  const table = useReactTable({
    data: tasks,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="glass-card overflow-hidden">
      <div className="p-6 border-b border-brand-border flex justify-between items-center bg-white/50">
        <h3 className="text-lg font-bold">Active Engagements</h3>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" size={16} />
          <input 
            type="text" 
            placeholder="Search tasks..." 
            className="pl-10 pr-4 py-2 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-accent w-64"
            value={globalFilter}
            onChange={e => setGlobalFilter(e.target.value)}
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-black/2 text-brand-muted text-xs uppercase tracking-widest">
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th 
                    key={header.id} 
                    className="px-6 py-4 font-semibold cursor-pointer hover:text-brand-ink"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-brand-border">
            {table.getRowModel().rows.map(row => (
              <tr key={row.id} className="hover:bg-brand-accent/5 transition-colors">
                {row.getVisibleCells().map(cell => (
                  <td key={cell.id} className="px-6 py-4 text-sm">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DashboardView({ onNewTask }: { onNewTask: () => void }) {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['stats'],
    queryFn: () => fetch('/api/dashboard/stats').then(res => res.json()),
  });

  const { data: tasks, isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: () => fetch('/api/tasks').then(res => res.json()),
  });

  if (statsLoading || tasksLoading) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-brand-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 p-8 overflow-y-auto">
      <header className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-4xl font-black tracking-tighter">Pulse Check</h1>
          <p className="text-brand-muted font-medium mt-1">Practice Overview • {format(new Date(), 'EEEE, MMMM dd')}</p>
        </div>
        <div className="flex items-center gap-4">
          <button className="p-3 bg-white border border-brand-border rounded-2xl relative hover:shadow-md transition-shadow">
            <Bell size={20} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
          </button>
          <button 
            onClick={onNewTask}
            className="flex items-center gap-2 bg-brand-ink text-white px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-opacity shadow-lg shadow-black/10"
          >
            <Plus size={20} />
            <span>New Task</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard 
          title="Urgent Deadlines" 
          value={stats?.urgentDeadlines.count || 0} 
          icon={AlertCircle} 
          color="bg-red-100"
          trend={-12}
        />
        <StatCard 
          title="Pending Documents" 
          value={stats?.pendingDocs.count || 0} 
          icon={FileSearch} 
          color="bg-orange-100"
          trend={5}
        />
        <StatCard 
          title="Staff Utilization" 
          value="84%" 
          icon={Timer} 
          color="bg-blue-100"
          trend={2}
        />
        <StatCard 
          title="Unbilled WIP" 
          value={`₹${((stats?.totalWip.wip || 0) / 1000).toFixed(1)}k`} 
          icon={CheckCircle2} 
          color="bg-green-100"
          trend={18}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        <div className="lg:col-span-2 glass-card p-8">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold">Staff Workload Heatmap</h3>
            <div className="flex gap-4 text-xs font-bold uppercase tracking-widest text-brand-muted">
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-brand-accent rounded-full" /> Actual</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-black/10 rounded-full" /> Budgeted</div>
            </div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.staffUtilization}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#8E9299', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#8E9299', fontSize: 12}} />
                <Tooltip 
                  cursor={{fill: 'rgba(0,0,0,0.02)'}}
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)'}}
                />
                <Bar dataKey="total_hours" fill="#FFD700" radius={[8, 8, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-8 bg-brand-ink text-white">
          <h3 className="text-xl font-bold mb-2">Revenue Leakage</h3>
          <p className="text-white/60 text-sm mb-8">Variance analysis of actual vs budgeted hours.</p>
          <div className="space-y-6">
            {[
              { label: 'GST Filings', value: 85, color: 'bg-brand-accent' },
              { label: 'Audit Services', value: 42, color: 'bg-red-400' },
              { label: 'Advisory', value: 68, color: 'bg-blue-400' },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-sm font-bold mb-2">
                  <span>{item.label}</span>
                  <span>{item.value}%</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${item.value}%` }}
                    className={cn("h-full", item.color)}
                  />
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-10 py-4 bg-white/10 hover:bg-white/20 rounded-2xl font-bold transition-colors border border-white/10">
            View Full Audit
          </button>
        </div>
      </div>

      <TaskTable tasks={tasks || []} />
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen bg-brand-bg selection:bg-brand-accent selection:text-brand-ink">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        <main className="flex-1 flex flex-col overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="flex-1 overflow-y-auto"
            >
              {activeTab === 'dashboard' && <DashboardView onNewTask={() => setIsNewTaskModalOpen(true)} />}
              {activeTab === 'clients' && <ClientsView />}
              {activeTab === 'timesheets' && <TimesheetsView />}
              {activeTab === 'reports' && <ReportsView />}
              {activeTab === 'settings' && <SettingsView />}
            </motion.div>
          </AnimatePresence>
        </main>
        <NewTaskModal isOpen={isNewTaskModalOpen} onClose={() => setIsNewTaskModalOpen(false)} />
      </div>
    </QueryClientProvider>
  );
}

function ReportsView() {
  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ['stats'],
    queryFn: () => fetch('/api/dashboard/stats').then(res => res.json()),
  });

  const reportCards = [
    { title: 'Compliance Rate', value: '98.2%', detail: 'Across all GST/Tax filings', color: 'bg-green-100' },
    { title: 'Avg. Turnaround', value: '4.2 Days', detail: 'From Maker to Approver', color: 'bg-blue-100' },
    { title: 'Revenue/Hour', value: '₹2,450', detail: 'Blended practice rate', color: 'bg-purple-100' },
  ];

  return (
    <div className="p-8">
      <header className="mb-10">
        <h1 className="text-4xl font-black tracking-tighter">Practice Intelligence</h1>
        <p className="text-brand-muted font-medium mt-1">Advanced analytics and performance tracking.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {reportCards.map((card) => (
          <div key={card.title} className="glass-card p-6">
            <div className={cn("w-10 h-10 rounded-xl mb-4 flex items-center justify-center", card.color)}>
              <FileText size={20} className="text-brand-ink" />
            </div>
            <h3 className="text-brand-muted text-xs font-bold uppercase tracking-widest">{card.title}</h3>
            <p className="text-3xl font-bold mt-1">{card.value}</p>
            <p className="text-brand-muted text-xs mt-2">{card.detail}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-8">
          <h3 className="text-xl font-bold mb-6">Filing Volume Trend</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={[
                { month: 'Jan', count: 45 },
                { month: 'Feb', count: 52 },
                { month: 'Mar', count: 68 },
                { month: 'Apr', count: 61 },
              ]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#8E9299', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#8E9299', fontSize: 12}} />
                <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)'}} />
                <Line type="monotone" dataKey="count" stroke="#FFD700" strokeWidth={4} dot={{r: 6, fill: '#FFD700', strokeWidth: 2, stroke: '#fff'}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="glass-card p-8">
          <h3 className="text-xl font-bold mb-6">Department Profitability</h3>
          <div className="space-y-6">
            {[
              { dept: 'Direct Tax', margin: 42, color: 'bg-brand-accent' },
              { dept: 'Indirect Tax (GST)', margin: 38, color: 'bg-blue-400' },
              { dept: 'Audit & Assurance', margin: 28, color: 'bg-purple-400' },
              { dept: 'Corporate Law', margin: 31, color: 'bg-orange-400' },
            ].map(item => (
              <div key={item.dept}>
                <div className="flex justify-between text-sm font-bold mb-2">
                  <span>{item.dept}</span>
                  <span>{item.margin}% Margin</span>
                </div>
                <div className="h-2 bg-black/5 rounded-full overflow-hidden">
                  <div className={cn("h-full", item.color)} style={{ width: `${item.margin * 2}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsView() {
  const { data: staff } = useQuery<Staff[]>({ queryKey: ['staff'], queryFn: () => fetch('/api/staff').then(res => res.json()) });

  return (
    <div className="p-8">
      <header className="mb-10">
        <h1 className="text-4xl font-black tracking-tighter">Settings</h1>
        <p className="text-brand-muted font-medium mt-1">Manage practice preferences and staff roles.</p>
      </header>

      <div className="max-w-4xl space-y-8">
        <section>
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <UserCheck size={20} className="text-brand-accent" />
            Staff Management
          </h3>
          <div className="glass-card divide-y divide-brand-border">
            {staff?.map(s => (
              <div key={s.id} className="p-4 flex justify-between items-center hover:bg-black/2 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-brand-accent/20 rounded-xl flex items-center justify-center font-bold text-brand-ink">
                    {s.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold">{s.name}</p>
                    <p className="text-xs text-brand-muted">{s.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="px-3 py-1 bg-black/5 rounded-full text-[10px] font-bold uppercase tracking-widest">{s.role}</span>
                  <button className="p-2 hover:bg-black/5 rounded-lg text-brand-muted"><Settings size={16} /></button>
                </div>
              </div>
            ))}
            <button className="w-full p-4 text-brand-accent font-bold text-sm hover:bg-brand-accent/5 transition-colors flex items-center justify-center gap-2">
              <Plus size={16} /> Add Staff Member
            </button>
          </div>
        </section>

        <section>
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Briefcase size={20} className="text-brand-accent" />
            Practice Details
          </h3>
          <div className="glass-card p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-brand-muted mb-1">Practice Name</label>
                <input defaultValue="PracticePartner Solutions" className="w-full p-3 bg-black/5 rounded-xl border-none text-sm" />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-brand-muted mb-1">Firm Registration No.</label>
                <input defaultValue="FRN123456" className="w-full p-3 bg-black/5 rounded-xl border-none text-sm" />
              </div>
            </div>
            <div className="flex justify-end">
              <button className="bg-brand-ink text-white px-6 py-2 rounded-xl font-bold text-sm">Save Changes</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
