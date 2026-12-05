import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const InternMeetings = () => {
    const [meetings, setMeetings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchMeetings = async () => {
            try {
                const res = await api.get('/intern-portal/meetings');
                setMeetings(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchMeetings();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading meeting schedule...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Mentor Meeting Schedule</h1>
                <p className="text-xs text-slate-500">Upcoming 1-on-1 sprint reviews, technical unblocking sessions, and code critique</p>
            </div>

            <div className="space-y-4">
                {meetings.map((m) => (
                    <div key={m.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                                    {m.status}
                                </span>
                                <span className="text-xs text-slate-400">Date: {m.date} at {m.time}</span>
                            </div>
                            <h3 className="text-sm font-bold text-slate-800">{m.agenda}</h3>
                        </div>

                        {m.meeting_link && (
                            <a
                                href={m.meeting_link}
                                target="_blank"
                                rel="noreferrer"
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold no-underline w-fit"
                            >
                                Launch Meeting Link 🚀
                            </a>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default InternMeetings;
