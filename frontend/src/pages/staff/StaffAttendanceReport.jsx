import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Download, ClipboardList, Check, X, Edit3 } from 'lucide-react';

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

const STATUS_COLORS = {
    Present: 'bg-emerald-100 text-emerald-700',
    Absent: 'bg-red-100 text-red-700',
    'Half-Day': 'bg-amber-100 text-amber-700',
    Weekend: 'bg-slate-100 text-slate-400',
};

const STATUS_OPTIONS = ['Present', 'Absent', 'Half-Day'];

const StatusBadge = ({ status }) => {
    const colorMap = {
        Present: 'bg-emerald-100 text-emerald-700',
        Absent: 'bg-red-100 text-red-700',
        'Half-Day': 'bg-amber-100 text-amber-700',
        Weekend: 'bg-slate-100 text-slate-400',
    };
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${colorMap[status] || 'bg-slate-100 text-slate-400'}`}>
            {status === 'Present' ? 'P' : status === 'Absent' ? 'A' : status === 'Half-Day' ? 'H' : status === 'Weekend' ? '—' : status}
        </span>
    );
};

const StaffAttendanceReport = () => {
    const { user } = useAuth();
    const isAdmin = user?.role?.name === 'SuperAdmin' || user?.role?.name === 'Admin'
        || (user?.role?.permissions || []).includes('*');

    const now = new Date();
    const [year, setYear] = useState(now.getFullYear());
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [batchId, setBatchId] = useState('');
    const [data, setData] = useState([]);
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [editingCell, setEditingCell] = useState(null);
    const [editValue, setEditValue] = useState('');
    const [savingCell, setSavingCell] = useState(false);
    const [message, setMessage] = useState('');

    const lastDay = new Date(year, month, 0).getDate();

    const fetchReport = async () => {
        setLoading(true);
        try {
            let url = `/staff-attendance/report?year=${year}&month=${month}`;
            if (batchId) url += `&batch_id=${batchId}`;
            const res = await api.get(url);
            setData(res.data);
        } catch { setData([]); }
        setLoading(false);
    };

    const fetchBatches = async () => {
        try {
            const res = await api.get('/batches/');
            setBatches(res.data || []);
        } catch { setBatches([]); }
    };

    useEffect(() => {
        fetchReport();
        if (isAdmin) fetchBatches();
    }, [year, month, batchId, isAdmin]);

    const handleDownload = async () => {
        try {
            let url = `/staff-attendance/report/download?year=${year}&month=${month}`;
            if (batchId) url += `&batch_id=${batchId}`;
            const res = await api.get(url, { responseType: 'blob' });
            const fileUrl = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = fileUrl;
            link.download = `attendance_report_${year}-${String(month).padStart(2, '0')}${batchId ? '_batch' : ''}.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(fileUrl);
        } catch { /* silent */ }
    };

    const handleSaveCell = async (staffId, day, field, value) => {
        if (!staffId || !day) return;
        setSavingCell(true);
        try {
            const updateData = {};
            if (field === 'status') updateData.status = value;
            if (field === 'login_time') {
                const [h, m] = value.split(':');
                if (h && m) updateData.login_time = `${value}:00`;
            }
            if (field === 'logout_time') {
                const [h, m] = value.split(':');
                if (h && m) updateData.logout_time = `${value}:00`;
            }
            const record = data.find(s => s.staff_id === staffId);
            if (!record) return;
            const entry = record.daily_entries?.find(e => e.day === day);
            if (!entry || !entry.id) { setSavingCell(false); return; }
            await api.put(`/staff-attendance/${entry.id}`, updateData);
            setEditingCell(null);
            setMessage('Updated successfully');
            setTimeout(() => setMessage(''), 3000);
            fetchReport();
        } catch (err) {
            const msg = err.response?.data?.detail || 'Update failed';
            setMessage(typeof msg === 'string' ? msg : 'Failed to update');
            setTimeout(() => setMessage(''), 3000);
        } finally { setSavingCell(false); }
    };

    const days = Array.from({ length: lastDay }, (_, i) => i + 1);
    const weekdays = days.map(d => new Date(year, month - 1, d).getDay());

    const staffTotals = data.reduce((acc, s) => {
        acc.present += s.present;
        acc.absent += s.absent;
        acc.halfday += s.halfday;
        return acc;
    }, { present: 0, absent: 0, halfday: 0 });

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            {message && (
                <div className={`px-4 py-3 rounded-xl text-sm font-medium ${message.includes('successfully') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                    {message}
                </div>
            )}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">{isAdmin ? 'Staff Attendance Report' : 'My Attendance Report'}</h1>
                    <p className="text-slate-500 text-sm mt-1">Monthly attendance with check-in / check-out times</p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                    <select value={month} onChange={e => { setMonth(Number(e.target.value)); setSelectedStaff(null); }}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium bg-white text-slate-700">
                        {MONTHS.map((name, idx) => (
                            <option key={idx + 1} value={idx + 1}>{name}</option>
                        ))}
                    </select>
                    <select value={year} onChange={e => { setYear(Number(e.target.value)); setSelectedStaff(null); }}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium bg-white text-slate-700">
                        {Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i).map(y => (
                            <option key={y} value={y}>{y}</option>
                        ))}
                    </select>
                    {isAdmin && (
                        <select value={batchId} onChange={e => { setBatchId(e.target.value); setSelectedStaff(null); }}
                            className="px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium bg-white text-slate-700">
                            <option value="">All Batches</option>
                            {batches.map(b => (
                                <option key={b.id} value={b.id}>{b.name}</option>
                            ))}
                        </select>
                    )}
                    <button onClick={handleDownload}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition">
                        <Download className="w-4 h-4" />
                        Download Excel
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
                {[
                    { label: 'Present', value: staffTotals.present, color: 'bg-emerald-500' },
                    { label: 'Absent', value: staffTotals.absent, color: 'bg-red-500' },
                    { label: 'Half-Day', value: staffTotals.halfday, color: 'bg-amber-500' },
                ].map(s => (
                    <div key={s.label} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
                        <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${s.color}`} />
                            <p className="text-sm text-slate-500 font-medium">{s.label}</p>
                        </div>
                        <p className="text-2xl font-bold text-slate-800 mt-2">{s.value}</p>
                    </div>
                ))}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-indigo-600 text-white">
                                <th className="px-3 py-3 text-left font-semibold text-xs uppercase tracking-wider w-12">#</th>
                                <th className="px-3 py-3 text-left font-semibold text-xs uppercase tracking-wider whitespace-nowrap">Staff Name</th>
                                {days.map(d => (
                                    <th key={d} className={`px-1 py-3 text-center font-semibold text-xs w-7 ${weekdays[d - 1] >= 5 ? 'text-indigo-300' : ''}`}>
                                        {d}
                                    </th>
                                ))}
                                <th className="px-2 py-3 text-center font-semibold text-xs uppercase tracking-wider bg-emerald-600">P</th>
                                <th className="px-2 py-3 text-center font-semibold text-xs uppercase tracking-wider bg-red-600">A</th>
                                <th className="px-2 py-3 text-center font-semibold text-xs uppercase tracking-wider bg-amber-600">H</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={lastDay + 5} className="text-center py-12 text-slate-400">
                                        <div className="flex items-center justify-center gap-3">
                                            <span className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                                            Loading report...
                                        </div>
                                    </td>
                                </tr>
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={lastDay + 5} className="text-center py-12 text-slate-400 font-medium">
                                        No attendance data for {MONTHS[month - 1]} {year}
                                    </td>
                                </tr>
                            ) : data.map((entry, idx) => (
                                <tr key={entry.staff_id ? `${entry.staff_id}-${idx}` : idx}
                                    onClick={() => setSelectedStaff(selectedStaff?.staff_id === entry.staff_id ? null : entry)}
                                    className={`border-t border-slate-100 transition cursor-pointer ${
                                        selectedStaff?.staff_id === entry.staff_id ? 'bg-indigo-50' : 'hover:bg-slate-50'
                                    }`}>
                                    <td className="px-3 py-2.5 text-slate-400 text-xs font-medium">{idx + 1}</td>
                                    <td className="px-3 py-2.5 font-medium text-slate-700 text-sm whitespace-nowrap">{entry.staff_name}</td>
                                    {days.map(d => {
                                        const dayEntry = entry.daily_entries?.find(e => e.day === d);
                                        const status = dayEntry?.status || '';
                                        const isWeekend = weekdays[d - 1] >= 5;
                                        return (
                                            <td key={d} className={`px-1 py-2.5 text-center text-xs font-bold ${
                                                isWeekend ? 'text-slate-300' : STATUS_COLORS[status] || 'text-slate-400'
                                            }`}>
                                                {isWeekend ? '—' : <StatusBadge status={status} />}
                                            </td>
                                        );
                                    })}
                                    <td className="px-2 py-2.5 text-center font-bold text-emerald-700 bg-emerald-50">{entry.present}</td>
                                    <td className="px-2 py-2.5 text-center font-bold text-red-700 bg-red-50">{entry.absent}</td>
                                    <td className="px-2 py-2.5 text-center font-bold text-amber-700 bg-amber-50">{entry.halfday}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="px-4 py-3 border-t border-slate-100 flex flex-wrap items-center gap-5 text-xs text-slate-500">
                    <span className="font-medium">Legend:</span>
                    {[
                        { label: 'Present', cls: 'bg-emerald-500' },
                        { label: 'Absent', cls: 'bg-red-500' },
                        { label: 'Half-Day', cls: 'bg-amber-500' },
                        { label: 'Weekend', cls: 'bg-slate-300' },
                    ].map(s => (
                        <span key={s.label} className="flex items-center gap-1.5">
                            <span className={`w-2.5 h-2.5 rounded-full ${s.cls}`} />
                            {s.label}
                        </span>
                    ))}
                    {isAdmin && <span className="ml-auto text-indigo-500">Click a row to edit times &amp; status</span>}
                </div>
            </div>

            {selectedStaff && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                            <ClipboardList className="w-4 h-4 text-blue-600" />
                            {selectedStaff.staff_name} — {MONTHS[month - 1]} {year}
                        </h3>
                        <div className="flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-1.5 text-emerald-700"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Present: {selectedStaff.present}</span>
                            <span className="flex items-center gap-1.5 text-red-700"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Absent: {selectedStaff.absent}</span>
                            <span className="flex items-center gap-1.5 text-amber-700"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Half-Day: {selectedStaff.halfday}</span>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-slate-50">
                                    <th className="px-4 py-2.5 text-left font-semibold text-xs text-slate-500 uppercase">Date</th>
                                    <th className="px-4 py-2.5 text-left font-semibold text-xs text-slate-500 uppercase">Day</th>
                                    <th className="px-4 py-2.5 text-left font-semibold text-xs text-slate-500 uppercase">Check-In</th>
                                    <th className="px-4 py-2.5 text-left font-semibold text-xs text-slate-500 uppercase">Check-Out</th>
                                    <th className="px-4 py-2.5 text-left font-semibold text-xs text-slate-500 uppercase">Status</th>
                                    {isAdmin && <th className="px-4 py-2.5 text-left font-semibold text-xs text-slate-500 uppercase">Edit</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {days.filter(d => weekdays[d - 1] < 5).map(d => {
                                    const dt = new Date(year, month - 1, d);
                                    const dayName = dt.toLocaleDateString('en-US', { weekday: 'short' });
                                    const entry = selectedStaff.daily_entries?.find(e => e.day === d);
                                    const status = entry?.status || '';
                                    const loginTime = entry?.login_time;
                                    const logoutTime = entry?.logout_time;
                                    const isEditing = editingCell?.staff_id === selectedStaff.staff_id && editingCell?.day === d;
                                    return (
                                        <tr key={d} className="border-t border-slate-100 hover:bg-slate-50">
                                            <td className="px-4 py-2.5 text-slate-600">{dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</td>
                                            <td className="px-4 py-2.5 text-slate-500">{dayName}</td>
                                            <td className="px-4 py-2.5">
                                                {isEditing && editingCell?.field === 'login_time' ? (
                                                    <input type="time" value={editValue} onChange={e => setEditValue(e.target.value)}
                                                        className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-mono w-28 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
                                                ) : (
                                                    <span className="font-mono text-xs text-slate-600">
                                                        {loginTime || '—'}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {isEditing && editingCell?.field === 'logout_time' ? (
                                                    <input type="time" value={editValue} onChange={e => setEditValue(e.target.value)}
                                                        className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-mono w-28 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
                                                ) : (
                                                    <span className="font-mono text-xs text-slate-600">
                                                        {logoutTime || '—'}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {isEditing && editingCell?.field === 'status' ? (
                                                    <select value={editValue} onChange={e => setEditValue(e.target.value)}
                                                        className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500">
                                                        {STATUS_OPTIONS.map(opt => (
                                                            <option key={opt} value={opt}>{opt}</option>
                                                        ))}
                                                    </select>
                                                ) : (
                                                    <StatusBadge status={status} />
                                                )}
                                            </td>
                                            {isAdmin && (
                                                <td className="px-4 py-2.5">
                                                    {isEditing ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <button onClick={() => handleSaveCell(selectedStaff.staff_id, d, editingCell.field, editValue)}
                                                                disabled={savingCell}
                                                                className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition disabled:opacity-50">
                                                                {savingCell ? <span className="w-3.5 h-3.5 border border-white border-t-transparent rounded-full animate-spin inline-block" /> : <Check className="w-3.5 h-3.5" />}
                                                            </button>
                                                            <button onClick={() => setEditingCell(null)}
                                                                className="p-1.5 rounded-lg bg-slate-200 text-slate-600 hover:bg-slate-300 transition">
                                                                <X className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button onClick={() => {
                                                            setEditingCell({ staff_id: selectedStaff.staff_id, day: d, field: 'status' });
                                                            setEditValue(status);
                                                        }}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition">
                                                            <Edit3 className="w-3 h-3" /> Edit
                                                        </button>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StaffAttendanceReport;
