import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const StudentBatch = () => {
    const [batch, setBatch] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchBatch = async () => {
            try {
                const res = await api.get('/student-portal/batch');
                setBatch(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchBatch();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading batch details...</div>;
    if (!batch) return <div className="p-8 text-center text-slate-500">Batch details unavailable.</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                    <div>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800">Active Batch</span>
                        <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{batch.batch_name}</h1>
                        <p className="text-xs text-slate-500">{batch.course} • Mode: {batch.mode}</p>
                    </div>
                    <div className="text-left sm:text-right">
                        <span className="text-xs text-slate-400 block">Class Timing</span>
                        <span className="text-sm font-bold text-slate-800">{batch.timing}</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Trainer Profile</span>
                        <p className="text-base font-bold text-slate-800">{batch.trainer}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{batch.trainer_email}</p>
                        <p className="text-xs text-teal-600 font-medium mt-2">Available for doubts during scheduled lab hours</p>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Classroom Capacity</span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-extrabold text-slate-800">{batch.total_enrolled}</span>
                            <span className="text-xs text-slate-400">of {batch.max_capacity} Enrolled Students</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2 mt-3 overflow-hidden">
                            <div
                                className="bg-teal-600 h-full rounded-full"
                                style={{ width: `${Math.min((batch.total_enrolled / batch.max_capacity) * 100, 100)}%` }}
                            />
                        </div>
                    </div>
                </div>

                <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
                    <div>
                        <span className="text-slate-400">Batch Start Date:</span>
                        <p className="font-semibold text-slate-800">{batch.start_date}</p>
                    </div>
                    <div>
                        <span className="text-slate-400">Expected Completion Date:</span>
                        <p className="font-semibold text-slate-800">{batch.end_date}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentBatch;
