import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const StudentTimetable = () => {
    const [timetable, setTimetable] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTimetable = async () => {
            try {
                const res = await api.get('/student-portal/timetable');
                setTimetable(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchTimetable();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading weekly schedule...</div>;

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Weekly Lecture & Lab Schedule</h1>
                <p className="text-xs text-slate-500">Live lecture timings, project sprint sessions, and room assignments</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {timetable.map((slot, index) => (
                    <div key={index} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-teal-300 transition">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-lg">
                                {slot.day}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-400">
                                📍 {slot.room}
                            </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-800 mb-2">{slot.subject}</h3>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-100">
                            <span>🕒</span>
                            <span className="font-semibold">{slot.start_time} - {slot.end_time}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default StudentTimetable;
