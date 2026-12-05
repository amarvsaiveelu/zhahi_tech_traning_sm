import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

/* ─── Add / Edit Batch Modal ─────────────────────────────── */
const BatchModal = ({ open, onClose, onSuccess, editBatch }) => {
    const emptyForm = { name: '', course_id: '', staff_id: '', start_date: '', end_date: '', max_students: 30 };
    const [form, setForm] = useState(emptyForm);
    const [courses, setCourses] = useState([]);
    const [staffList, setStaffList] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) return;
        const load = async () => {
            try {
                const [cRes, sRes] = await Promise.all([api.get('/courses/'), api.get('/staff/')]);
                setCourses(cRes.data);
                setStaffList(sRes.data);
            } catch { /* silent */ }
        };
        load();
        if (editBatch) {
            setForm({
                name: editBatch.name || '',
                course_id: editBatch.course_id || '',
                staff_id: editBatch.staff_id || '',
                start_date: editBatch.start_date || '',
                end_date: editBatch.end_date || '',
                max_students: editBatch.max_students || 30,
            });
        } else {
            setForm(emptyForm);
        }
        setError('');
    }, [open, editBatch]);

    const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async e => {
        e.preventDefault();
        setLoading(true); setError('');
        try {
            const payload = { ...form, course_id: parseInt(form.course_id), max_students: parseInt(form.max_students) };
            if (!payload.staff_id) delete payload.staff_id;
            if (editBatch) await api.put(`/batches/${editBatch.id}`, payload);
            else await api.post('/batches/', payload);
            onSuccess();
        } catch (err) {
            const d = err.response?.data?.detail;
            setError(typeof d === 'string' ? d : 'Failed to save batch.');
        } finally { setLoading(false); }
    };

    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-lg max-h-[95vh] sm:max-h-[90vh] flex flex-col overflow-hidden mx-auto">
                <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 shrink-0">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">{editBatch ? 'Edit Batch' : 'Create New Batch'}</h2>
                        <p className="text-slate-400 text-xs mt-0.5">Fill in batch details and assign a trainer</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition">✕</button>
                </div>
                <form id="batch-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
                    {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">⚠️ {error}</div>}
                    <div className="grid grid-cols-1 gap-4">
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Batch Name <span className="text-red-400">*</span></label>
                            <input name="name" value={form.name} onChange={handleChange} required placeholder="e.g. Batch A – July 2025"
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition" />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Course <span className="text-red-400">*</span></label>
                            <select name="course_id" value={form.course_id} onChange={handleChange} required
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition">
                                <option value="">Select a course</option>
                                {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Assigned Trainer</label>
                            <select name="staff_id" value={form.staff_id} onChange={handleChange}
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition">
                                <option value="">Unassigned</option>
                                {staffList.map(s => (
                                    <option key={s.id} value={s.id}>
                                        {s.user?.first_name} {s.user?.last_name} — {s.designation}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Start Date <span className="text-red-400">*</span></label>
                                <input type="date" name="start_date" value={form.start_date} onChange={handleChange} required
                                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition" />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">End Date <span className="text-red-400">*</span></label>
                                <input type="date" name="end_date" value={form.end_date} onChange={handleChange} required
                                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition" />
                            </div>
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Max Students</label>
                            <input type="number" name="max_students" value={form.max_students} onChange={handleChange} min="1" max="200"
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition" />
                        </div>
                    </div>
                </form>
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition min-h-[44px]">Cancel</button>
                    <button type="submit" form="batch-form" disabled={loading}
                        className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 flex items-center justify-center gap-2 min-h-[44px]">
                        {loading ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</> : (editBatch ? '✏️ Update Batch' : '🗂️ Create Batch')}
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ─── Enroll Students Modal ──────────────────────────────── */
const EnrollModal = ({ open, onClose, batch, enrolledIds, onSuccess }) => {
    const [students, setStudents] = useState([]);
    const [selected, setSelected] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!open) return;
        setLoading(true);
        api.get('/students/').then(res => {
            setStudents(res.data);
            setSelected(enrolledIds || []);
        }).catch(() => {}).finally(() => setLoading(false));
        setSearch('');
    }, [open, enrolledIds]);

    const toggle = (id) => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

    const handleSubmit = async () => {
        setSubmitting(true);
        try {
            await api.post(`/batches/${batch.id}/enroll`, { student_ids: selected });
            onSuccess();
        } catch (err) {
            console.error(err);
        } finally { setSubmitting(false); }
    };

    const filtered = students.filter(s =>
        s.enrollment_number?.toLowerCase().includes(search.toLowerCase()) ||
        s.user?.first_name?.toLowerCase().includes(search.toLowerCase()) ||
        s.user?.last_name?.toLowerCase().includes(search.toLowerCase())
    );

    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-lg max-h-[95vh] sm:max-h-[90vh] flex flex-col overflow-hidden mx-auto">
                <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 shrink-0">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">Enroll Students</h2>
                        <p className="text-slate-400 text-xs mt-0.5">Batch: <span className="text-indigo-600 font-semibold">{batch?.name}</span></p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400">✕</button>
                </div>
                <div className="px-4 sm:px-6 pt-4 pb-2 shrink-0">
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search students..."
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50" />
                </div>
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-2 space-y-2">
                    {loading ? (
                        <div className="text-center py-8 text-slate-400">Loading students...</div>
                    ) : filtered.length === 0 ? (
                        <div className="text-center py-8 text-slate-400">No students found</div>
                    ) : filtered.map(s => {
                        const isChecked = selected.includes(s.id);
                        const name = `${s.user?.first_name || ''} ${s.user?.last_name || ''}`.trim() || 'Unknown';
                        return (
                            <label key={s.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${isChecked ? 'bg-indigo-50 border-indigo-200' : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'}`}>
                                <input type="checkbox" checked={isChecked} onChange={() => toggle(s.id)} className="w-4 h-4 accent-indigo-600 rounded" />
                                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                                    {name[0]}
                                </div>
                                <div className="flex-1">
                                    <p className="font-semibold text-slate-800 text-sm">{name}</p>
                                    <p className="text-xs text-slate-400">{s.enrollment_number}</p>
                                </div>
                                {isChecked && <span className="text-indigo-500 text-xs font-semibold">✓ Selected</span>}
                            </label>
                        );
                    })}
                </div>
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                    <span className="text-sm text-slate-500 text-center sm:text-left">{selected.length} student{selected.length !== 1 ? 's' : ''} selected</span>
                    <div className="flex flex-col-reverse sm:flex-row gap-2">
                        <button onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition min-h-[44px]">Cancel</button>
                        <button onClick={handleSubmit} disabled={submitting}
                            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 min-h-[44px] flex items-center justify-center">
                            {submitting ? 'Saving...' : '✅ Save Enrollment'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

/* ─── Daily Report Panel ─────────────────────────────────── */
const DailyReportPanel = ({ batch, isAdmin }) => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [topics, setTopics] = useState('');
    const [reportDate, setReportDate] = useState(() => new Date().toISOString().split('T')[0]);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);

    const fetchReports = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/batches/daily-reports', { params: { batch_id: batch.id } });
            setReports(res.data);
        } catch { /* silent */ }
        finally { setLoading(false); }
    }, [batch.id]);

    useEffect(() => { fetchReports(); }, [fetchReports]);

    const handleSubmit = async e => {
        e.preventDefault();
        setSubmitting(true); setError(''); setSuccess('');
        try {
            await api.post(`/batches/${batch.id}/daily-report`, {
                topics_covered: topics,
                date: reportDate,
            });
            setTopics('');
            setSuccess('Report submitted!');
            fetchReports();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to submit report');
        } finally { setSubmitting(false); }
    };

    return (
        <div className="mt-3 pt-3 border-t border-slate-100">
            <button
                onClick={() => setShowForm(!showForm)}
                className="w-full flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-indigo-600 transition py-1"
            >
                <span>📝 Daily Topic Reports ({reports.length})</span>
                <span>{showForm ? '▾' : '▸'}</span>
            </button>
            {showForm && (
                <div className="mt-2 space-y-2">
                    {/* Submit form */}
                    <form onSubmit={handleSubmit} className="flex gap-2">
                        <input
                            type="date"
                            value={reportDate}
                            onChange={e => setReportDate(e.target.value)}
                            className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-slate-50 flex-shrink-0"
                        />
                        <input
                            value={topics}
                            onChange={e => setTopics(e.target.value)}
                            placeholder="Topics covered today..."
                            className="flex-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            required
                        />
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition disabled:opacity-50 flex-shrink-0"
                        >
                            {submitting ? '...' : 'Add'}
                        </button>
                    </form>
                    {success && <p className="text-xs text-emerald-600 font-medium">{success}</p>}
                    {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

                    {/* Reports list */}
                    {loading ? (
                        <p className="text-xs text-slate-400 py-2">Loading...</p>
                    ) : reports.length === 0 ? (
                        <p className="text-xs text-slate-400 py-2">No reports yet.</p>
                    ) : (
                        <div className="max-h-48 overflow-y-auto space-y-1.5">
                            {reports.map(r => (
                                <div key={r.id} className="bg-slate-50 rounded-lg px-2.5 py-2 text-xs">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="font-semibold text-slate-700">{r.date}</span>
                                        {isAdmin && <span className="text-slate-400">{r.staff_name}</span>}
                                    </div>
                                    <p className="text-slate-600">{r.topics_covered}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

/* ─── Main Batch List Page ───────────────────────────────── */
const BatchList = () => {
    const { user } = useAuth();
    const isAdmin = user?.role?.name === 'SuperAdmin' || user?.role?.name === 'Admin' || user?.role?.permissions?.includes('*');
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editBatch, setEditBatch] = useState(null);
    const [enrollBatch, setEnrollBatch] = useState(null);
    const [enrolledIds, setEnrolledIds] = useState([]);
    const [showStudents, setShowStudents] = useState({});

    const fetchBatches = useCallback(async () => {
        setLoading(true);
        try { const res = await api.get('/batches/'); setBatches(res.data); }
        catch (err) { console.error(err); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchBatches(); }, [fetchBatches]);

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete batch "${name}"?`)) return;
        await api.delete(`/batches/${id}`);
        fetchBatches();
    };

    const openEnroll = async (batch) => {
        setEnrollBatch(batch);
        try {
            const res = await api.get(`/batches/${batch.id}/students`);
            setEnrolledIds(res.data.map(s => s.id));
        } catch { setEnrolledIds([]); }
    };

    const getProgress = (b) => {
        const start = new Date(b.start_date);
        const end = new Date(b.end_date);
        const now = new Date();
        const total = end - start;
        const done = now - start;
        if (done <= 0) return 0;
        if (done >= total) return 100;
        return Math.round((done / total) * 100);
    };

    const toggleStudents = (id) => setShowStudents(prev => ({ ...prev, [id]: !prev[id] }));

    const totalStudents = batches.reduce((a, b) => a + (b.student_count || 0), 0);

    return (
        <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Batch Management</h2>
                    <p className="text-slate-500 text-sm mt-0.5">
                        {isAdmin ? 'Create and manage training batches' : 'Your assigned training batches'}
                    </p>
                </div>
                {isAdmin && (
                    <button onClick={() => { setEditBatch(null); setModalOpen(true); }}
                        className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-md shadow-violet-200 transition hover:scale-105">
                        + Create Batch
                    </button>
                )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                {[
                    { label: 'Total Batches', value: batches.length, color: 'violet', icon: '🗂️' },
                    { label: 'Active', value: batches.filter(b => b.is_active).length, color: 'emerald', icon: '✅' },
                    { label: 'Total Students', value: totalStudents, color: 'indigo', icon: '👥' },
                    { label: 'Total Capacity', value: batches.reduce((a, b) => a + (b.max_students || 0), 0), color: 'slate', icon: '📋' },
                ].map(stat => (
                    <div key={stat.label} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">{stat.icon}</span>
                            <div>
                                <p className="text-2xl font-bold text-slate-800">{stat.value}</p>
                                <p className="text-xs text-slate-500">{stat.label}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Batch Cards */}
            {loading ? (
                <div className="flex justify-center py-20 text-slate-400">Loading batches...</div>
            ) : batches.length === 0 ? (
                <div className="flex flex-col items-center py-20 gap-4 bg-white rounded-2xl border border-slate-100">
                    <span className="text-6xl">🗂️</span>
                    <p className="text-xl font-semibold text-slate-700">No batches yet</p>
                    {isAdmin && <p className="text-slate-400 text-sm">Click "Create Batch" to add your first training batch.</p>}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {batches.map(batch => {
                        const progress = getProgress(batch);
                        const studentsExpanded = showStudents[batch.id];
                        const students = batch.students || [];
                        return (
                            <div key={batch.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 hover:shadow-md transition-shadow group">
                                {/* Top row */}
                                <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-xl">🗂️</div>
                                        <div>
                                            <h3 className="font-bold text-slate-800 text-sm leading-tight">{batch.name}</h3>
                                            <p className="text-xs text-slate-400">{batch.course?.name}</p>
                                        </div>
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${batch.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                        {batch.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </div>

                                {/* Trainer */}
                                {batch.trainer && (
                                    <div className="text-xs text-slate-500 mb-2">
                                        👨‍🏫 <span className="font-medium text-slate-700">{batch.trainer}</span>
                                    </div>
                                )}

                                {/* Dates */}
                                <div className="flex gap-3 text-xs text-slate-500 mb-3">
                                    <span>📅 {batch.start_date}</span>
                                    <span>→</span>
                                    <span>{batch.end_date}</span>
                                </div>

                                {/* Progress bar */}
                                <div className="mb-3">
                                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                                        <span>Progress</span>
                                        <span>{progress}%</span>
                                    </div>
                                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
                                    </div>
                                </div>

                                {/* Enrolled Students */}
                                <div className="mb-3">
                                    <button
                                        onClick={() => toggleStudents(batch.id)}
                                        className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition"
                                    >
                                        <span>👥 {batch.student_count || 0} enrolled</span>
                                        <span>{studentsExpanded ? '▾' : '▸'}</span>
                                    </button>
                                    {studentsExpanded && (
                                        <div className="mt-2 bg-slate-50 rounded-xl p-2.5 max-h-40 overflow-y-auto">
                                            {students.length === 0 ? (
                                                <p className="text-xs text-slate-400 py-1">No students enrolled yet.</p>
                                            ) : (
                                                students.map(s => (
                                                    <div key={s.id} className="flex items-center gap-2 py-1">
                                                        <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px]">
                                                            {(s.name || '?')[0]}
                                                        </div>
                                                        <span className="text-xs text-slate-700">{s.name}</span>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Capacity */}
                                <div className="text-xs text-slate-500 mb-4">
                                    📋 Capacity: <strong className="text-slate-700">{batch.max_students}</strong> max
                                </div>

                                {/* Daily Report Panel */}
                                <DailyReportPanel batch={batch} isAdmin={isAdmin} />

                                {/* Action buttons */}
                                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 mt-3">
                                    <button
                                        onClick={() => openEnroll(batch)}
                                        className="flex-1 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition"
                                    >
                                        👥 Enroll
                                    </button>
                                    {isAdmin && (
                                        <>
                                            <button
                                                onClick={() => { setEditBatch(batch); setModalOpen(true); }}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition"
                                                title="Edit"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => handleDelete(batch.id, batch.name)}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                                                title="Delete"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modals */}
            <BatchModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                editBatch={editBatch}
                onSuccess={() => { setModalOpen(false); fetchBatches(); }}
            />
            {enrollBatch && (
                <EnrollModal
                    open={!!enrollBatch}
                    batch={enrollBatch}
                    enrolledIds={enrolledIds}
                    onClose={() => setEnrollBatch(null)}
                    onSuccess={() => { setEnrollBatch(null); fetchBatches(); }}
                />
            )}
        </div>
    );
};

export default BatchList;
