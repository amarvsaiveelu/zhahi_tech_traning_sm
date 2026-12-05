import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const InternEvaluation = () => {
    const [evalData, setEvalData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchEval = async () => {
            try {
                const res = await api.get('/intern-portal/evaluation');
                setEvalData(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchEval();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading performance evaluation...</div>;
    if (!evalData) return <div className="p-8 text-center text-slate-500">Evaluation not found.</div>;

    const skills = [
        { label: 'Technical Competence & Code Quality', score: evalData.technical_score, max: 100 },
        { label: 'Problem-Solving & Architectural Thinking', score: evalData.problem_solving_score, max: 100 },
        { label: 'Communication & Standup Collaboration', score: evalData.communication_score, max: 100 },
        { label: 'Report Submission & Documentation Consistency', score: evalData.report_submission_score, max: 100 },
    ];

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Performance & Mentor Evaluation</h1>
                <p className="text-xs text-slate-500">Official technical competencies, project grading, and mentor recommendation scorecard</p>
            </div>

            {/* Overall Scorecard Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 rounded-3xl text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        Official Scorecard
                    </span>
                    <h2 className="text-2xl font-extrabold mt-2">Overall Performance Score</h2>
                    <p className="text-xs text-indigo-200 mt-1">Evaluated on {evalData.evaluated_at} by Technical Mentor</p>
                </div>
                <div className="text-center sm:text-right bg-white/10 p-5 rounded-2xl border border-white/10 backdrop-blur-xs">
                    <span className="text-4xl sm:text-5xl font-black text-indigo-300">{evalData.overall_score}</span>
                    <span className="text-xs text-indigo-200 block mt-1">/ 100.0 Total</span>
                </div>
            </div>

            {/* Skill Breakdown */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Competency Breakdown</h3>
                <div className="space-y-4">
                    {skills.map((s, i) => (
                        <div key={i} className="space-y-1.5">
                            <div className="flex justify-between text-xs">
                                <span className="font-semibold text-slate-700">{s.label}</span>
                                <span className="font-bold text-indigo-700">{s.score}%</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                                <div
                                    className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                                    style={{ width: `${s.score}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>

                {evalData.remarks && (
                    <div className="mt-6 pt-5 border-t border-slate-100">
                        <strong className="text-xs font-bold text-slate-700 block mb-1">Mentor Evaluation Remarks:</strong>
                        <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
                            "{evalData.remarks}"
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default InternEvaluation;
