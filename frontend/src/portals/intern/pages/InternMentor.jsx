import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const InternMentor = () => {
    const [mentorData, setMentorData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchMentor = async () => {
            try {
                const res = await api.get('/intern-portal/mentor');
                setMentorData(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchMentor();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading mentor details...</div>;
    if (!mentorData) return <div className="p-8 text-center text-slate-500">Mentor data unavailable.</div>;

    const { mentor, meetings, feedback } = mentorData;

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Assigned Mentor & Guidance Channel</h1>
                <p className="text-xs text-slate-500">Direct mentorship, scheduled 1-on-1 code reviews, and evaluation advice</p>
            </div>

            {/* Mentor Card */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
                <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-100">
                    <div className="w-20 h-20 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-3xl font-extrabold shadow-md">
                        {mentor.name?.[0] || 'M'}
                    </div>
                    <div className="text-center sm:text-left">
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 uppercase tracking-wider">
                            Principal Mentor
                        </span>
                        <h2 className="text-xl font-bold text-slate-900 mt-1">{mentor.name}</h2>
                        <p className="text-xs text-slate-500">{mentor.designation} • {mentor.department}</p>
                        <p className="text-xs text-indigo-700 font-semibold mt-1">📧 {mentor.email} • 📞 {mentor.contact_number}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 text-xs text-slate-600">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                        <strong className="text-slate-800 block mb-1">Office Hours:</strong>
                        <span>{mentor.office_hours}</span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                        <strong className="text-slate-800 block mb-1">Mentor Qualifications:</strong>
                        <span>{mentor.qualification}</span>
                    </div>
                </div>
            </div>

            {/* Scheduled 1-on-1 Meetings */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-slate-900">Scheduled 1-on-1 Code Reviews</h2>
                    <span className="text-xs text-slate-400">Total {meetings.length} Scheduled</span>
                </div>
                <div className="space-y-3">
                    {meetings.map((m) => (
                        <div key={m.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100 gap-3">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        m.status === 'COMPLETED' ? 'bg-slate-200 text-slate-700' : 'bg-indigo-100 text-indigo-800'
                                    }`}>
                                        {m.status}
                                    </span>
                                    <span className="text-xs text-slate-400">Date: {m.date} at {m.time}</span>
                                </div>
                                <p className="text-xs font-bold text-slate-800">{m.agenda}</p>
                            </div>
                            {m.meeting_link && m.status !== 'COMPLETED' && (
                                <a
                                    href={m.meeting_link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold no-underline w-fit"
                                >
                                    Join Google Meet →
                                </a>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default InternMentor;
