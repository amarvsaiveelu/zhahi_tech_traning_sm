import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const InternAttendance = () => {
    const [attData, setAttData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [workMode, setWorkMode] = useState('Office');
    const [notes, setNotes] = useState('');
    const [msg, setMsg] = useState('');

    const fetchAttendance = async () => {
        try {
            const res = await api.get('/intern-portal/attendance');
            setAttData(res.data);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAttendance();
    }, []);

    const handleCheckIn = async () => {
        try {
            const res = await api.post('/intern-portal/attendance/check-in', { work_mode: workMode, notes });
            setMsg(res.data.message);
            fetchAttendance();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to check in');
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading attendance data...</div>;
    if (!attData) return <div className="p-8 text-center text-slate-500">Attendance records unavailable.</div>;

    const { today_punched_in, total_days_worked, present_days, records } = attData;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Internship Attendance & Working Hours</h1>
                <p className="text-xs text-slate-500">Record daily work logins, remote status, and log session durations</p>
            </div>

            {msg && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold">
                    ✅ {msg}
                </div>
            )}

            {/* Check in Card */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 uppercase tracking-wider">
                        Today's Presence
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 mt-1">
                        {today_punched_in ? 'You are Checked-In for Today' : 'Daily Punch In Required'}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Working standard: 09:30 AM to 06:30 PM</p>
                </div>

                {!today_punched_in ? (
                    <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                        <select
                            value={workMode}
                            onChange={e => setWorkMode(e.target.value)}
                            className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50"
                        >
                            <option value="Office">🏢 Office</option>
                            <option value="Remote">🏠 Remote</option>
                        </select>
                        <button
                            onClick={handleCheckIn}
                            className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition"
                        >
                            Punch In Now ⏱️
                        </button>
                    </div>
                ) : (
                    <span className="px-4 py-2 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-1.5">
                        <span>✅</span> <span>Checked In Successfully</span>
                    </span>
                )}
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Total Days</span>
                    <p className="text-2xl font-extrabold text-slate-800 mt-1">{total_days_worked}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Present Days</span>
                    <p className="text-2xl font-extrabold text-emerald-600 mt-1">{present_days}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs col-span-2 sm:col-span-1">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Punctuality Rate</span>
                    <p className="text-2xl font-extrabold text-indigo-600 mt-1">98%</p>
                </div>
            </div>

            {/* Attendance Table */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100">
                    <h2 className="text-sm font-bold text-slate-800">Attendance Log</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 font-semibold">
                                <th className="p-3.5 pl-5">Date</th>
                                <th className="p-3.5">Day</th>
                                <th className="p-3.5">Check In</th>
                                <th className="p-3.5">Check Out</th>
                                <th className="p-3.5">Mode</th>
                                <th className="p-3.5">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {records.map((r) => (
                                <tr key={r.id} className="hover:bg-slate-50/70 transition">
                                    <td className="p-3.5 pl-5 font-semibold text-slate-800">{r.date}</td>
                                    <td className="p-3.5 text-slate-600">{r.day}</td>
                                    <td className="p-3.5 text-slate-700">{r.login_time}</td>
                                    <td className="p-3.5 text-slate-700">{r.logout_time}</td>
                                    <td className="p-3.5">
                                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">
                                            {r.work_mode}
                                        </span>
                                    </td>
                                    <td className="p-3.5">
                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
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

export default InternAttendance;
