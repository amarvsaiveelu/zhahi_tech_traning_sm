import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { 
    Clock, 
    Settings, 
    CheckCircle2, 
    XCircle, 
    AlertCircle, 
    LogIn, 
    LogOut, 
    Ban, 
    X, 
    ClipboardList 
} from 'lucide-react';

const STATUS_STYLES = {
    Present: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Absent: 'bg-red-100 text-red-800 border-red-200',
    Late: 'bg-amber-100 text-amber-800 border-amber-200',
    'Half-Day': 'bg-indigo-100 text-indigo-800 border-indigo-200',
    '': 'bg-slate-50 text-slate-400 border-slate-200',
};

const STATUS_DOTS = {
    Present: 'bg-emerald-500',
    Absent: 'bg-red-500',
    Late: 'bg-amber-500',
    'Half-Day': 'bg-indigo-500',
};

/* ─── 12-Hour AM/PM Time Picker ──────────────────── */
const TimePicker12 = ({ value, onChange }) => {
    // value is "HH:MM" 24h string. Convert to 12h display.
    const to12 = (v) => {
        if (!v) return { hour: '09', minute: '00', period: 'AM' };
        const [h, m] = v.split(':').map(Number);
        const period = h >= 12 ? 'PM' : 'AM';
        const hr12 = h % 12 || 12;
        return { hour: String(hr12).padStart(2, '0'), minute: String(m).padStart(2, '0'), period };
    };

    const to24 = (hr12, min, period) => {
        let h = parseInt(hr12, 10);
        if (period === 'AM' && h === 12) h = 0;
        else if (period === 'PM' && h !== 12) h += 12;
        return `${String(h).padStart(2, '0')}:${min}`;
    };

    const { hour, minute, period } = to12(value);

    const set = (field, val) => {
        const next = { hour, minute, period, [field]: val };
        onChange(to24(next.hour, next.minute, next.period));
    };

    return (
        <div className="flex items-center gap-1">
            <select value={hour} onChange={e => set('hour', e.target.value)}
                className="border border-slate-200 rounded-lg px-2 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 w-16">
                {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(h => (
                    <option key={h} value={h}>{h}</option>
                ))}
            </select>
            <span className="text-slate-400 font-bold">:</span>
            <select value={minute} onChange={e => set('minute', e.target.value)}
                className="border border-slate-200 rounded-lg px-2 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 w-16">
                {['00','05','10','15','20','25','30','35','40','45','50','55'].map(m => (
                    <option key={m} value={m}>{m}</option>
                ))}
            </select>
            <select value={period} onChange={e => set('period', e.target.value)}
                className="border border-slate-200 rounded-lg px-2 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 w-18">
                <option value="AM">AM</option>
                <option value="PM">PM</option>
            </select>
        </div>
    );
};

