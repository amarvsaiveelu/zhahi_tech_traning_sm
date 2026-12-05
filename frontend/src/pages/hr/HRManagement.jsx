import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { UserCheck, UserPlus, Edit3, Trash2, X, AlertCircle, Search, Shield } from 'lucide-react';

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

const AddHRModal = ({ open, onClose, onSuccess }) => {
    const empty = { first_name: '', last_name: '', email: '', password: '' };
    const [form, setForm] = useState(empty);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (open) {
            setForm(empty);
            setError('');
        }
    }, [open]);

    const hc = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.post('/hr/', form);
            onSuccess();
        } catch (err) {
            const d = err.response?.data?.detail;
            setError(typeof d === 'string' ? d : 'Failed to create HR account.');
        } finally {
            setLoading(false);
        }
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
                            <h2 className="text-lg font-bold text-[#0B192C]">Add HR Account</h2>
                            <p className="text-slate-500 text-xs mt-0.5">Creates an HR portal user account (Admin only)</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form id="add-hr-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="First Name" name="first_name" value={form.first_name} onChange={hc} placeholder="Anitha" />
                        <Field label="Last Name" name="last_name" value={form.last_name} onChange={hc} placeholder="Kumar" />
                        <Field label="Email Address" name="email" type="email" value={form.email} onChange={hc} placeholder="hr@zhahitech.com" />
                        <Field label="Password" name="password" type="password" value={form.password} onChange={hc} placeholder="Min 6 characters" />
                    </div>
                </form>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition min-h-[44px]">
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="add-hr-form"
                        disabled={loading}
                        className="px-6 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 min-h-[44px] flex items-center justify-center"
                    >
                        {loading ? 'Adding...' : 'Create HR Account'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const EditHRModal = ({ open, hrUser, onClose, onSuccess }) => {
    const [form, setForm] = useState({ first_name: '', last_name: '', email: '', password: '', is_active: true });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (open && hrUser) {
            setForm({
                first_name: hrUser.first_name || '',
                last_name: hrUser.last_name || '',
                email: hrUser.email || '',
                password: '',
                is_active: hrUser.is_active ?? true,
            });
            setError('');
        }
    }, [open, hrUser]);

    const hc = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const payload = {
                first_name: form.first_name,
                last_name: form.last_name,
                email: form.email,
                is_active: form.is_active,
            };
            if (form.password.trim()) {
                payload.password = form.password.trim();
            }
            await api.put(`/hr/${hrUser.id}`, payload);
            onSuccess();
        } catch (err) {
            const d = err.response?.data?.detail;
            setError(typeof d === 'string' ? d : 'Failed to update HR account.');
        } finally {
            setLoading(false);
        }
    };

    if (!open || !hrUser) return null;

    return (
        <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                            <Edit3 className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#0B192C]">Edit HR Account</h2>
                            <p className="text-slate-500 text-xs mt-0.5">{hrUser.first_name} {hrUser.last_name} · {hrUser.email}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form id="edit-hr-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="First Name" name="first_name" value={form.first_name} onChange={hc} />
                        <Field label="Last Name" name="last_name" value={form.last_name} onChange={hc} />
                        <Field label="Email Address" name="email" type="email" value={form.email} onChange={hc} />
                        <Field
                            label="New Password (optional)"
                            name="password"
                            type="password"
                            value={form.password}
                            onChange={hc}
                            required={false}
                            placeholder="Leave blank to keep current password"
                        />
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                        <input
                            id="hr-is-active"
                            type="checkbox"
                            checked={form.is_active}
                            onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                        />
                        <label htmlFor="hr-is-active" className="text-xs font-semibold text-slate-700 cursor-pointer">
                            Account Active (allow HR portal login)
                        </label>
                    </div>
                </form>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition min-h-[44px]">
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="edit-hr-form"
                        disabled={loading}
                        className="px-6 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 min-h-[44px] flex items-center justify-center"
                    >
                        {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const HRManagement = () => {
    const { user } = useAuth();
    const isAdmin = user?.role?.name === 'SuperAdmin' || user?.role?.name === 'Admin'
        || (user?.role?.permissions || []).includes('*');

    const [hrUsers, setHrUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [addOpen, setAddOpen] = useState(false);
    const [editUser, setEditUser] = useState(null);
    const [error, setError] = useState('');

    const fetchHR = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await api.get('/hr/');
            setHrUsers(res.data || []);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to load HR accounts.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isAdmin) fetchHR();
        else setLoading(false);
    }, [isAdmin, fetchHR]);

    const handleDelete = async (hr) => {
        const name = `${hr.first_name} ${hr.last_name}`.trim() || hr.email;
        if (!window.confirm(`Delete HR account "${name}"? This cannot be undone.`)) return;
        try {
            await api.delete(`/hr/${hr.id}`);
            fetchHR();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to delete HR account.');
        }
    };

    if (!isAdmin) {
        return (
            <div className="p-8 text-center text-rose-600 font-semibold text-sm">
                Access denied. Only Admins can manage HR accounts.
            </div>
        );
    }

    if (addOpen) {
        return (
            <AddHRModal
                open={addOpen}
                onClose={() => setAddOpen(false)}
                onSuccess={() => {
                    setAddOpen(false);
                    fetchHR();
                }}
            />
        );
    }

    if (editUser) {
        return (
            <EditHRModal
                open={!!editUser}
                hrUser={editUser}
                onClose={() => setEditUser(null)}
                onSuccess={() => {
                    setEditUser(null);
                    fetchHR();
                }}
            />
        );
    }

    const filtered = hrUsers.filter((h) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
            `${h.first_name} ${h.last_name}`.toLowerCase().includes(q) ||
            (h.email || '').toLowerCase().includes(q)
        );
    });

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#0B192C] text-white flex items-center justify-center shadow-sm">
                        <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">HR Management</h1>
                        <p className="text-xs text-slate-500">Create, update, and manage HR portal accounts (Admin only)</p>
                    </div>
                </div>
                <button
                    onClick={() => setAddOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition flex items-center gap-2 self-start sm:self-auto cursor-pointer"
                >
                    <UserPlus className="w-4 h-4" />
                    Add HR Account
                </button>
            </div>

            {error && (
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search HR by name or email..."
                        className="w-full border border-slate-200 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                </div>
                <span className="text-xs font-semibold text-slate-500">
                    Total HR Accounts: <strong className="text-slate-900">{filtered.length}</strong>
                </span>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                {loading ? (
                    <div className="p-10 text-center text-slate-400 text-xs">Loading HR accounts...</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 font-semibold">
                                    <th className="p-4 pl-6">Name</th>
                                    <th className="p-4">Email</th>
                                    <th className="p-4">Role</th>
                                    <th className="p-4">Status</th>
                                    <th className="p-4 pr-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="p-8 text-center text-slate-400">
                                            No HR accounts found. Click &quot;Add HR Account&quot; to create one.
                                        </td>
                                    </tr>
                                ) : (
                                    filtered.map((hr) => (
                                        <tr key={hr.id} className="hover:bg-slate-50/70 transition">
                                            <td className="p-4 pl-6 font-bold text-slate-900">
                                                {hr.first_name} {hr.last_name}
                                            </td>
                                            <td className="p-4 text-slate-600">{hr.email}</td>
                                            <td className="p-4">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                                    <Shield className="w-3 h-3" />
                                                    HR
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                    hr.is_active
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                                                }`}>
                                                    {hr.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="p-4 pr-6 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        onClick={() => setEditUser(hr)}
                                                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-semibold transition inline-flex items-center gap-1 cursor-pointer"
                                                    >
                                                        <Edit3 className="w-3.5 h-3.5" />
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(hr)}
                                                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition inline-flex items-center gap-1 cursor-pointer"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default HRManagement;
