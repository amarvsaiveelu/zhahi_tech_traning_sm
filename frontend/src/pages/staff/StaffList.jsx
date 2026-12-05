import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Users, UserPlus, Edit3, Trash2, X, AlertCircle, User, Briefcase, Plus, Search } from 'lucide-react';

/* ─── Field helper ─────────────────────────────── */
const Field = ({ label, name, type = 'text', value, onChange, required = true, placeholder }) => (
    <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-700 tracking-tight">
            {label} {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
        <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            required={required}
            placeholder={placeholder}
            className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15 transition shadow-2xs"
        />
    </div>
);

/* ─── Add Staff Modal ──────────────────────────── */
const AddStaffModal = ({ open, onClose, onSuccess }) => {
    const empty = { first_name: '', last_name: '', email: '', password: '', employee_id: '', department: '', designation: '', qualification: '', join_date: '', contact_number: '' };
    const [form, setForm] = useState(empty);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (open) {
            setForm(empty); setError('');
            api.get('/staff/next-employee-id')
                .then(res => setForm(f => ({ ...f, employee_id: res.data.employee_id })))
                .catch(() => {});
        }
    }, [open]);
    const hc = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async e => {
        e.preventDefault(); setLoading(true); setError('');
        try { await api.post('/staff/', form); onSuccess(); }
        catch (err) { const d = err.response?.data?.detail; setError(typeof d === 'string' ? d : 'Failed to add staff.'); }
        finally { setLoading(false); }
    };

    if (!open) return null;
    return (
        <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                            <UserPlus className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#0B192C]">Add New Staff Member</h2>
                            <p className="text-slate-500 text-xs mt-0.5">Creates a Staff user account + profile</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <form id="add-staff-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-widest">
                        <User className="w-3.5 h-3.5 text-blue-600" />
                        <span>Personal Info</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="First Name" name="first_name" value={form.first_name} onChange={hc} placeholder="Priya" />
                        <Field label="Last Name" name="last_name" value={form.last_name} onChange={hc} placeholder="Sharma" />
                        <Field label="Email" name="email" type="email" value={form.email} onChange={hc} placeholder="priya@institute.com" />
                        <Field label="Password" name="password" type="password" value={form.password} onChange={hc} placeholder="Min 6 chars" />
                        <Field label="Contact" name="contact_number" value={form.contact_number} onChange={hc} placeholder="+91 98765 43210" />
                        <Field label="Qualification" name="qualification" value={form.qualification} onChange={hc} placeholder="M.Tech / B.E." />
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-widest pt-2">
                        <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                        <span>Employment</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Employee ID</label>
                            <input type="text" name="employee_id" value={form.employee_id} onChange={hc}
                                placeholder="Auto-generated"
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition" />
                            <p className="text-[10px] text-slate-400">Auto-filled. You can change it before saving.</p>
                        </div>
                        <Field label="Department" name="department" value={form.department} onChange={hc} placeholder="Computer Science" />
                        <Field label="Designation" name="designation" value={form.designation} onChange={hc} placeholder="Senior Trainer" />
                        <Field label="Join Date" name="join_date" type="date" value={form.join_date} onChange={hc} />
                    </div>
                </form>
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition min-h-[44px]">Cancel</button>
                    <button type="submit" form="add-staff-form" disabled={loading}
                        className="px-6 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 min-h-[44px] flex items-center justify-center">
                        {loading ? 'Adding...' : 'Add Staff'}
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ─── Edit Staff Modal ──────────────────────────── */
const EditStaffModal = ({ open, staff, onClose, onSuccess }) => {
    const [form, setForm] = useState({ employee_id: '', department: '', designation: '', qualification: '', contact_number: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (open && staff) {
            setForm({ employee_id: staff.employee_id || '', department: staff.department || '', designation: staff.designation || '', qualification: staff.qualification || '', contact_number: staff.contact_number || '' });
            setError('');
        }
    }, [open, staff]);

    const hc = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async e => {
        e.preventDefault(); setLoading(true); setError('');
        try { await api.put(`/staff/${staff.id}`, form); onSuccess(); }
        catch (err) { const d = err.response?.data?.detail; setError(typeof d === 'string' ? d : 'Failed to update staff.'); }
        finally { setLoading(false); }
    };

    if (!open || !staff) return null;
    const name = `${staff.user?.first_name || ''} ${staff.user?.last_name || ''}`.trim();
    return (
        <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                            <Edit3 className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#0B192C]">Edit Staff</h2>
                            <p className="text-slate-500 text-xs mt-0.5">{name} · {staff.employee_id}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <form id="edit-staff-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="Employee ID" name="employee_id" value={form.employee_id} onChange={hc} placeholder="EMP-001" />
                        <Field label="Department" name="department" value={form.department} onChange={hc} placeholder="Computer Science" />
                        <Field label="Designation" name="designation" value={form.designation} onChange={hc} placeholder="Senior Trainer" />
                        <Field label="Qualification" name="qualification" value={form.qualification} onChange={hc} placeholder="M.Tech" />
                        <Field label="Contact" name="contact_number" value={form.contact_number} onChange={hc} placeholder="+91 98765 43210" />
                    </div>
                </form>
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition min-h-[44px]">Cancel</button>
                    <button type="submit" form="edit-staff-form" disabled={loading}
                        className="px-6 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 min-h-[44px] flex items-center justify-center">
                        {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ─── Staff List Page ──────────────────────────── */
const StaffList = () => {
    const { user } = useAuth();
    const isSuperAdmin = user?.role?.name === 'SuperAdmin' || user?.role?.name === 'Admin';
    const [staff, setStaff] = useState([]);
    const [loading, setLoading] = useState(true);
    const [addOpen, setAddOpen] = useState(false);
    const [editStaff, setEditStaff] = useState(null);
    const [search, setSearch] = useState('');

    const fetchStaff = useCallback(async () => {
        setLoading(true);
        try { const res = await api.get('/staff/'); setStaff(res.data); }
        catch (err) { console.error(err); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchStaff(); }, [fetchStaff]);

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Remove "${name}" from staff? Their account will be deactivated.`)) return;
        try {
            await api.delete(`/staff/${id}`);
            fetchStaff();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to delete staff');
        }
    };

    const filtered = staff.filter(s => {
        const q = search.toLowerCase();
        return (
            s.employee_id?.toLowerCase().includes(q) ||
            s.department?.toLowerCase().includes(q) ||
            s.designation?.toLowerCase().includes(q) ||
            s.user?.first_name?.toLowerCase().includes(q) ||
            s.user?.last_name?.toLowerCase().includes(q) ||
            s.user?.email?.toLowerCase().includes(q)
        );
    });

    if (addOpen) {
        return <AddStaffModal open={addOpen} onClose={() => setAddOpen(false)} onSuccess={() => { setAddOpen(false); fetchStaff(); }} />;
    }
    if (editStaff) {
        return <EditStaffModal open={!!editStaff} staff={editStaff} onClose={() => setEditStaff(null)} onSuccess={() => { setEditStaff(null); fetchStaff(); }} />;
    }

    return (
        <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Staff Management</h2>
                    <p className="text-slate-500 text-sm mt-0.5">
                        {isSuperAdmin ? `Manage all ${staff.length} staff members` : 'View staff directory'}
                    </p>
                </div>
                {isSuperAdmin && (
                    <button onClick={() => setAddOpen(true)}
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-md shadow-emerald-200 transition hover:scale-105">
                        + Add Staff
                    </button>
                )}
            </div>

            {/* Search */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-4">
                <input type="text" placeholder="Search by name, email, employee ID, department, or designation..."
                    value={search} onChange={e => setSearch(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50" />
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full" style={{ minWidth: '700px' }}>
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-100">
                                {['Staff Member', 'Employee ID', 'Department', 'Designation', 'Contact', 'Actions'].map(h => (
                                    <th key={h} className={`text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 sm:px-4 sm:px-6 py-4 ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={6} className="py-16 text-center text-slate-400">
                                    <div className="flex items-center justify-center gap-2">
                                        <span className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                                        Loading staff...
                                    </div>
                                </td></tr>
                            ) : filtered.length === 0 ? (
                                <tr><td colSpan={6} className="py-16 text-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                                            <Users className="w-8 h-8" />
                                        </div>
                                        <p className="text-slate-600 font-semibold">{search ? 'No staff found' : 'No staff members yet'}</p>
                                        {isSuperAdmin && !search && <p className="text-slate-400 text-sm">Click "Add Staff" to onboard your first trainer.</p>}
                                    </div>
                                </td></tr>
                            ) : filtered.map((s, idx) => {
                                const name = `${s.user?.first_name || ''} ${s.user?.last_name || ''}`.trim() || s.employee_id;
                                return (
                                    <tr key={s.id} className={`border-b border-slate-50 hover:bg-emerald-50/30 transition-colors ${idx % 2 !== 0 ? 'bg-slate-50/40' : ''}`}>
                                        <td className="px-4 sm:px-4 sm:px-6 py-4">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
                                                    {name[0] || '?'}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-slate-800 text-sm">{name}</p>
                                                    <p className="text-xs text-slate-400">{s.user?.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 sm:px-4 sm:px-6 py-4">
                                            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">{s.employee_id}</span>
                                        </td>
                                        <td className="px-4 sm:px-4 sm:px-6 py-4"><span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">{s.department}</span></td>
                                        <td className="px-4 sm:px-4 sm:px-6 py-4 text-sm text-slate-700">{s.designation}</td>
                                        <td className="px-4 sm:px-4 sm:px-6 py-4 text-sm text-slate-600">{s.contact_number}</td>
                                        <td className="px-4 sm:px-4 sm:px-6 py-4">
                                            <div className="flex items-center justify-end gap-1">
                                                <button onClick={() => setEditStaff(s)} title="Edit"
                                                    className="p-2 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                    </svg>
                                                </button>
                                                {isSuperAdmin && (
                                                    <button onClick={() => handleDelete(s.id, name)} title="Delete"
                                                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition">
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                        </svg>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {!loading && (
                    <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50">
                        <p className="text-xs text-slate-400">Showing {filtered.length} of {staff.length} staff members</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StaffList;