/* ─── Preferences Modal ─────────────────────────── */
const PreferencesModal = ({ open, staffList, onClose, onSuccess }) => {
    const [prefs, setPrefs] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    useEffect(() => {
        if (open && staffList.length > 0) {
            const initial = {};
            staffList.forEach(s => {
                initial[s.id] = {
                    preferred_login_time: s.preferred_login_time || '09:00',
                    preferred_logout_time: s.preferred_logout_time || '17:00',
                };
            });
            setPrefs(initial);
            setError('');
            setSuccessMsg('');
        }
    }, [open, staffList]);

    const handleChange = (staffId, field, value) => {
        setPrefs(prev => ({
            ...prev,
            [staffId]: { ...prev[staffId], [field]: value },
        }));
    };

    const handleSave = async () => {
        setLoading(true);
        setError('');
        setSuccessMsg('');
        try {
            const promises = Object.entries(prefs).map(([staff_id, p]) =>
                api.post('/staff-attendance/preferences', {
                    staff_id: staff_id,
                    preferred_login_time: p.preferred_login_time,
                    preferred_logout_time: p.preferred_logout_time,
                })
            );
            await Promise.all(promises);
            setSuccessMsg('Preferences saved successfully!');
            setTimeout(() => { setSuccessMsg(''); onSuccess(); }, 1500);
        } catch (err) {
            const d = err.response?.data?.detail;
            setError(typeof d === 'string' ? d : 'Failed to save preferences.');
        } finally {
            setLoading(false);
        }
    };

    if (!open) return null;
    return (
        <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                            <Clock className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#0B192C]">Attendance Preferences</h2>
                            <p className="text-slate-500 text-xs mt-0.5">Set preferred login & logout times per staff member</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="overflow-y-auto flex-1 px-6 py-5">
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-4 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                    {successMsg && (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700 mb-4 flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{successMsg}</span>
                        </div>
                    )}
                    <div className="overflow-x-auto">
                    <table className="w-full" style={{ minWidth: '500px' }}>
                        <thead>
                            <tr className="border-b border-slate-200">
                                <th className="text-xs font-semibold text-slate-500 uppercase tracking-wider text-left px-3 py-3">Staff Member</th>
                                <th className="text-xs font-semibold text-slate-500 uppercase tracking-wider text-left px-3 py-3">Preferred Login</th>
                                <th className="text-xs font-semibold text-slate-500 uppercase tracking-wider text-left px-3 py-3">Preferred Logout</th>
                            </tr>
                        </thead>
                        <tbody>
                            {staffList.map((s, idx) => {
                                const name = `${s.user?.first_name || ''} ${s.user?.last_name || ''}`.trim() || s.employee_id;
                                const p = prefs[s.id] || { preferred_login_time: '09:00', preferred_logout_time: '17:00' };
                                return (
                                    <tr key={s.id ? `${s.id}-${idx}` : idx} className={`border-b border-slate-50 ${idx % 2 !== 0 ? 'bg-slate-50/40' : ''}`}>
                                        <td className="px-3 py-3">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
                                                    {name[0] || '?'}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-slate-800 text-sm">{name}</p>
                                                    <p className="text-xs text-slate-400">{s.employee_id}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3">
                                            <TimePicker12
                                                value={p.preferred_login_time}
                                                onChange={val => handleChange(s.id, 'preferred_login_time', val)}
                                            />
                                        </td>
                                        <td className="px-3 py-3">
                                            <TimePicker12
                                                value={p.preferred_logout_time}
                                                onChange={val => handleChange(s.id, 'preferred_logout_time', val)}
                                            />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    </div>
                </div>
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition min-h-[44px]">Cancel</button>
                    <button onClick={handleSave} disabled={loading}
                        className="px-6 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 min-h-[44px] flex items-center justify-center">
                        {loading ? 'Saving...' : 'Save Preferences'}
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ─── Staff Attendance Page ──────────────────────── */
const StaffAttendance = () => {
    const { user } = useAuth();
    const isAdmin = user?.role?.name === 'SuperAdmin' || user?.role?.name === 'Admin'
        || (user?.role?.permissions || []).includes('*');
    const [attendance, setAttendance] = useState([]);
    const [staffList, setStaffList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState({});
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState('success');
    const [prefsOpen, setPrefsOpen] = useState(false);

    const fetchAttendance = useCallback(async () => {
        try {
            const res = await api.get('/staff-attendance/today');
            setAttendance(res.data);
        } catch (err) {
            console.error('Failed to load attendance', err);
        }
    }, []);

    const fetchStaff = useCallback(async () => {
        try {
            const res = await api.get('/staff/');
            setStaffList(res.data);
        } catch (err) {
            console.error('Failed to load staff', err);
        }
    }, []);

    useEffect(() => {
        const init = async () => {
            setLoading(true);
            await Promise.all([fetchAttendance(), fetchStaff()]);
            setLoading(false);
        };
        init();
    }, [fetchAttendance, fetchStaff]);

    const showMessage = (text, type = 'success') => {
        setMessage(text);
        setMessageType(type);
        setTimeout(() => setMessage(''), 3000);
    };

    const handleCheckIn = async (staffId) => {
        setActionLoading(prev => ({ ...prev, [staffId]: 'checkin' }));
        try {
            await api.post('/staff-attendance/check-in', { staff_id: staffId });
            showMessage('Check-in recorded!');
            await fetchAttendance();
        } catch (err) {
            const d = err.response?.data?.detail;
            showMessage(typeof d === 'string' ? d : 'Check-in failed.', 'error');
        } finally {
            setActionLoading(prev => ({ ...prev, [staffId]: '' }));
        }
    };

    const handleCheckOut = async (staffId) => {
        setActionLoading(prev => ({ ...prev, [staffId]: 'checkout' }));
        try {
            await api.post('/staff-attendance/check-out', { staff_id: staffId });
            showMessage('Check-out recorded!');
            await fetchAttendance();
        } catch (err) {
            const d = err.response?.data?.detail;
            showMessage(typeof d === 'string' ? d : 'Check-out failed.', 'error');
        } finally {
            setActionLoading(prev => ({ ...prev, [staffId]: '' }));
        }
    };

    const formatTime = (t) => {
        if (!t) return '—';
        try {
            const [h, m] = t.split(':');
            const hr = parseInt(h);
            const ampm = hr >= 12 ? 'PM' : 'AM';
            const hr12 = hr % 12 || 12;
            return `${hr12}:${m} ${ampm}`;
        } catch {
            return t;
        }
    };

    const statusCounts = {
        Present: attendance.filter(a => a.status === 'Present').length,
        Late: attendance.filter(a => a.status === 'Late').length,
        HalfDay: attendance.filter(a => a.status === 'Half-Day').length,
        Absent: attendance.filter(a => a.status === 'Absent').length,
        NoRecord: staffList.length - attendance.length,
    };

    const today = new Date().toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });

    if (prefsOpen) {
        return (
            <PreferencesModal
                open={prefsOpen}
                staffList={staffList}
                onClose={() => setPrefsOpen(false)}
                onSuccess={() => setPrefsOpen(false)}
            />
        );
    }

    return (
        <div className="flex flex-col gap-5 min-h-full">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-800">{isAdmin ? 'Staff Attendance' : 'My Attendance'}</h2>
                    <p className="text-slate-500 text-sm mt-0.5">{today} · {isAdmin ? "Today's overview" : 'Your check-in & check-out'}</p>
                </div>
                <div className="flex items-center gap-3">
                    {message && (
                        <span className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${messageType === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                            {message}
                        </span>
                    )}
                    {isAdmin && (
                        <button onClick={() => setPrefsOpen(true)}
                            className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-md transition">
                            <Settings className="w-4 h-4" />
                            Preferences
                        </button>
                    )}
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                    { label: 'Present', value: statusCounts.Present, color: 'emerald' },
                    { label: 'Late', value: statusCounts.Late, color: 'amber' },
                    { label: 'Half-Day', value: statusCounts.HalfDay, color: 'indigo' },
                    { label: 'Absent', value: statusCounts.Absent, color: 'red' },
                    { label: 'No Record', value: statusCounts.NoRecord, color: 'slate' },
                ].map(card => (
                    <div key={card.label} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{card.label}</p>
                        <p className={`text-2xl font-bold mt-1 text-${card.color}-600`}>{card.value}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{isAdmin ? `of ${staffList.length} staff` : 'You'}</p>
                    </div>
                ))}
            </div>

            {/* Attendance Grid */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full" style={{ minWidth: '700px' }}>
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-100">
                                {['Staff Member', 'Status', 'Login Time', 'Logout Time', 'Minutes Late', 'Actions'].map(h => (
                                    <th key={h} className={`text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 sm:px-6 py-4 ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={6} className="py-16 text-center text-slate-400">
                                    <div className="flex items-center justify-center gap-2">
                                        <span className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                                        Loading attendance...
                                    </div>
                                </td></tr>
                            ) : attendance.length === 0 ? (
                                <tr><td colSpan={6} className="py-16 text-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                                            <ClipboardList className="w-8 h-8" />
                                        </div>
                                        <p className="text-slate-600 font-semibold">No attendance records today</p>
                                        <p className="text-slate-400 text-sm">Staff can check in using the buttons below once records appear.</p>
                                    </div>
                                </td></tr>
                            ) : attendance.map((a, idx) => {
                                const isLoading = actionLoading[a.staff_id];
                                const hasCheckedIn = !!a.login_time;
                                const hasCheckedOut = !!a.logout_time;
                                return (
                                    <tr key={a.id || `${a.staff_id}-${idx}`} className={`border-b border-slate-50 hover:bg-slate-50/60 transition-colors ${idx % 2 !== 0 ? 'bg-slate-50/40' : ''}`}>
                                        <td className="px-4 sm:px-6 py-4">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
                                                    {a.staff_name?.[0] || '?'}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-slate-800 text-sm">{a.staff_name}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 sm:px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${STATUS_STYLES[a.status] || STATUS_STYLES['']}`}>
                                                <span className={`w-2 h-2 rounded-full ${STATUS_DOTS[a.status] || 'bg-slate-300'}`} />
                                                {a.status || '—'}
                                            </span>
                                        </td>
                                        <td className="px-4 sm:px-6 py-4 text-sm text-slate-700 font-medium">{formatTime(a.login_time)}</td>
                                        <td className="px-4 sm:px-6 py-4 text-sm text-slate-700 font-medium">{formatTime(a.logout_time)}</td>
                                        <td className="px-4 sm:px-6 py-4">
                                            {a.minutes_late > 0 ? (
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold border border-amber-200">
                                                    {a.minutes_late} min
                                                </span>
                                            ) : (
                                                <span className="text-slate-300 text-xs">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 sm:px-6 py-4">
                                            <div className="flex items-center justify-end gap-2">
                                                {a.can_checkin || a.can_checkout ? (
                                                    <>
                                                        {a.can_checkin ? (
                                                            <button onClick={() => handleCheckIn(a.staff_id)} disabled={!!isLoading || hasCheckedIn}
                                                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition disabled:opacity-50 min-h-[38px] bg-emerald-600 hover:bg-emerald-700 text-white">
                                                                {isLoading === 'checkin' ? (
                                                                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                                ) : (
                                                                    <LogIn className="w-3.5 h-3.5" />
                                                                )}
                                                                Check In
                                                            </button>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-400 min-h-[38px]">
                                                                <Ban className="w-3.5 h-3.5" />
                                                                Check In
                                                            </span>
                                                        )}
                                                        {a.can_checkout ? (
                                                            <button onClick={() => handleCheckOut(a.staff_id)} disabled={!!isLoading || hasCheckedOut}
                                                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition disabled:opacity-50 min-h-[38px] bg-amber-500 hover:bg-amber-600 text-white">
                                                                {isLoading === 'checkout' ? (
                                                                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                                ) : (
                                                                    <LogOut className="w-3.5 h-3.5" />
                                                                )}
                                                                Check Out
                                                            </button>
                                                        ) : !hasCheckedOut ? (
                                                            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-400 min-h-[38px]">
                                                                <Ban className="w-3.5 h-3.5" />
                                                                Check Out
                                                            </span>
                                                        ) : null}
                                                    </>
                                                ) : (
                                                    <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                                                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                                                        Next Day
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {!loading && (
                    <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50">
                        <p className="text-xs text-slate-400">
                            {isAdmin
                                ? `${attendance.length} of ${staffList.length} staff with records today`
                                : attendance.length > 0 ? 'Your attendance record for today' : 'No record yet — check in when ready'}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StaffAttendance;
