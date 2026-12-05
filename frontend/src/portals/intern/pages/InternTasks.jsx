import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const statusColors = {
    ASSIGNED: 'bg-slate-100 text-slate-700',
    IN_PROGRESS: 'bg-indigo-100 text-indigo-800',
    SUBMITTED: 'bg-amber-100 text-amber-800',
    UNDER_REVIEW: 'bg-purple-100 text-purple-800',
    REVISION_REQUIRED: 'bg-rose-100 text-rose-800',
    APPROVED: 'bg-emerald-100 text-emerald-800',
    COMPLETED: 'bg-emerald-200 text-emerald-900',
};

const InternTasks = () => {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitModalId, setSubmitModalId] = useState(null);
    const [submissionLink, setSubmissionLink] = useState('');
    const [submissionNotes, setSubmissionNotes] = useState('');
    const [msg, setMsg] = useState('');

    const fetchTasks = async () => {
        try {
            const res = await api.get('/intern-portal/tasks');
            setTasks(res.data);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTasks();
    }, []);

    const handleStatusChange = async (taskId, newStatus) => {
        try {
            await api.patch(`/intern-portal/tasks/${taskId}/status`, { status: newStatus });
            fetchTasks();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to update status');
        }
    };

    const handleSubmitWork = async (e) => {
        e.preventDefault();
        try {
            await api.post(`/intern-portal/tasks/${submitModalId}/submit`, {
                submission_link: submissionLink,
                submission_notes: submissionNotes,
            });
            setMsg('Task work submitted for mentor review!');
            setSubmitModalId(null);
            setSubmissionLink('');
            setSubmissionNotes('');
            fetchTasks();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to submit task');
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading sprint tasks...</div>;

    if (submitModalId) {
        return (

                <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
                    <div className="bg-white rounded-2xl w-full p-6 shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                        <div className="shrink-0 flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                            <h2 className="text-base font-bold text-slate-900">Submit Task Work</h2>
                            <button onClick={() => setSubmitModalId(null)} className="text-slate-400 hover:text-slate-700 w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center font-bold text-sm cursor-pointer">✕</button>
                        </div>
                        <form onSubmit={handleSubmitWork} className="space-y-4 flex-1 overflow-y-auto pr-1">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Work Deliverable Link (GitHub Pull Request / Demo / Google Drive)
                                </label>
                                <input
                                    type="url"
                                    required
                                    value={submissionLink}
                                    onChange={e => setSubmissionLink(e.target.value)}
                                    placeholder="https://github.com/zhahi-intern/pull/12"
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#0B192C] focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Submission Summary &amp; Notes for Mentor
                                </label>
                                <textarea
                                    rows="3"
                                    value={submissionNotes}
                                    onChange={e => setSubmissionNotes(e.target.value)}
                                    placeholder="Highlight changes, test commands, or screenshots..."
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#0B192C] focus:bg-white"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                                <button type="button" onClick={() => setSubmitModalId(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer">Cancel</button>
                                <button type="submit" className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#0B192C] hover:bg-blue-900 cursor-pointer">Submit for Review</button>
                            </div>
                        </form>
                    </div>
                </div>

        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Sprint Task Management</h1>
                <p className="text-xs text-slate-500">Track assigned engineering tasks, transition status, and submit pull request links</p>
            </div>

            {msg && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold">
                    ✅ {msg}
                </div>
            )}

            <div className="space-y-4">
                {tasks.map((t) => (
                    <div key={t.id} className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-3 border-b border-slate-100">
                            <div>
                                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${statusColors[t.status] || 'bg-slate-100 text-slate-700'}`}>
                                        {t.status.replace('_', ' ')}
                                    </span>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        t.priority === 'HIGH' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-100 text-slate-600'
                                    }`}>
                                        {t.priority} Priority
                                    </span>
                                    {t.due_date && (
                                        <span className="text-[11px] text-slate-400">
                                            📅 Due: {t.due_date}
                                        </span>
                                    )}
                                </div>
                                <h3 className="text-base font-bold text-slate-900">{t.title}</h3>
                                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.description}</p>
                            </div>

                            {/* Status changer dropdown for intern */}
                            <div className="flex items-center gap-2 sm:self-center">
                                <label className="text-[11px] text-slate-400 font-medium">Status:</label>
                                <select
                                    value={t.status}
                                    onChange={e => handleStatusChange(t.id, e.target.value)}
                                    disabled={t.status === 'COMPLETED' || t.status === 'APPROVED'}
                                    className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                                >
                                    <option value="ASSIGNED">ASSIGNED</option>
                                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                                    <option value="SUBMITTED">SUBMITTED</option>
                                </select>
                            </div>
                        </div>

                        {/* Submission Link & Mentor remarks */}
                        <div className="mt-3 text-xs space-y-2">
                            {t.submission_link && (
                                <p className="text-slate-600">
                                    <strong className="text-slate-800">Submitted Deliverable:</strong>{' '}
                                    <a href={t.submission_link} target="_blank" rel="noreferrer" className="text-indigo-600 font-semibold hover:underline">
                                        {t.submission_link}
                                    </a>
                                </p>
                            )}
                            {t.mentor_remarks && (
                                <div className="p-3 bg-indigo-50/60 border border-indigo-100 rounded-xl text-indigo-950">
                                    <strong>Mentor Review Remarks:</strong> {t.mentor_remarks}
                                </div>
                            )}
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-[11px] text-slate-400">Assigned on: {t.created_at}</span>
                            <button
                                onClick={() => setSubmitModalId(t.id)}
                                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition"
                            >
                                {t.submission_link ? 'Update Work Submission' : 'Submit Task Deliverables →'}
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Submission Modal */}
        </div>
    );
};

export default InternTasks;
