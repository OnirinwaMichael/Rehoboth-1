import React, { useState, useEffect, useMemo, memo } from 'react';
import { supabase, handleSupabaseError } from '../lib/supabase';
import { User, AuditLog, UserRole } from '../types';
import { toast } from 'sonner';
import { ShieldCheck, UserPlus, Trash2, Edit, Save, X, History, Activity, Eye, EyeOff, User as UserIcon, Mail, Shield, CheckCircle, Clock, Lock, AlertTriangle, Camera } from 'lucide-react';
import { format } from 'date-fns';
import { Time } from './Time';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { ConfirmModal } from './ConfirmModal';
import { logAction } from '../lib/audit';
import { useAuth } from '../lib/auth';
import { EmptyState } from './EmptyState';
const userFromRow = (r: any): User => ({
uid: r.id, email: r.email, role: r.role, name: r.name, status: r.status,
photoURL: r.photo_url, phone: r.phone,
});
const auditLogFromRow = (r: any): AuditLog => ({
id: r.id, staffId: r.staff_id, action: r.action, details: r.details, timestamp: r.timestamp,
});
// Soft, muted tint per role (badges and initials). Matches the Staff by Role chart.
const ROLE_TONE: Record<string, string> = {
CMD: 'bg-violet-50 text-violet-600 ring-1 ring-violet-100',
Doctor: 'bg-blue-50 text-blue-600 ring-1 ring-blue-100',
Nurse: 'bg-rose-50 text-rose-600 ring-1 ring-rose-100',
Lab: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100',
Pharmacy: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100',
Receptionist: 'bg-cyan-50 text-cyan-600 ring-1 ring-cyan-100',
Accountant: 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100',
};
const roleTone = (role: string) => ROLE_TONE[role] || 'bg-slate-50 text-slate-600 ring-1 ring-slate-200';
// --- Sub-components for Performance ---
const StaffRow = memo(({ member, currentUserId, onToggleStatus, onDelete }: {
member: User,
currentUserId: string,
onToggleStatus: (uid: string, currentStatus: string) => void,
onDelete: (uid: string) => void
}) => (
<tr className="hover:bg-slate-50 transition-colors">
<td className="px-6 py-4">
<div className="flex items-center gap-3">
<div className={cn("w-10 h-10 rounded-full flex items-center justify-center font-bold overflow-hidden", roleTone(member.role))}>
{member.photoURL ? (
<img src={member.photoURL} alt="" className="w-full h-full object-cover" />
) : (
member.name.charAt(0)
)}
</div>
<div>
<p className="text-sm font-bold text-slate-900">{member.name}</p>
<p className="text-xs text-slate-500">{member.email}</p>
</div>
</div>
</td>
<td className="px-6 py-4">
<span className={cn(
"text-xs font-bold px-2 py-1 rounded-full uppercase",
roleTone(member.role)
)}>
{member.role}
</span>
</td>
<td className="px-6 py-4">
<button
onClick={() => onToggleStatus(member.uid, member.status)}
className={cn(
"flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-lg transition-all",
member.status === 'active' ? "bg-green-50 text-green-600 ring-1 ring-green-100 hover:bg-green-100" : "bg-red-50 text-red-500 ring-1 ring-red-100 hover:bg-red-100"
)}
>
{member.status === 'active' ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
{member.status}
</button>
</td>
<td className="px-6 py-4">
<div className="flex gap-2">
{member.uid !== currentUserId && (
<button
onClick={() => onDelete(member.uid)}
className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
title="Remove Staff"
>
<Trash2 className="w-4 h-4" />
</button>
)}
</div>
</td>
</tr>
));
const LogItem = memo(({ log, staffName }: { log: AuditLog, staffName: string }) => (
<div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
<div className="flex justify-between items-start">
<span className="text-xs font-bold text-blue-600 uppercase tracking-widest">{log.action}</span>
<span className="text-xs text-slate-500 text-right shrink-0 ml-3">
{log.timestamp ? <Time value={log.timestamp} pattern="EEE, d MMM yyyy, HH:mm:ss" /> : '...'}
</span>
</div>
<p className="text-xs text-slate-700 font-medium">{log.details}</p>
<p className="text-xs text-slate-500">Staff: {staffName}</p>
</div>
));
export const CMDPortal = ({ showLogsOnly = false }: { showLogsOnly?: boolean }) => {
const { user } = useAuth();
const userId = user?.id || '';
const [staff, setStaff] = useState<User[]>([]);
const [logs, setLogs] = useState<AuditLog[]>([]);
const [loading, setLoading] = useState(true);
const [isAddingStaff, setIsAddingStaff] = useState(false);
const [showLogs, setShowLogs] = useState(true);
const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
const [selectedStaff, setSelectedStaff] = useState<Set<string>>(new Set());
const [authError, setAuthError] = useState<string | null>(null);
const [customPassword, setCustomPassword] = useState('');
const [createdCredentials, setCreatedCredentials] = useState<{ email: string; password: string; name: string } | null>(null);
const [staffForm, setStaffForm] = useState({
name: '',
email: '',
role: 'Doctor' as UserRole,
photoURL: '',
});
// Timestamps for every audit log in the last 7 days, fetched separately
// from the capped 50-row `logs` list used by the log panel below, so the
// weekly activity sparkline stays accurate even on a busy week.
const [weeklyAuditTimestamps, setWeeklyAuditTimestamps] = useState<string[]>([]);
useEffect(() => {
fetchStaff();
fetchLogs();
fetchWeeklyAuditActivity();
const channel = supabase
.channel('cmd-portal')
.on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, fetchStaff)
.on('postgres_changes', { event: '*', schema: 'public', table: 'audit_logs' }, () => {
fetchLogs();
fetchWeeklyAuditActivity();
})
.subscribe();
return () => { supabase.removeChannel(channel); };
}, []);
const fetchStaff = async () => {
const { data, error } = await supabase.from('users').select('*').order('name', { ascending: true });
if (error) return handleSupabaseError(error, 'select', 'users');
setStaff((data || []).map(userFromRow));
};
const fetchLogs = async () => {
const { data, error } = await supabase
.from('audit_logs')
.select('*')
.order('timestamp', { ascending: false })
.limit(50);
if (error) { handleSupabaseError(error, 'select', 'audit_logs'); setLoading(false); return; }
setLogs((data || []).map(auditLogFromRow));
setLoading(false);
};
const fetchWeeklyAuditActivity = async () => {
const sevenDaysAgo = new Date();
sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
sevenDaysAgo.setHours(0, 0, 0, 0);
const { data, error } = await supabase
.from('audit_logs')
.select('timestamp')
.gte('timestamp', sevenDaysAgo.toISOString());
if (error) return handleSupabaseError(error, 'select', 'audit_logs');
setWeeklyAuditTimestamps((data || []).map((r: any) => r.timestamp));
};
// Real trend data for the weekly activity sparkline — derived from
// weeklyAuditTimestamps (a dedicated, uncapped query), not the 50-row
// `logs` list used by the audit log panel.
const last7DaysAuditActivity = useMemo(() => {
const days: { label: string; count: number }[] = [];
for (let i = 6; i >= 0; i--) {
const d = new Date();
d.setDate(d.getDate() - i);
const key = format(d, 'yyyy-MM-dd');
days.push({ label: format(d, 'EEE'), count: weeklyAuditTimestamps.filter(t => t.startsWith(key)).length });
}
return days;
}, [weeklyAuditTimestamps]);
const auditActivityTrendPct = useMemo(() => {
const today = last7DaysAuditActivity[6]?.count ?? 0;
const yesterday = last7DaysAuditActivity[5]?.count ?? 0;
if (yesterday === 0) return today > 0 ? 100 : 0;
return Math.round(((today - yesterday) / yesterday) * 100);
}, [last7DaysAuditActivity]);
const staffByRole = useMemo(() => {
const counts: Record<string, number> = {};
staff.forEach(s => { counts[s.role] = (counts[s.role] || 0) + 1; });
const colors: Record<string, string> = {
CMD: '#a78bfa', Doctor: '#60a5fa', Nurse: '#fb7185', Lab: '#fbbf24', Pharmacy: '#34d399', Receptionist: '#22d3ee', Accountant: '#818cf8',
};
const total = staff.length || 1;
const circumference = 2 * Math.PI * 70;
let cumulative = 0;
return Object.entries(counts)
.map(([key, count]) => ({ key, label: key, count, color: colors[key] || '#64748b', pct: Math.round((count / total) * 100) }))
.sort((a, b) => b.count - a.count)
.map(seg => {
const length = (seg.count / total) * circumference;
const dasharray = `${length} ${circumference - length}`;
const dashoffset = -cumulative;
cumulative += length;
return { ...seg, dasharray, dashoffset };
});
}, [staff]);
const activeStaffCount = useMemo(() => staff.filter(s => s.status === 'active').length, [staff]);
const handleAddStaff = async (e: React.FormEvent) => {
e.preventDefault();
setAuthError(null);
const emailExists = staff.some(s => s.email.toLowerCase() === staffForm.email.toLowerCase());
if (emailExists) {
setAuthError('A staff member with this email already exists in the directory.');
return;
}
if (staffForm.role === 'CMD') {
const cmdCount = staff.filter(s => s.role === 'CMD').length;
if (cmdCount >= 3) {
setAuthError('Maximum number of CMDs (3) reached. Cannot assign more CMD roles.');
return;
}
}
try {
// create-staff Edge Function: verifies caller is CMD, issues a
// unique temporary password (never a shared default), sets
// status='invited' (gates the app via ForcePasswordChange until
// they set their own password). No email dependency at all.
const { data, error } = await supabase.functions.invoke('create-staff', {
body: {
name: staffForm.name,
email: staffForm.email,
role: staffForm.role,
photoURL: staffForm.photoURL || null,
customPassword: customPassword.trim() || undefined,
},
});
if (error) {
let message = error.message;
try {
const body = await error.context?.json();
if (body?.error) message = body.error;
} catch {
// response body wasn't JSON — fall back to error.message
}
throw new Error(message);
}
if (data?.error) throw new Error(data.error);
await logAction(userId, 'REGISTER_STAFF', `Registered new staff: ${staffForm.name} (${staffForm.role})`);
// Show the temp password once, in-app, instead of relying on
// email delivery — CMD relays it to the staff member directly.
setCreatedCredentials({ email: staffForm.email, password: data.tempPassword, name: staffForm.name });
setIsAddingStaff(false);
setCustomPassword('');
setStaffForm({ name: '', email: '', role: 'Doctor', photoURL: '' });
} catch (error: any) {
setAuthError(error.message || 'Registration failed.');
}
};
const handleBulkDelete = async () => {
if (selectedStaff.size === 0) return;
setLoading(true);
try {
const idsToDelete = Array.from(selectedStaff).filter(uid => {
const member = staff.find(s => s.uid === uid);
return member && member.uid !== userId;
});
const { error } = await supabase.from('users').delete().in('id', idsToDelete);
if (error) throw error;
toast.success(`Successfully removed ${idsToDelete.length} staff members.`);
setSelectedStaff(new Set());
setBulkDeleteConfirm(false);
} catch (error) {
handleSupabaseError(error, 'delete', 'users');
} finally {
setLoading(false);
}
};
const handleBulkStatusChange = async (newStatus: 'active' | 'inactive') => {
if (selectedStaff.size === 0) return;
setLoading(true);
try {
const { error } = await supabase.from('users').update({ status: newStatus }).in('id', Array.from(selectedStaff));
if (error) throw error;
toast.success(`Updated status for ${selectedStaff.size} staff members.`);
setSelectedStaff(new Set());
} catch (error) {
handleSupabaseError(error, 'update', 'users');
} finally {
setLoading(false);
}
};
const toggleSelectStaff = (uid: string) => {
const newSelected = new Set(selectedStaff);
if (newSelected.has(uid)) {
newSelected.delete(uid);
} else {
newSelected.add(uid);
}
setSelectedStaff(newSelected);
};
const toggleSelectAll = () => {
if (selectedStaff.size === staff.length) {
setSelectedStaff(new Set());
} else {
setSelectedStaff(new Set(staff.map(s => s.uid)));
}
};
const handleDeleteStaff = async (uid: string) => {
const { error } = await supabase.from('users').delete().eq('id', uid);
if (error) {
console.error('Delete staff error:', error);
toast.error('Failed to remove staff.');
return;
}
toast.success('Staff member removed.');
setDeleteConfirm(null);
};
const toggleStaffStatus = async (uid: string, currentStatus: string) => {
const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
const { error } = await supabase.from('users').update({ status: newStatus }).eq('id', uid);
if (error) {
console.error('Update status error:', error);
toast.error('Failed to update status.');
return;
}
toast.success(`Staff status changed to ${newStatus}`);
};
// Memoized sections to prevent lag
const staffTable = useMemo(() => (
<div className="overflow-x-auto">
{selectedStaff.size > 0 && (
<div className="p-4 bg-blue-50 border-b border-blue-100 flex flex-wrap items-center justify-between gap-3 animate-in slide-in-from-top duration-300">
<div className="flex items-center gap-4">
<span className="text-sm font-bold text-blue-700">{selectedStaff.size} staff selected</span>
<div className="h-4 w-px bg-blue-200" />
<button 
onClick={() => handleBulkStatusChange('active')}
className="text-xs font-bold text-blue-600 hover:text-blue-800"
>
Activate All
</button>
<button 
onClick={() => handleBulkStatusChange('inactive')}
className="text-xs font-bold text-blue-600 hover:text-blue-800"
>
Deactivate All
</button>
</div>
<button 
onClick={() => setBulkDeleteConfirm(true)}
className="flex items-center gap-2 bg-red-500 text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-red-600 transition-all"
>
<Trash2 className="w-3.5 h-3.5" /> Remove Selected
</button>
</div>
)}
{/* Phone: stacked cards */}
<div className="divide-y divide-slate-100 md:grid md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 md:gap-4 md:p-4 md:divide-y-0 md:[&>*:not(p)]:rounded-2xl md:[&>*:not(p)]:border md:[&>*:not(p)]:border-slate-200 md:[&>*:not(p)]:bg-white md:[&>*:not(p)]:shadow-sm md:[&>p]:col-span-full">
{staff.map((member) => (
<div key={member.uid} className={cn("p-4 space-y-3", selectedStaff.has(member.uid) && "bg-blue-50/40")}>
<div className="flex items-center gap-3">
<input
type="checkbox"
checked={selectedStaff.has(member.uid)}
onChange={() => toggleSelectStaff(member.uid)}
aria-label={`Select ${member.name}`}
className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
/>
<div className={cn("w-11 h-11 rounded-full flex items-center justify-center font-bold overflow-hidden shrink-0", roleTone(member.role))}>
{member.photoURL ? (
<img src={member.photoURL} alt="" className="w-full h-full object-cover" />
) : (
member.name.charAt(0)
)}
</div>
<div className="min-w-0 flex-1">
<p className="text-base font-bold text-slate-900 truncate">{member.name}</p>
<p className="text-xs text-slate-500 truncate">{member.email}</p>
</div>
<span className={cn(
"text-xs font-bold px-2.5 py-1 rounded-full uppercase shrink-0",
roleTone(member.role)
)}>
{member.role}
</span>
</div>
<div className="flex gap-2">
<button
onClick={() => toggleStaffStatus(member.uid, member.status)}
className={cn(
"flex-1 flex items-center justify-center gap-2 min-h-11 rounded-xl text-sm font-bold",
member.status === 'active' ? "bg-green-50 text-green-600 ring-1 ring-green-100 active:bg-green-100" : "bg-red-50 text-red-500 ring-1 ring-red-100 active:bg-red-100"
)}
>
{member.status === 'active' ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
{member.status}
</button>
{member.uid !== userId && (
<button
onClick={() => setDeleteConfirm(member.uid)}
className="flex-1 flex items-center justify-center gap-2 min-h-11 rounded-xl bg-red-50 text-red-600 ring-1 ring-red-100 text-sm font-bold active:bg-red-100"
>
<Trash2 className="w-4 h-4" /> Remove
</button>
)}
</div>
</div>
))}
</div>
{/* Tablet and desktop: table */}
<table className="hidden w-full text-left border-collapse">
<thead>
<tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
<th className="px-6 py-4 w-10">
<input 
type="checkbox" 
checked={selectedStaff.size === staff.length && staff.length > 0}
onChange={toggleSelectAll}
className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
/>
</th>
<th className="px-6 py-4">Staff Member</th>
<th className="px-6 py-4">Role</th>
<th className="px-6 py-4">Status</th>
<th className="px-6 py-4">Actions</th>
</tr>
</thead>
<tbody className="divide-y divide-slate-50">
{staff.map((member) => (
<tr key={member.uid} className={cn("hover:bg-slate-50 transition-colors", selectedStaff.has(member.uid) && "bg-blue-50/30")}>
<td className="px-6 py-4">
<input 
type="checkbox" 
checked={selectedStaff.has(member.uid)}
onChange={() => toggleSelectStaff(member.uid)}
className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
/>
</td>
<td className="px-6 py-4">
<div className="flex items-center gap-3">
<div className={cn("w-10 h-10 rounded-full flex items-center justify-center font-bold overflow-hidden", roleTone(member.role))}>
{member.photoURL ? (
<img src={member.photoURL} alt="" className="w-full h-full object-cover" />
) : (
member.name.charAt(0)
)}
</div>
<div>
<p className="text-sm font-bold text-slate-900">{member.name}</p>
<p className="text-xs text-slate-500">{member.email}</p>
</div>
</div>
</td>
<td className="px-6 py-4">
<span className={cn(
"text-xs font-bold px-2 py-1 rounded-full uppercase",
roleTone(member.role)
)}>
{member.role}
</span>
</td>
<td className="px-6 py-4">
<button
onClick={() => toggleStaffStatus(member.uid, member.status)}
className={cn(
"flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-lg transition-all",
member.status === 'active' ? "bg-green-50 text-green-600 ring-1 ring-green-100 hover:bg-green-100" : "bg-red-50 text-red-500 ring-1 ring-red-100 hover:bg-red-100"
)}
>
{member.status === 'active' ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
{member.status}
</button>
</td>
<td className="px-6 py-4">
<div className="flex gap-2">
{member.uid !== userId && (
<button
onClick={() => setDeleteConfirm(member.uid)}
className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
title="Remove Staff"
>
<Trash2 className="w-4 h-4" />
</button>
)}
</div>
</td>
</tr>
))}
</tbody>
</table>
</div>
), [staff, selectedStaff]);
const staffNameById = useMemo(() => {
const map: Record<string, string> = {};
staff.forEach(s => { map[s.uid] = s.name; });
return map;
}, [staff]);
const auditLogList = useMemo(() => (
<div className="flex-1 overflow-y-auto p-4 space-y-4">
{showLogs ? (
logs.map((log) => (
<LogItem key={log.id} log={log} staffName={staffNameById[log.staffId] || 'Unknown Staff'} />
))
) : (
<div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-2">
<EyeOff className="w-12 h-12 opacity-20" />
<p className="font-medium">Audit logs are hidden</p>
</div>
)}
{logs.length === 0 && showLogs && (
<EmptyState message="No logs recorded yet." className="py-20" />
)}
</div>
), [logs, showLogs, staffNameById]);
return (
<div className="space-y-4 sm:space-y-8 max-w-7xl mx-auto">
{!showLogsOnly && (
<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
<div>
<h2 className="text-2xl sm:text-3xl font-bold text-slate-900">CMD Command Center</h2>
<p className="text-slate-500">Full administrative control and hospital oversight.</p>
</div>
<div className="flex gap-4">
<button
onClick={() => setShowLogs(!showLogs)}
className={cn(
"flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all",
showLogs ? "bg-slate-700 text-white" : "bg-white border border-slate-200 text-slate-600"
)}
>
{showLogs ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
{showLogs ? 'Logs Visible' : 'Logs Hidden'}
</button>
<button
onClick={() => setIsAddingStaff(true)}
className="flex items-center gap-2 bg-blue-500 text-white px-6 py-2 rounded-xl font-bold hover:bg-blue-600 transition-all shadow-sm"
>
<UserPlus className="w-5 h-5" />
Add Staff
</button>
</div>
</div>
)}
{showLogsOnly && (
<div>
<p className="text-slate-500">Real-time tracking of all hospital activities.</p>
</div>
)}
{/* Overview stat cards */}
{!showLogsOnly && !loading && (
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
<div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 sm:gap-5">
<div className="w-12 h-12 sm:w-14 sm:h-14 bg-purple-50 ring-1 ring-purple-100 rounded-2xl flex items-center justify-center text-purple-500">
<ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7" />
</div>
<div>
<p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Staff</p>
<h4 className="text-3xl font-bold text-slate-900">{staff.length}</h4>
</div>
</div>
<div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 sm:gap-5">
<div className="w-12 h-12 sm:w-14 sm:h-14 bg-green-50 ring-1 ring-green-100 rounded-2xl flex items-center justify-center text-green-500">
<CheckCircle className="w-6 h-6 sm:w-7 sm:h-7" />
</div>
<div>
<p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Active Staff</p>
<h4 className="text-3xl font-bold text-slate-900">{activeStaffCount}</h4>
</div>
</div>
<div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
<div className="flex items-center justify-between mb-4">
<div className="flex items-center gap-2">
<span className="w-8 h-8 rounded-lg bg-blue-50 ring-1 ring-blue-100 text-blue-500 flex items-center justify-center">
<Activity className="w-4 h-4" />
</span>
<p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Audit Activity</p>
</div>
</div>
<div className="flex items-end justify-between gap-4">
<h4 className="text-3xl font-bold text-slate-900">{last7DaysAuditActivity[6]?.count ?? 0}</h4>
<div className="flex items-end gap-0.5 h-8">
{last7DaysAuditActivity.map((d, i) => {
const max = Math.max(...last7DaysAuditActivity.map(x => x.count), 1);
return (
<div key={i} className={cn("w-1.5 rounded-sm", i === 6 ? "bg-blue-400" : "bg-slate-200")}
style={{ height: `${Math.max((d.count / max) * 100, 8)}%` }} title={`${d.label}: ${d.count}`} />
);
})}
</div>
</div>
<div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-50 text-xs">
<span className="text-slate-500">vs yesterday</span>
<span className={cn("flex items-center gap-1 font-bold px-1.5 py-0.5 rounded-full", auditActivityTrendPct >= 0 ? "text-blue-500 bg-blue-50" : "text-red-500 bg-red-50")}>
{auditActivityTrendPct >= 0 ? '↑' : '↓'} {Math.abs(auditActivityTrendPct)}%
</span>
</div>
</div>
<div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
<h3 className="font-bold text-slate-900 mb-4 text-sm">Staff by Role</h3>
{staff.length === 0 ? (
<EmptyState message="No staff yet." className="py-8" />
) : (
<>
<div className="relative w-28 h-28 mx-auto mb-4">
<svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
{staffByRole.map(seg => (
<circle
key={seg.key}
cx="100" cy="100" r="70"
fill="none"
stroke={seg.color}
strokeWidth="20"
strokeDasharray={seg.dasharray}
strokeDashoffset={seg.dashoffset}
/>
))}
</svg>
<div className="absolute inset-0 flex flex-col items-center justify-center">
<span className="text-xl font-bold text-slate-900">{staff.length}</span>
</div>
</div>
<div className="space-y-1.5">
{staffByRole.map(seg => (
<div key={seg.key} className="flex items-center justify-between text-xs">
<div className="flex items-center gap-2 min-w-0">
<span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
<span className="text-slate-600 truncate">{seg.label}</span>
</div>
<span className="font-bold text-slate-900 shrink-0">{seg.count}</span>
</div>
))}
</div>
</>
)}
</div>
</div>
)}
{/* Setup Help Card */}
{!loading && (
<div className="mb-8 p-6 bg-blue-50 border border-blue-100 rounded-2xl flex items-start gap-4 animate-in fade-in slide-in-from-top duration-500">
<div className="w-10 h-10 bg-blue-50 ring-1 ring-blue-100 rounded-xl flex items-center justify-center text-blue-500 shrink-0">
<ShieldCheck className="w-6 h-6" />
</div>
<div>
<h3 className="text-sm font-bold text-blue-900 mb-1">How Staff Registration Works</h3>
<p className="text-xs text-blue-700 leading-relaxed max-w-2xl">
New staff get a unique temporary password when you register them — you'll see it
once, right after creation, to relay to them directly. No shared passwords, no
email dependency. They'll show up with status <strong>invited</strong> until they
log in and set their own password.
</p>
</div>
</div>
)}
<div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8">
{/* Staff Management */}
{!showLogsOnly && (
<div className={cn(
"space-y-6 transition-all duration-500",
showLogs ? "lg:col-span-8" : "lg:col-span-12"
)}>
<div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
<div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
<h3 className="font-bold text-slate-900 flex items-center gap-2">
<ShieldCheck className="w-5 h-5 text-blue-500" /> Staff Directory
</h3>
<span className="text-xs font-bold text-slate-500 uppercase">{staff.length} Members</span>
</div>
{staffTable}
</div>
</div>
)}
{/* Audit Logs */}
{(showLogs || showLogsOnly) && (
<div className={cn(
"transition-all duration-500",
showLogsOnly ? "lg:col-span-12" : "lg:col-span-4"
)}>
<div className={cn(
"bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col",
showLogsOnly ? "h-[calc(100vh-200px)]" : "h-[calc(100vh-250px)]"
)}>
<div className="p-6 border-b border-slate-100 bg-slate-900 text-white flex items-center justify-between shrink-0">
<h3 className="font-bold flex items-center gap-2">
<History className="w-5 h-5 text-blue-400" /> Audit Logs
</h3>
<Activity className="w-4 h-4 text-green-400 animate-pulse" />
</div>
{auditLogList}
</div>
</div>
)}
</div>
{/* Delete Confirmation Modal */}
<AnimatePresence>
{deleteConfirm && (
<div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
<motion.div
initial={{ opacity: 0, scale: 0.95 }}
animate={{ opacity: 1, scale: 1 }}
exit={{ opacity: 0, scale: 0.95 }}
className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-sm max-h-[92dvh] overflow-y-auto pb-safe"
>
<div className="p-6 text-center space-y-4">
<div className="w-12 h-12 sm:w-14 sm:h-14 bg-red-50 ring-1 ring-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto">
<AlertTriangle className="w-6 h-6 sm:w-7 sm:h-7" />
</div>
<div>
<h3 className="text-xl font-bold text-slate-900">Confirm Removal</h3>
<p className="text-slate-500 text-sm mt-1">
Are you sure you want to remove this staff member? This action cannot be undone.
</p>
</div>
<div className="flex gap-3 pt-2">
<button
onClick={() => setDeleteConfirm(null)}
className="flex-1 px-4 py-3 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-all"
>
Cancel
</button>
<button
onClick={() => handleDeleteStaff(deleteConfirm)}
className="flex-1 px-4 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 transition-all shadow-sm"
>
Remove
</button>
</div>
</div>
</motion.div>
</div>
)}
</AnimatePresence>
{/* Add Staff Modal */}
<AnimatePresence>
{isAddingStaff && (
<div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
<motion.div
initial={{ opacity: 0, scale: 0.95 }}
animate={{ opacity: 1, scale: 1 }}
exit={{ opacity: 0, scale: 0.95 }}
className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-md max-h-[92dvh] overflow-y-auto pb-safe"
>
<div className="p-6 border-b border-slate-100 bg-slate-900 text-white flex items-center justify-between">
<h3 className="font-bold flex items-center gap-2">
<UserPlus className="w-5 h-5 text-blue-400" /> Register New Staff
</h3>
<button onClick={() => setIsAddingStaff(false)} className="p-1 hover:bg-white/10 rounded-lg">
<X className="w-5 h-5" />
</button>
</div>
<form onSubmit={handleAddStaff} className="p-4 sm:p-8 space-y-6">
{authError && (
<div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm font-bold">
{authError}
</div>
)}
<div className="flex flex-col md:flex-row gap-6">
{/* Profile Picture Upload */}
<div className="flex flex-col items-center gap-3 shrink-0">
<div className="relative group">
<div className="w-20 h-20 rounded-full overflow-hidden bg-slate-100 border-2 border-slate-200 flex items-center justify-center">
{staffForm.photoURL ? (
<img src={staffForm.photoURL} alt="Preview" className="w-full h-full object-cover" />
) : (
<UserIcon className="w-8 h-8 text-slate-300" />
)}
</div>
<label className="absolute bottom-0 right-0 p-1.5 bg-blue-500 rounded-full text-white cursor-pointer shadow-lg hover:bg-blue-600 transition-colors min-h-[48px] min-w-[48px] flex items-center justify-center">
<Camera className="w-4 h-4" />
<input 
type="file" 
className="hidden" 
accept="image/*" 
onChange={async (e) => {
const file = e.target.files?.[0];
if (!file) return;
if (file.size > 10 * 1024 * 1024) {
toast.error('Image too large (max 10MB)');
return;
}
const ext = file.name.split('.').pop() || 'jpg';
const path = `${userId}/new-staff-${Date.now()}.${ext}`;
const { error: uploadError } = await supabase.storage
.from('staff-photos')
.upload(path, file, { upsert: true, contentType: file.type });
if (uploadError) {
toast.error('Could not upload photo. Please try again.');
return;
}
const { data: publicUrlData } = supabase.storage.from('staff-photos').getPublicUrl(path);
setStaffForm({ ...staffForm, photoURL: publicUrlData.publicUrl });
}} 
/>
</label>
</div>
<p className="text-xs font-bold text-slate-500 uppercase">Profile Picture (Optional)</p>
</div>
<div className="space-y-4 flex-1">
<div className="space-y-2">
<label htmlFor="cmdportal-field-1" className="text-sm font-bold text-slate-700 flex items-center gap-2">
<UserIcon className="w-4 h-4" /> Full Name
</label>
<input id="cmdportal-field-1"
required
value={staffForm.name}
onChange={e => setStaffForm({ ...staffForm, name: e.target.value })}
className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none min-h-[48px]"
placeholder="Dr. Jane Smith"
/>
</div>
<div className="space-y-2">
<label htmlFor="cmdportal-field-2" className="text-sm font-bold text-slate-700 flex items-center gap-2">
<Mail className="w-4 h-4" /> Email Address
</label>
<input id="cmdportal-field-2"
type="email"
required
value={staffForm.email}
onChange={e => setStaffForm({ ...staffForm, email: e.target.value })}
className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none min-h-[48px]"
placeholder="jane@rehoboth.com"
/>
</div>
<div className="space-y-2">
<label htmlFor="cmdportal-field-3" className="text-sm font-bold text-slate-700 flex items-center gap-2">
<Shield className="w-4 h-4" /> Assigned Role
</label>
<select id="cmdportal-field-3"
value={staffForm.role}
onChange={e => setStaffForm({ ...staffForm, role: e.target.value as UserRole })}
className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none min-h-[48px]"
>
<option value="Doctor">Doctor</option>
<option value="Nurse">Nurse</option>
<option value="Lab">Lab Technician</option>
<option value="Receptionist">Receptionist</option>
<option value="Pharmacy">Pharmacist</option>
<option value="CMD">CMD (Admin)</option>
</select>
</div>
<div className="space-y-2">
<label htmlFor="cmdportal-field-4" className="text-sm font-bold text-slate-700 flex items-center gap-2">
<Lock className="w-4 h-4" /> Temporary Password (optional)
</label>
<input id="cmdportal-field-4"
type="text"
value={customPassword}
onChange={e => setCustomPassword(e.target.value)}
placeholder="Leave blank to auto-generate a secure one"
className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none min-h-[48px]"
minLength={8}
/>
<p className="text-xs text-slate-500">
They'll be required to set their own password on first login. You'll relay this one to them directly.
</p>
</div>
</div>
</div>
<button
type="submit"
className="w-full bg-blue-500 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-600 transition-all shadow-sm flex items-center justify-center gap-2 min-h-[48px]"
>
<Save className="w-5 h-5" />
Save Staff Member
</button>
</form>
</motion.div>
</div>
)}
</AnimatePresence>
<AnimatePresence>
{createdCredentials && (
<div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
<motion.div
initial={{ opacity: 0, scale: 0.95 }}
animate={{ opacity: 1, scale: 1 }}
className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-md p-5 sm:p-8 max-h-[92dvh] overflow-y-auto pb-safe space-y-6"
>
<div className="text-center space-y-2">
<div className="w-14 h-14 bg-green-50 ring-1 ring-green-100 rounded-full flex items-center justify-center mx-auto">
<CheckCircle className="w-7 h-7 text-green-500" />
</div>
<h3 className="text-lg font-bold text-slate-900">Staff Account Created</h3>
<p className="text-sm text-slate-500">
Share these credentials with {createdCredentials.name} directly — this password won't be shown again.
</p>
</div>
<div className="bg-slate-50 rounded-xl p-4 space-y-3 border border-slate-200">
<div>
<p className="text-xs font-bold text-slate-500 uppercase">Email</p>
<p className="text-sm font-mono text-slate-900">{createdCredentials.email}</p>
</div>
<div>
<p className="text-xs font-bold text-slate-500 uppercase">Temporary Password</p>
<p className="text-sm font-mono text-slate-900 select-all">{createdCredentials.password}</p>
</div>
</div>
<button
onClick={() => {
navigator.clipboard?.writeText(
`Email: ${createdCredentials.email}\nTemporary Password: ${createdCredentials.password}\n\nLog in and you'll be asked to set your own password.`
);
toast.success('Copied to clipboard');
}}
className="w-full bg-slate-100 text-slate-700 py-3 rounded-xl font-bold hover:bg-slate-200 transition-all"
>
Copy Credentials
</button>
<button
onClick={() => setCreatedCredentials(null)}
className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 transition-all"
>
Done
</button>
</motion.div>
</div>
)}
</AnimatePresence>
<ConfirmModal
isOpen={!!deleteConfirm}
title="Remove Staff"
message="Are you sure you want to remove this staff member? This action cannot be undone."
confirmText="Remove"
onCancel={() => setDeleteConfirm(null)}
onConfirm={async () => {
if (deleteConfirm) {
const { error } = await supabase.from('users').delete().eq('id', deleteConfirm);
if (error) {
handleSupabaseError(error, 'delete', 'users');
return;
}
toast.success('Staff member removed.');
setDeleteConfirm(null);
}
}}
/>
<ConfirmModal
isOpen={bulkDeleteConfirm}
title="Remove Multiple Staff"
message={`Are you sure you want to remove ${selectedStaff.size} staff members? This action cannot be undone.`}
confirmText="Remove All"
onCancel={() => setBulkDeleteConfirm(false)}
onConfirm={() => {
handleBulkDelete();
}}
/>
</div>
);
};
