import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const InternWeeklyReports = () => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        week_number: 1,
        summary: '',
        completed_tasks: '',
        pending_tasks: '',
        progress: 75,
        learning_outcomes: '',
    });
    const [msg, setMsg] = useState('');

    const fetchReports = async () => {
        try {
            const res = await api.get('/intern-portal/weekly-reports');
            setReports(res.data);
            if (res.data.length > 0) {
                setFormData(prev => ({ ...prev, week_number: res.data.length + 1 }));
            }
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, []);

    const handleCreateWeekly = async (e) => {
        e.preventDefault();
        try {
            await api.post('/intern-portal/weekly-reports', formData);
            setMsg('Weekly progress summary submitted successfully!');
            setModalOpen(false);
            setFormData({ week_number: reports.length + 2, summary: '', completed_tasks: '', pending_tasks: '', progress: 80, learning_outcomes: '' });
            fetchReports();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to submit weekly report');
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading weekly reports...</div>;

    if (modalOpen) {
        return (

                <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
                    <div className="bg-white rounded-2xl w-full p-6 shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                        <div className="shrink-0 flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                            <h2 className="text-base font-bold text-slate-900">Submit Weekly Report</h2>
                            <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700 w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center font-bold text-sm cursor-pointer">✕</button>
                        </div>
                        <form onSubmit={handleCreateWeekly} className="space-y-3.5 text-xs flex-1 overflow-y-auto pr-1">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Week Number</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="52"
                                        required
                                        value={formData.week_number}
                                        onChange={e => setFormData({ ...formData, week_number: parseInt(e.target.value) })}
                                        className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Estimated Progress (%)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        required
                                        value={formData.progress}
                                        onChange={e => setFormData({ ...formData, progress: parseFloat(e.target.value) })}
                                        className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Weekly Summary</label>
                                <textarea
                                    rows="3"
                                    required
                                    value={formData.summary}
                                    onChange={e => setFormData({ ...formData, summary: e.target.value })}
                                    placeholder="High level overview of work completed this week..."
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Tasks Completed</label>
                                <input
                                    type="text"
                                    value={formData.completed_tasks}
                                    onChange={e => setFormData({ ...formData, completed_tasks: e.target.value })}
                                    placeholder="List finished features or PRs"
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Pending Backlog</label>
                                <input
                                    type="text"
                                    value={formData.pending_tasks}
                                    onChange={e => setFormData({ ...formData, pending_tasks: e.target.value })}
                                    placeholder="Tasks deferred to next sprint"
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Key Learning Outcomes</label>
                                <textarea
                                    rows="2"
                                    value={formData.learning_outcomes}
                                    onChange={e => setFormData({ ...formData, learning_outcomes: e.target.value })}
                                    placeholder="What new concepts, tools, or best practices did you learn?"
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer">Cancel</button>
                                <button type="submit" className="px-4 py-2 rounded-xl text-white font-bold bg-[#0B192C] hover:bg-blue-900 cursor-pointer">Submit Weekly Summary</button>
                            </div>
                        </form>
                    </div>
                </div>

        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Weekly Progress Summaries</h1>
                    <p className="text-xs text-slate-500">Cumulative sprint reviews, tasks completed, and mentor feedback tracking</p>
                </div>
                <button
                    onClick={() => setModalOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition"
                >
                    + Submit Weekly Summary
                </button>
            </div>

            {msg && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold">
                    ✅ {msg}
                </div>
            )}

            <div className="space-y-4">
                {reports.map((r) => (
                    <div key={r.id} className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                            <span className="text-sm font-bold text-slate-900">📊 Week {r.week_number} Report</span>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                                    Progress: {r.progress}%
                                </span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    r.status === 'REVIEWED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                    {r.status}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2.5 text-xs text-slate-600">
                            <div>
                                <strong className="text-slate-800 block mb-0.5">Sprint Summary:</strong>
                                <p className="leading-relaxed">{r.summary}</p>
                            </div>
                            <div>
                                <strong className="text-slate-800 block mb-0.5">Tasks Finished:</strong>
                                <p className="text-emerald-700 font-medium">{r.completed_tasks}</p>
                            </div>
                            {r.pending_tasks && (
                                <div>
                                    <strong className="text-slate-800 block mb-0.5">Backlog Tasks Carried Over:</strong>
                                    <p className="text-slate-500">{r.pending_tasks}</p>
                                </div>
                            )}
                            {r.learning_outcomes && (
                                <div>
                                    <strong className="text-slate-800 block mb-0.5">Key Learning Takeaways:</strong>
                                    <p className="text-indigo-900 bg-indigo-50/50 p-2.5 rounded-xl border border-indigo-100">{r.learning_outcomes}</p>
                                </div>
                            )}
                            {r.mentor_feedback && (
                                <div className="mt-3 p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-950">
                                    <strong>Mentor Feedback:</strong> {r.mentor_feedback}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Modal */}
        </div>
    );
};

export default InternWeeklyReports;
