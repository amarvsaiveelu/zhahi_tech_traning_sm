import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const StudentNotifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchNotifs = async () => {
        try {
            const res = await api.get('/notifications/');
            setNotifications(res.data.notifications || []);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifs();
    }, []);

    const handleMarkAll = async () => {
        try {
            await api.put('/notifications/read-all');
            fetchNotifs();
        } catch {
            // silent
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading notifications...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Notifications & Alerts</h1>
                    <p className="text-xs text-slate-500">Official academy announcements, assignment deadlines, and exam schedules</p>
                </div>
                <button
                    onClick={handleMarkAll}
                    className="text-xs font-semibold text-teal-600 hover:text-teal-800"
                >
                    Mark All Read
                </button>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs divide-y divide-slate-100 overflow-hidden">
                {notifications.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">No notifications to display</div>
                ) : (
                    notifications.map((n) => (
                        <div key={n.id} className={`p-4 sm:p-5 flex items-start gap-3.5 transition ${!n.is_read ? 'bg-teal-50/30' : ''}`}>
                            <span className="text-xl">🔔</span>
                            <div className="flex-1 min-w-0">
                                <p className={`text-sm ${n.is_read ? 'text-slate-800 font-medium' : 'text-slate-900 font-bold'}`}>{n.title}</p>
                                <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                                <span className="text-[10px] text-slate-400 mt-2 block">{new Date(n.created_at).toLocaleString()}</span>
                            </div>
                            {!n.is_read && <span className="w-2 h-2 rounded-full bg-teal-500 mt-2 flex-shrink-0" />}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default StudentNotifications;
