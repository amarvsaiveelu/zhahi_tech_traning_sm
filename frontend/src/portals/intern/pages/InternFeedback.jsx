import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const InternFeedback = () => {
    const [feedbacks, setFeedbacks] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFeedback = async () => {
            try {
                const res = await api.get('/intern-portal/feedback');
                setFeedbacks(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchFeedback();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading mentor feedback...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Continuous Mentor Feedback Feed</h1>
                <p className="text-xs text-slate-500">Regular comments from daily standups, code review comments, and sprint milestone notes</p>
            </div>

            <div className="space-y-4">
                {feedbacks.map((f, i) => (
                    <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                            <span className="text-xs font-bold text-indigo-900">{f.title}</span>
                            <span className="text-[11px] text-slate-400">{f.date}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{f.feedback}</p>
                        <p className="text-[10px] text-slate-400 mt-2">— By {f.author}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default InternFeedback;
