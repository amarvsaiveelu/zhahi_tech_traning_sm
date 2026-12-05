import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const StudentAttendance = () => {
    const [attData, setAttData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAttendance = async () => {
            try {
                const res = await api.get('/student-portal/attendance');
                setAttData(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchAttendance();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading attendance history...</div>;
    if (!attData) return <div className="p-8 text-center text-slate-500">Attendance records unavailable.</div>;

    const { summary, records } = attData;

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Attendance Records & Analytics</h1>
                <p className="text-xs text-slate-500">Track your daily class presence, monthly metrics, and certificate eligibility</p>
            </div>

            {/* Metrics cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Overall Attendance</span>
                    <p className={`text-2xl font-extrabold mt-1 ${summary.percentage >= 75 ? 'text-teal-600' : 'text-rose-600'}`}>
                        {summary.percentage}%
                    </p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Total Classes</span>
                    <p className="text-2xl font-extrabold text-slate-800 mt-1">{summary.total_classes}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Present Days</span>
                    <p className="text-2xl font-extrabold text-emerald-600 mt-1">{summary.present}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Absent Days</span>
                    <p className="text-2xl font-extrabold text-rose-500 mt-1">{summary.absent}</p>
                </div>
            </div>

            {/* Attendance Log Table */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-800">Recent Attendance Log</h2>
                    <span className="text-xs text-slate-400">Total {records.length} Recorded Sessions</span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 font-semibold">
                                <th className="p-3.5 pl-5">Date</th>
                                <th className="p-3.5">Day</th>
                                <th className="p-3.5">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {records.map((r) => (
                                <tr key={r.id} className="hover:bg-slate-50/70 transition">
                                    <td className="p-3.5 pl-5 font-semibold text-slate-800">{r.date}</td>
                                    <td className="p-3.5 text-slate-600">{r.day}</td>
                                    <td className="p-3.5">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                            r.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-800' :
                                            r.status === 'LATE' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                                        }`}>
                                            {r.status}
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

export default StudentAttendance;
