import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const InternshipDetails = () => {
    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDetails = async () => {
            try {
                const res = await api.get('/intern-portal/details');
                setDetails(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchDetails();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading internship details...</div>;
    if (!details) return <div className="p-8 text-center text-slate-500">Details not available.</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                    <div>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                            {details.intern_id}
                        </span>
                        <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{details.title}</h1>
                        <p className="text-xs text-slate-500">{details.department} • {details.internship_type}</p>
                    </div>
                    <div className="text-left sm:text-right">
                        <span className="text-xs text-slate-400 block">Internship Status</span>
                        <span className="text-xs font-bold px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full inline-block mt-1">
                            {details.internship_status}
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6">
                    <div className="space-y-3 text-xs text-slate-600">
                        <p><strong className="text-slate-800">Duration:</strong> {details.duration}</p>
                        <p><strong className="text-slate-800">Start Date:</strong> {details.start_date}</p>
                        <p><strong className="text-slate-800">End Date:</strong> {details.end_date}</p>
                        <p><strong className="text-slate-800">Mentor:</strong> {details.assigned_mentor}</p>
                    </div>

                    <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                        <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-wider mb-2">Key Learning Objectives</h3>
                        <ul className="space-y-1.5 text-xs text-indigo-900 list-disc list-inside">
                            {details.learning_objectives.map((obj, i) => (
                                <li key={i}>{obj}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InternshipDetails;
