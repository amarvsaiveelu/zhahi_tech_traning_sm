import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { CreditCard, Plus, X, AlertCircle, CheckCircle2, Search } from 'lucide-react';

/* ─────────────────── Record Payment Modal ─────────────────── */
const RecordPaymentModal = ({ open, onClose, onSuccess, preselectedStudent }) => {
    const empty = {
        student_id: '',
        amount: '',
        payment_date: new Date().toISOString().split('T')[0],
        payment_mode: 'Cash',
        month: String(new Date().getMonth() + 1),
        year: String(new Date().getFullYear()),
        notes: '',
    };
    const [form, setForm] = useState(empty);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [studentSearch, setStudentSearch] = useState('');
    const [studentResults, setStudentResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);

    useEffect(() => {
        if (open) {
            setForm(empty);
            setError('');
            setStudentSearch('');
            setStudentResults([]);
            setSelectedStudent(null);
            if (preselectedStudent) {
                setSelectedStudent(preselectedStudent);
                setForm(prev => ({ ...prev, student_id: preselectedStudent.student_id, amount: preselectedStudent.pending_fees || '' }));
                setStudentSearch(preselectedStudent.name);
            }
        }
    }, [open, preselectedStudent]);

    const searchStudents = useCallback(async (q) => {
        if (!q || q.length < 2) { setStudentResults([]); return; }
        setSearching(true);
        try {
            const res = await api.get('/fees/pending', { params: { search: q } });
            setStudentResults(Array.isArray(res.data) ? res.data : []);
        } catch {
            setStudentResults([]);
        } finally {
            setSearching(false);
        }
    }, []);

    useEffect(() => {
        const t = setTimeout(() => searchStudents(studentSearch), 300);
        return () => clearTimeout(t);
    }, [studentSearch, searchStudents]);

    const selectStudent = (s) => {
        setSelectedStudent(s);
        setForm(prev => ({ ...prev, student_id: s.student_id, amount: s.pending_fees || '' }));
        setStudentSearch(s.name);
        setStudentResults([]);
    };

    const hc = e => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async e => {
        e.preventDefault();
        if (!form.student_id || !form.amount) { setError('Student and amount are required.'); return; }
        setLoading(true);
        setError('');
        try {
            await api.post('/fees/pay', {
                student_id: form.student_id,
                amount: Number(form.amount),
                payment_date: form.payment_date,
                payment_mode: form.payment_mode,
                month: Number(form.month),
                year: Number(form.year),
                notes: form.notes || null,
            });
            onSuccess();
        } catch (err) {
            const d = err.response?.data?.detail;
            setError(typeof d === 'string' ? d : 'Failed to record payment.');
        } finally {
            setLoading(false);
        }
    };

    const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

    if (!open) return null;
    return (
        <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                            <CreditCard className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#0B192C]">Record Payment</h2>
                            <p className="text-slate-500 text-xs mt-0.5">Log a new fee payment for a student.</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <form id="record-payment-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Student Search */}
                    <div className="flex flex-col gap-1 relative">
                        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Student <span className="text-red-400">*</span></label>
                        <input
                            type="text"
                            value={studentSearch}
                            onChange={e => { setStudentSearch(e.target.value); setSelectedStudent(null); setForm(prev => ({ ...prev, student_id: '' })); }}
                            placeholder="Search by name or email..."
                            disabled={!!preselectedStudent}
                            className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition disabled:bg-slate-100"
                        />
                        {studentResults.length > 0 && !selectedStudent && (
                            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-20">
                                {studentResults.map(s => (
                                    <button key={s.student_id} type="button" onClick={() => selectStudent(s)}
                                        className="w-full text-left px-4 py-2.5 hover:bg-indigo-50 transition text-sm flex flex-col border-b border-slate-50 last:border-0">
                                        <span className="font-semibold text-slate-800">{s.name}</span>
                                        <span className="text-xs text-slate-400">{s.course_name} · Due: ₹{(s.pending_fees || 0).toLocaleString()}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                        {selectedStudent && (
                            <div className="flex items-center gap-2 mt-1 px-3 py-2 bg-blue-50/50 rounded-xl border border-blue-100">
                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">{selectedStudent.name?.[0] || '?'}</div>
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-slate-800">{selectedStudent.name}</p>
                                    <p className="text-xs text-slate-500">{selectedStudent.course_name} · Due: ₹{(selectedStudent.pending_fees || 0).toLocaleString()}</p>
                                </div>
                                {!preselectedStudent && (
                                    <button type="button" onClick={() => { setSelectedStudent(null); setStudentSearch(''); setForm(prev => ({ ...prev, student_id: '' })); }} className="p-1 text-slate-400 hover:text-red-500 rounded-lg">
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Amount (₹) <span className="text-red-400">*</span></label>
                            <input type="number" name="amount" value={form.amount} onChange={hc} min="1" required
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition" />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Payment Date <span className="text-red-400">*</span></label>
                            <input type="date" name="payment_date" value={form.payment_date} onChange={hc} required
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition" />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Payment Mode <span className="text-red-400">*</span></label>
                        <select name="payment_mode" value={form.payment_mode} onChange={hc}
                            className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition">
                            <option>Cash</option>
                            <option>UPI</option>
                            <option>Bank Transfer</option>
                            <option>Cheque</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Month <span className="text-red-400">*</span></label>
                            <select name="month" value={form.month} onChange={hc}
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition">
                                {MONTHS.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
                            </select>
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Year <span className="text-red-400">*</span></label>
                            <select name="year" value={form.year} onChange={hc}
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition">
                                {[0,1,2].map(o => <option key={o} value={new Date().getFullYear() - o}>{new Date().getFullYear() - o}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Notes <span className="text-slate-300">(optional)</span></label>
                        <textarea name="notes" value={form.notes} onChange={hc} rows={2} placeholder="Optional payment notes..."
                            className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none bg-slate-50 focus:bg-white transition" />
                    </div>
                </form>
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition min-h-[44px]">Cancel</button>
                    <button type="submit" form="record-payment-form" disabled={loading}
                        className="px-6 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 flex items-center justify-center gap-2 min-h-[44px]">
                        {loading ? (
                            <>
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Saving...
                            </>
                        ) : 'Record Payment'}
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ─────────────────── Fee Management Page ─────────────────── */
const FeeManagement = () => {
    const [summary, setSummary] = useState(null);
    const [pendingStudents, setPendingStudents] = useState([]);
    const [recentPayments, setRecentPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [preselectedStudent, setPreselectedStudent] = useState(null);
    const [search, setSearch] = useState('');

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [summaryRes, pendingRes] = await Promise.all([
                api.get('/fees/summary'),
                api.get('/fees/pending'),
            ]);
            setSummary(summaryRes.data);
            setPendingStudents(Array.isArray(pendingRes.data) ? pendingRes.data : []);
            setRecentPayments(summaryRes.data?.recent_payments || []);
        } catch (err) {
            console.error('Failed to load fee data', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleRecordPayment = (student = null) => {
        setPreselectedStudent(student);
        setModalOpen(true);
    };

    const filteredPending = pendingStudents.filter(s => {
        if (!search) return true;
        const q = search.toLowerCase();
        return s.name?.toLowerCase().includes(q) || s.course_name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q);
    });

    const fmt = (n) => `₹${(n || 0).toLocaleString('en-IN')}`;

    if (modalOpen) {
        return (
            <RecordPaymentModal
                open={modalOpen}
                onClose={() => { setModalOpen(false); setPreselectedStudent(null); }}
                onSuccess={() => { setModalOpen(false); setPreselectedStudent(null); fetchData(); }}
                preselectedStudent={preselectedStudent}
            />
        );
    }

    return (
        <div className="flex flex-col gap-4 min-h-full">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Fee Management</h2>
                    <p className="text-slate-500 text-sm mt-0.5">Track payments, collect dues, and view receipts.</p>
                </div>
                <button onClick={() => handleRecordPayment()}
                    className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-md transition">
                    <Plus className="w-4 h-4" />
                    Record Payment
                </button>
            </div>

            {/* Summary Cards */}
            {loading ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 animate-pulse">
                            <div className="h-3 bg-slate-200 rounded w-24 mb-3" />
                            <div className="h-7 bg-slate-200 rounded w-32" />
                        </div>
                    ))}
                </div>
            ) : summary && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Collected</p>
                        <p className="text-2xl font-bold text-emerald-600 mt-1">{fmt(summary.total_collected)}</p>
                        <p className="text-xs text-slate-400 mt-1">{summary.total_students || 0} students</p>
                    </div>
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Pending</p>
                        <p className="text-2xl font-bold text-amber-600 mt-1">{fmt(summary.total_pending)}</p>
                        <p className="text-xs text-slate-400 mt-1">{summary.partially_paid || 0} partially paid</p>
                    </div>
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Fully Paid</p>
                        <p className="text-2xl font-bold text-indigo-600 mt-1">{summary.fully_paid || 0}</p>
                        <p className="text-xs text-slate-400 mt-1">Students with no dues</p>
                    </div>
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Not Paid</p>
                        <p className="text-2xl font-bold text-red-600 mt-1">{summary.not_paid || 0}</p>
                        <p className="text-xs text-slate-400 mt-1">Students with full dues</p>
                    </div>
                </div>
            )}

            {/* Pending Fees */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-4 sm:px-4 sm:px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h3 className="font-bold text-slate-800">Pending Fees</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{filteredPending.length} student{filteredPending.length !== 1 ? 's' : ''} with pending dues</p>
                    </div>
                    <div className="relative">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input type="text" placeholder="Search student or course..." value={search} onChange={e => setSearch(e.target.value)}
                            className="pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 bg-slate-50 w-full sm:w-64" />
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full" style={{ minWidth: '800px' }}>
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-100">
                                {['Student', 'Course', 'Batch', 'Total Fees', 'Paid Fees', 'Pending Fees', 'Action'].map(h => (
                                    <th key={h} className={`text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 sm:px-6 py-3.5 ${h === 'Action' ? 'text-right' : 'text-left'}`}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={7} className="py-16 text-center text-slate-400">
                                    <div className="flex items-center justify-center gap-2">
                                        <span className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                                        Loading...
                                    </div>
                                </td></tr>
                            ) : filteredPending.length === 0 ? (
                                <tr><td colSpan={7} className="py-16 text-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                            <CheckCircle2 className="w-7 h-7" />
                                        </div>
                                        <p className="text-slate-600 font-semibold">{search ? 'No students match your search' : 'All fees are up to date!'}</p>
                                    </div>
                                </td></tr>
                            ) : filteredPending.map((s, idx) => (
                                <tr key={s.student_id} className={`border-b border-slate-50 hover:bg-indigo-50/30 transition-colors ${idx % 2 !== 0 ? 'bg-slate-50/40' : ''}`}>
                                    <td className="px-4 sm:px-6 py-4">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
                                                {s.name?.[0] || '?'}
                                            </div>
                                            <div>
                                                <p className="font-semibold text-slate-800 text-sm">{s.name}</p>
                                                <p className="text-xs text-slate-400">{s.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 sm:px-6 py-4 text-sm text-slate-600">{s.course_name}</td>
                                    <td className="px-4 sm:px-6 py-4 text-sm text-slate-600">{s.batch}</td>
                                    <td className="px-4 sm:px-6 py-4 text-sm font-medium text-slate-700">{fmt(s.total_fees)}</td>
                                    <td className="px-4 sm:px-6 py-4 text-sm text-emerald-600">{fmt(s.paid_fees)}</td>
                                    <td className="px-4 sm:px-6 py-4 text-sm font-semibold text-red-600">{fmt(s.pending_fees)}</td>
                                    <td className="px-4 sm:px-6 py-4 text-right">
                                        <button onClick={() => handleRecordPayment(s)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold transition shadow-sm">
                                            <CreditCard className="w-3.5 h-3.5" />
                                            Pay
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Recent Payments */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-4 sm:px-4 sm:px-6 py-4 border-b border-slate-100">
                    <h3 className="font-bold text-slate-800">Recent Payments</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Latest fee transactions</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full" style={{ minWidth: '600px' }}>
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-100">
                                {['Receipt No.', 'Student', 'Amount', 'Payment Date', 'Mode'].map(h => (
                                    <th key={h} className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 sm:px-6 py-3.5 text-left">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {!loading && recentPayments.length === 0 ? (
                                <tr><td colSpan={5} className="py-12 text-center text-slate-400 text-sm">No recent payments found.</td></tr>
                            ) : recentPayments.map((p, idx) => (
                                <tr key={p.receipt_no || idx} className={`border-b border-slate-50 hover:bg-indigo-50/30 transition-colors ${idx % 2 !== 0 ? 'bg-slate-50/40' : ''}`}>
                                    <td className="px-4 sm:px-6 py-4 text-sm font-mono font-semibold text-indigo-600">{p.receipt_no}</td>
                                    <td className="px-4 sm:px-6 py-4 text-sm font-medium text-slate-800">{p.student_name}</td>
                                    <td className="px-4 sm:px-6 py-4 text-sm font-semibold text-emerald-600">{fmt(p.amount)}</td>
                                    <td className="px-4 sm:px-6 py-4 text-sm text-slate-500">{p.payment_date}</td>
                                    <td className="px-4 sm:px-6 py-4">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                            p.payment_mode === 'Cash' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                            p.payment_mode === 'UPI' ? 'bg-violet-50 text-violet-700 border-violet-200' :
                                            p.payment_mode === 'Bank Transfer' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                            'bg-amber-50 text-amber-700 border-amber-200'
                                        }`}>
                                            {p.payment_mode}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default FeeManagement;
