import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const StudentAssessments = () => {
    const [assessments, setAssessments] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAssessments = async () => {
            try {
                const res = await api.get('/student-portal/assessments');
                setAssessments(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchAssessments();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading assessments...</div>;

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Assessments & Exams</h1>
                <p className="text-xs text-slate-500">Scheduled tests, score breakdowns, and academic performance feedback</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assessments.map((a) => (
                    <div key={a.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                    a.status === 'PASSED' ? 'bg-emerald-100 text-emerald-800' :
                                    a.status === 'FAILED' ? 'bg-rose-100 text-rose-800' : 'bg-purple-100 text-purple-800'
                                }`}>
                                    {a.status}
                                </span>
                                <span className="text-[11px] text-slate-400">Date: {a.date}</span>
                            </div>
                            <h3 className="text-sm font-bold text-slate-800 mb-1">{a.title}</h3>
                            <p className="text-xs text-slate-500">{a.description}</p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                            <span className="text-slate-500">Duration: <strong className="text-slate-700">{a.duration}</strong></span>
                            {a.completed ? (
                                <span className="font-extrabold text-emerald-600">
                                    Score: {a.marks_obtained}/{a.total_marks}
                                </span>
                            ) : (
                                <button className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold text-xs">
                                    Prepare Test →
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default StudentAssessments;
