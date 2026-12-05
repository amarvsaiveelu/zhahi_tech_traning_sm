import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Calendar, X, FileText, CheckCircle2, XCircle, Clock, Plus } from 'lucide-react';

const LEAVE_TABS = ['Pending Requests', 'My Leaves'];

const STATUS_STYLES = {
    pending: 'bg-amber-100 text-amber-800 border-amber-200',
    approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    rejected: 'bg-red-100 text-red-800 border-red-200',
};

const STATUS_LABELS = {
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
};

const RequestLeaveModal = ({ open, onClose, onSuccess }) => {
    const empty = { student_id: '', start_date: '', end_date: '', reason: '' };
    const [form, setForm] = useState(empty);
    const [students, setStudents] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [dropdownOpen, setDropdownOpen] = useState(false);

    useEffect(() => {
        if (open) {
            setForm(empty);
            setError('');
            setSearchTerm('');
            api.get('/students/').then(res => setStudents(res.data)).catch(() => setStudents([]));
        }
    }, [open]);

    const hc = e => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const filteredStudents = students.filter(s => {
        const name = (s.name || `${s.user?.first_name || ''} ${s.user?.last_name || ''}`).trim();
        return name.toLowerCase().includes(searchTerm.toLowerCase());
    });

    const selectedStudent = students.find(s => s.id === form.student_id);
    const selectedName = selectedStudent
        ? (selectedStudent.name || `${selectedStudent.user?.first_name || ''} ${selectedStudent.user?.last_name || ''}`).trim()
        : '';

    const handleSubmit = async e => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.post('/leaves', {
                student_id: form.student_id,
                start_date: form.start_date,
                end_date: form.end_date,
                reason: form.reason,
            });
            onSuccess();
        } catch (err) {
            const d = err.response?.data?.detail;
            setError(typeof d === 'string' ? d : 'Failed to submit leave request.');
        } finally {
            setLoading(false);
        }
    };

    if (!open) return null;
    return (
        <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
                    <div>
                        <h2 className="text-lg font-bold text-[#0B192C]">Request Leave</h2>
                        <p className="text-slate-500 text-xs mt-0.5">Submit a new leave request for a student.</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <form id="request-leave-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
                    {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{error}</div>}

                    {/* Student Selector */}
                    <div className="flex flex-col gap-1 relative">
                        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                            Student <span className="text-red-400">*</span>
                        </label>
                        <input
                            type="text"
                            placeholder={selectedName || 'Search student by name...'}
                            value={searchTerm}
                            onChange={e => { setSearchTerm(e.target.value); setForm(prev => ({ ...prev, student_id: '' })); setDropdownOpen(true); }}
                            onFocus={() => setDropdownOpen(true)}
                            onBlur={() => setTimeout(() => setDropdownOpen(false), 200)}
                            className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition"
                        />
                        {dropdownOpen && filteredStudents.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-48 overflow-y-auto z-50">
                                {filteredStudents.map(s => {
                                    const name = (s.name || `${s.user?.first_name || ''} ${s.user?.last_name || ''}`).trim();
                                    return (
                                        <button
                                            key={s.id}
                                            type="button"
                                            onMouseDown={e => e.preventDefault()}
                                            onClick={() => {
                                                setForm(prev => ({ ...prev, student_id: s.id }));
                                                setSearchTerm(name);
                                                setDropdownOpen(false);
                                            }}
                                            className={`w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 transition ${form.student_id === s.id ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700'}`}
                                        >
                                            {name}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                                Start Date <span className="text-red-400">*</span>
                            </label>
                            <input type="date" name="start_date" value={form.start_date} onChange={hc} required
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition" />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                                End Date <span className="text-red-400">*</span>
                            </label>
                            <input type="date" name="end_date" value={form.end_date} onChange={hc} required
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition" />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                            Reason <span className="text-red-400">*</span>
                        </label>
                        <textarea name="reason" value={form.reason} onChange={hc} required rows={3} placeholder="Describe the reason for leave..."
                            className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition resize-none" />
                    </div>
                </form>
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition min-h-[44px]">Cancel</button>
                    <button type="submit" form="request-leave-form" disabled={loading || !form.student_id}
                        className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 flex items-center justify-center gap-2 min-h-[44px]">
                        {loading ? (
                            <>
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Submitting...
                            </>
                        ) : 'Submit Request'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const LeaveManagement = () => {
    const { user } = useAuth();
    const isAdmin = user?.role?.name === 'SuperAdmin' || user?.role?.name === 'Admin';
    const studentId = user?.student_id || user?.id;

    const [activeTab, setActiveTab] = useState(isAdmin ? 'Pending Requests' : 'My Leaves');
    const [pendingLeaves, setPendingLeaves] = useState([]);
    const [myLeaves, setMyLeaves] = useState([]);
    const [loading, setLoading] = useState(false);
    const [requestOpen, setRequestOpen] = useState(false);
    const [actionLoading, setActionLoading] = useState({});

    const fetchPendingLeaves = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/leaves/pending');
            setPendingLeaves(Array.isArray(res.data) ? res.data : res.data.leaves || []);
        } catch (err) {
            console.error('Failed to load pending leaves', err);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchMyLeaves = useCallback(async () => {
        if (!studentId) return;
        setLoading(true);
        try {
            const res = await api.get(`/leaves/my/${studentId}`);
            setMyLeaves(Array.isArray(res.data) ? res.data : res.data.leaves || []);
        } catch (err) {
            console.error('Failed to load my leaves', err);
        } finally {
            setLoading(false);
        }
    }, [studentId]);

    useEffect(() => {
        if (activeTab === 'Pending Requests' && isAdmin) {
            fetchPendingLeaves();
        } else if (activeTab === 'My Leaves') {
            fetchMyLeaves();
        }
    }, [activeTab, isAdmin, fetchPendingLeaves, fetchMyLeaves]);

    const handleApprove = async (leaveId) => {
        setActionLoading(prev => ({ ...prev, [leaveId]: 'approving' }));
        try {
            await api.put(`/leaves/${leaveId}/approve`);
            setPendingLeaves(prev => prev.filter(l => (l.id || l.leave_id) !== leaveId));
        } catch (err) {
            console.error('Failed to approve leave', err);
        } finally {
            setActionLoading(prev => ({ ...prev, [leaveId]: null }));
        }
    };

    const handleReject = async (leaveId) => {
        setActionLoading(prev => ({ ...prev, [leaveId]: 'rejecting' }));
        try {
            await api.put(`/leaves/${leaveId}/reject`);
            setPendingLeaves(prev => prev.filter(l => (l.id || l.leave_id) !== leaveId));
        } catch (err) {
            console.error('Failed to reject leave', err);
        } finally {
            setActionLoading(prev => ({ ...prev, [leaveId]: null }));
        }
    };

    const getStudentName = (leave) => {
        return leave.student_name || leave.student?.name || 'Unknown Student';
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
        return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const renderTable = (rows, showActions = false) => (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
                    <table className="w-full" style={{ minWidth: '600px' }}>
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-100">
                                {(showActions
                                    ? ['Student Name', 'Start Date', 'End Date', 'Reason', 'Status', 'Actions']
                                    : ['Start Date', 'End Date', 'Reason', 'Status']
                                ).map(h => (
                                <th key={h} className={`text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 sm:px-4 sm:px-6 py-4 ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={showActions ? 6 : 4} className="py-16 text-center text-slate-400">
                                    <div className="flex items-center justify-center gap-2">
                                        <span className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                                        Loading leave requests...
                                    </div>
                                </td>
                            </tr>
                        ) : rows.length === 0 ? (
                            <tr>
                                <td colSpan={showActions ? 6 : 4} className="py-16 text-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                                            <FileText className="w-7 h-7" />
                                        </div>
                                        <p className="text-slate-600 font-semibold">No leave requests found</p>
                                    </div>
                                </td>
                            </tr>
                        ) : rows.map((leave, idx) => {
                            const leaveId = leave.id || leave.leave_id;
                            const status = (leave.status || 'pending').toLowerCase();
                            const isLoading = !!actionLoading[leaveId];
                            return (
                                <tr key={leaveId} className={`border-b border-slate-50 hover:bg-indigo-50/30 transition-colors ${idx % 2 !== 0 ? 'bg-slate-50/40' : ''}`}>
                                    {showActions && (
                                        <td className="px-4 sm:px-4 sm:px-6 py-4">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
                                                    {getStudentName(leave)[0] || '?'}
                                                </div>
                                                <span className="font-semibold text-slate-800 text-sm">{getStudentName(leave)}</span>
                                            </div>
                                        </td>
                                    )}
                                    <td className="px-4 sm:px-4 sm:px-6 py-4 text-sm text-slate-600">{formatDate(leave.start_date)}</td>
                                    <td className="px-4 sm:px-4 sm:px-6 py-4 text-sm text-slate-600">{formatDate(leave.end_date)}</td>
                                    <td className="px-4 sm:px-4 sm:px-6 py-4 text-sm text-slate-600 max-w-[250px] truncate" title={leave.reason}>{leave.reason || '—'}</td>
                                    <td className="px-4 sm:px-4 sm:px-6 py-4">
                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${STATUS_STYLES[status] || STATUS_STYLES.pending}`}>
                                            <span className="w-1.5 h-1.5 rounded-full" style={{
                                                background: status === 'approved' ? '#059669' : status === 'rejected' ? '#dc2626' : '#d97706'
                                            }} />
                                            {STATUS_LABELS[status] || status}
                                        </span>
                                    </td>
                                    {showActions && (
                                        <td className="px-4 sm:px-4 sm:px-6 py-4 text-right">
                                            {status === 'pending' && (
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        onClick={() => handleApprove(leaveId)}
                                                        disabled={isLoading}
                                                        title="Approve"
                                                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition disabled:opacity-50"
                                                    >
                                                        {actionLoading[leaveId] === 'approving' ? (
                                                            <span className="w-3 h-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block" />
                                                        ) : 'Approve'}
                                                    </button>
                                                    <button
                                                        onClick={() => handleReject(leaveId)}
                                                        disabled={isLoading}
                                                        title="Reject"
                                                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition disabled:opacity-50"
                                                    >
                                                        {actionLoading[leaveId] === 'rejecting' ? (
                                                            <span className="w-3 h-3 border-2 border-red-500 border-t-transparent rounded-full animate-spin inline-block" />
                                                        ) : 'Reject'}
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            {!loading && (
                <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50">
                    <p className="text-xs text-slate-400">Showing {rows.length} request{rows.length !== 1 ? 's' : ''}</p>
                </div>
            )}
        </div>
    );

    const tabs = isAdmin ? LEAVE_TABS : ['My Leaves'];

    if (requestOpen) {
        return (
            <RequestLeaveModal
                open={requestOpen}
                onClose={() => setRequestOpen(false)}
                onSuccess={() => {
                    setRequestOpen(false);
                    if (activeTab === 'My Leaves') fetchMyLeaves();
                    else if (isAdmin) fetchPendingLeaves();
                }}
            />
        );
    }

    return (
        <div className="flex flex-col gap-4 min-h-full">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Leave Management</h2>
                    <p className="text-slate-500 text-sm mt-0.5">Manage student leave requests and approvals</p>
                </div>
                <button
                    onClick={() => setRequestOpen(true)}
                    className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-md shadow-indigo-200 transition hover:scale-105"
                >
                    + Request Leave
                </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-slate-100 rounded-xl p-1 overflow-x-auto">
                {tabs.map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${activeTab === tab ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                        {tab}
                    </button>
                ))}
            </div>

            {/* Content */}
            {activeTab === 'Pending Requests' && isAdmin && renderTable(pendingLeaves, true)}
            {activeTab === 'My Leaves' && renderTable(myLeaves, false)}
        </div>
    );
};

export default LeaveManagement;
