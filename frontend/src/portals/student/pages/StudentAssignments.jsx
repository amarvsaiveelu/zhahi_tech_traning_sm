import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const StudentAssignments = () => {
    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submittingId, setSubmittingId] = useState(null);
    const [submissionLink, setSubmissionLink] = useState('');
    const [submissionText, setSubmissionText] = useState('');
    const [msg, setMsg] = useState('');

    const fetchAssignments = async () => {
        try {
            const res = await api.get('/student-portal/assignments');
            setAssignments(res.data);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAssignments();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post(`/student-portal/assignments/${submittingId}/submit`, {
                submission_link: submissionLink,
                submission_text: submissionText,
            });
            setMsg('Assignment submitted successfully!');
            setSubmittingId(null);
            setSubmissionLink('');
            setSubmissionText('');
            fetchAssignments();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to submit assignment');
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading assignments...</div>;

    if (submittingId) {
        return (

                <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
                    <div className="bg-white rounded-2xl w-full p-6 shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                        <div className="shrink-0 flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                            <h2 className="text-base font-bold text-slate-900">Submit Your Assignment</h2>
                            <button onClick={() => setSubmittingId(null)} className="text-slate-400 hover:text-slate-700 w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center font-bold text-sm cursor-pointer">✕</button>
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-4 flex-1 overflow-y-auto pr-1">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Project Repository or Hosted Link (GitHub / Vercel)
                                </label>
                                <input
                                    type="url"
                                    required
                                    value={submissionLink}
                                    onChange={e => setSubmissionLink(e.target.value)}
                                    placeholder="https://github.com/your-username/repo"
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#0B192C] focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Notes / Implementation Highlights
                                </label>
                                <textarea
                                    rows="3"
                                    value={submissionText}
                                    onChange={e => setSubmissionText(e.target.value)}
                                    placeholder="Describe any challenges faced or setup instructions..."
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#0B192C] focus:bg-white"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setSubmittingId(null)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#0B192C] hover:bg-blue-900 shadow-sm cursor-pointer"
                                >
                                    Confirm Submission
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Assignments & Practical Exercises</h1>
                    <p className="text-xs text-slate-500">Submit homework tasks, project code repositories, and view trainer feedback</p>
                </div>
            </div>

            {msg && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold">
                    ✅ {msg}
                </div>
            )}

            <div className="space-y-4">
                {assignments.map((a) => (
                    <div key={a.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-3 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        a.status === 'GRADED' ? 'bg-emerald-100 text-emerald-800' :
                                        a.is_submitted ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'
                                    }`}>
                                        {a.status}
                                    </span>
                                    <span className="text-[11px] text-slate-400">Due: {a.due_date}</span>
                                </div>
                                <h3 className="text-base font-bold text-slate-800">{a.title}</h3>
                                <p className="text-xs text-slate-600 mt-1">{a.description}</p>
                            </div>

                            <div className="text-right">
                                <span className="text-xs font-bold text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                                    Max: {a.max_marks} Marks
                                </span>
                                {a.marks_obtained !== null && (
                                    <p className="text-xs font-extrabold text-emerald-600 mt-1">
                                        Scored: {a.marks_obtained}/{a.max_marks}
                                    </p>
                                )}
                            </div>
                        </div>

                        {a.feedback && (
                            <div className="mt-3 p-3 bg-teal-50/50 border border-teal-100 rounded-xl text-xs text-teal-900">
                                <strong>Trainer Feedback:</strong> {a.feedback}
                            </div>
                        )}

                        <div className="mt-4 flex items-center justify-between">
                            {a.submission_link ? (
                                <a
                                    href={a.submission_link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs font-semibold text-teal-600 hover:underline"
                                >
                                    🔗 View Submitted Link
                                </a>
                            ) : (
                                <span className="text-xs text-slate-400">Not yet submitted</span>
                            )}

                            <button
                                onClick={() => setSubmittingId(a.id)}
                                className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold transition"
                            >
                                {a.is_submitted ? 'Resubmit Work' : 'Submit Assignment →'}
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Submission Modal */}
        </div>
    );
};

export default StudentAssignments;
