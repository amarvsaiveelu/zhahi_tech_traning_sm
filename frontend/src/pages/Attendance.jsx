import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'OD', 'HALF_DAY'];

const STATUS_STYLES = {
    PRESENT: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    ABSENT: 'bg-red-100 text-red-800 border-red-200',
    LATE: 'bg-amber-100 text-amber-800 border-amber-200',
    OD: 'bg-blue-100 text-blue-800 border-blue-200',
    HALF_DAY: 'bg-purple-100 text-purple-800 border-purple-200',
    '': 'bg-slate-50 text-slate-400 border-slate-200',
};

const STATUS_SHORT = {
    PRESENT: 'P',
    ABSENT: 'A',
    LATE: 'L',
    OD: 'OD',
    HALF_DAY: 'HD',
    '': '-',
};

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

const Attendance = () => {
    const today = new Date();
    const [batches, setBatches] = useState([]);
    const [selectedBatch, setSelectedBatch] = useState('');
    const [year, setYear] = useState(today.getFullYear());
    const [month, setMonth] = useState(today.getMonth() + 1); // 1-indexed
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState({});
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState('success');
    const [editCell, setEditCell] = useState(null); // { studentId, day }
    const [showUpload, setShowUpload] = useState(false);
    const [uploadFile, setUploadFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadResult, setUploadResult] = useState(null);

    // Fetch all batches on mount
    useEffect(() => {
        const fetchBatches = async () => {
            try {
                const res = await api.get('/batches/');
                setBatches(res.data);
                if (res.data.length > 0) setSelectedBatch(res.data[0].id);
            } catch (err) {
                console.error('Failed to load batches', err);
            }
        };
        fetchBatches();
    }, []);

    const fetchMonthlyData = useCallback(async () => {
        if (!selectedBatch) return;
        setLoading(true);
        setMessage('');
        try {
            const res = await api.get(`/attendance/batch/${selectedBatch}/month`, {
                params: { year, month }
            });
            setData(res.data);
        } catch (err) {
            console.error('Failed to load monthly attendance', err);
            setData(null);
        } finally {
            setLoading(false);
        }
    }, [selectedBatch, year, month]);

    useEffect(() => {
        fetchMonthlyData();
    }, [fetchMonthlyData]);

    const handleStatusChange = async (studentId, day, newStatus) => {
        const cellKey = `${studentId}-${day}`;
        setSaving(prev => ({ ...prev, [cellKey]: true }));
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

        try {
            await api.put('/attendance/update', {
                student_id: studentId,
                batch_id: selectedBatch,
                date: dateStr,
                status: newStatus
            });

            // Update local state immediately
            setData(prev => {
                if (!prev) return prev;
                return {
                    ...prev,
                    students: prev.students.map(s => {
                        if (s.student_id !== studentId) return s;
                        const newDays = { ...s.days, [String(day)]: newStatus };
                        return { ...s, days: newDays };
                    })
                };
            });
            setMessage('Saved ✓');
            setMessageType('success');
            setTimeout(() => setMessage(''), 2000);
        } catch (err) {
            setMessage('Failed to save');
            setMessageType('error');
        } finally {
            setSaving(prev => ({ ...prev, [cellKey]: false }));
            setEditCell(null);
        }
    };

    const handleDownloadExcel = async () => {
        if (!selectedBatch) return;
        try {
            const response = await api.get(`/attendance/export/batch/${selectedBatch}`, {
                params: { year, month },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            const mName = MONTH_NAMES[month - 1];
            link.setAttribute('download', `Attendance_${data?.batch_name || selectedBatch}_${mName}_${year}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Export failed', err);
        }
    };

    const handleUpload = async () => {
        if (!uploadFile || !selectedBatch) return;
        setUploading(true);
        setUploadResult(null);
        try {
            const form = new FormData();
            form.append('file', uploadFile);
            form.append('batch_id', selectedBatch);
            form.append('year', String(year));
            form.append('month', String(month));
            const res = await api.post('/attendance/bulk-upload', form);
            setUploadResult(res.data);
            fetchMonthlyData();
        } catch (err) {
            setUploadResult({ error: err.response?.data?.detail || 'Upload failed' });
        } finally {
            setUploading(false);
        }
    };

    const prevMonth = () => {
        if (month === 1) { setMonth(12); setYear(y => y - 1); }
        else setMonth(m => m - 1);
    };

    const nextMonth = () => {
        if (month === 12) { setMonth(1); setYear(y => y + 1); }
        else setMonth(m => m + 1);
    };

    const getSummary = (student) => {
        const statuses = Object.values(student.days);
        return {
            present: statuses.filter(s => s === 'PRESENT').length,
            absent: statuses.filter(s => s === 'ABSENT').length,
            od: statuses.filter(s => s === 'OD').length,
        };
    };

    // Days in current month
    const daysInMonth = data?.days || [];

    const isToday = (day) => {
        return today.getFullYear() === year && (today.getMonth() + 1) === month && today.getDate() === day;
    };

    return (
        <div className="flex flex-col gap-4 min-h-full">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Attendance Register</h2>
                    <p className="text-slate-500 text-sm mt-0.5">Excel-style monthly view · click any cell to mark status</p>
                </div>
                <div className="flex items-center gap-2">
                    {message && (
                        <span className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${messageType === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                            {message}
                        </span>
                    )}
                    <button
                        onClick={handleDownloadExcel}
                        disabled={!data}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition disabled:opacity-40"
                    >
                        📥 Export CSV
                    </button>
                    <button
                        onClick={() => setShowUpload(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition"
                    >
                        📤 Upload Excel
                    </button>
                </div>
            </div>

            {/* Controls */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
                <div className="flex flex-wrap items-center gap-4">
                    {/* Batch selector */}
                    <div className="flex flex-col gap-1 min-w-[200px]">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Batch</label>
                        <select
                            value={selectedBatch}
                            onChange={e => setSelectedBatch(e.target.value)}
                            className="border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                        >
                            {batches.length === 0 && <option value="">No batches</option>}
                            {batches.map(b => (
                                <option key={b.id} value={b.id}>{b.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Month navigator */}
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Month</label>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={prevMonth}
                                className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition text-sm font-bold"
                            >‹</button>
                            <span className="font-semibold text-slate-800 text-sm min-w-[130px] text-center">
                                {MONTH_NAMES[month - 1]} {year}
                            </span>
                            <button
                                onClick={nextMonth}
                                className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition text-sm font-bold"
                            >›</button>
                        </div>
                    </div>

                    {/* Legend */}
                    <div className="flex items-center gap-3 ml-auto flex-wrap">
                        {STATUSES.map(s => (
                            <span key={s} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${STATUS_STYLES[s]}`}>
                                <span className="w-2 h-2 rounded-full" style={{
                                    background: s === 'PRESENT' ? '#059669' : s === 'ABSENT' ? '#dc2626' : '#d97706'
                                }} />
                                {s}
                            </span>
                        ))}
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold bg-slate-50 text-slate-400 border-slate-200">
                            — Not Marked
                        </span>
                    </div>
                </div>
            </div>

            {/* Excel Grid */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 flex-1 overflow-hidden">
                {loading ? (
                    <div className="flex items-center justify-center py-20 text-slate-400">
                        <div className="flex flex-col items-center gap-3">
                            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                            <span className="text-sm">Loading attendance...</span>
                        </div>
                    </div>
                ) : !data || data.students?.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-4">
                        <span className="text-6xl">📋</span>
                        <p className="text-slate-600 font-semibold text-lg">No students enrolled in this batch</p>
                        <p className="text-slate-400 text-sm">Enroll students from the Batches module first.</p>
                    </div>
                ) : (
                    <div className="overflow-auto max-h-[calc(100vh-18rem)]">
                        <table className="w-full border-collapse text-xs" style={{ minWidth: `${400 + daysInMonth.length * 42}px` }}>
                            <thead className="sticky top-0 z-20">
                                {/* Month header row */}
                                <tr>
                                    <th className="sticky left-0 z-30 bg-indigo-900 text-white font-bold px-4 py-3 text-left text-sm border-r border-indigo-800" style={{ minWidth: '180px' }}>
                                        {data.batch_name}
                                    </th>
                                    <th className="bg-indigo-900 text-white font-bold px-3 py-3 text-center border-r border-indigo-800" style={{ minWidth: '120px' }}>
                                        Enrollment No.
                                    </th>
                                    {daysInMonth.map(d => (
                                        <th
                                            key={d}
                                            className={`text-center py-3 font-bold border-r border-indigo-800 ${isToday(d)
                                                ? 'bg-indigo-400 text-white'
                                                : 'bg-indigo-900 text-indigo-200'
                                                }`}
                                            style={{ minWidth: '42px', width: '42px' }}
                                        >
                                            {d}
                                        </th>
                                    ))}
                                    <th className="bg-emerald-800 text-emerald-100 font-bold px-3 py-3 text-center border-r border-emerald-700" style={{ minWidth: '48px' }}>P</th>
                                    <th className="bg-red-800 text-red-100 font-bold px-3 py-3 text-center border-r border-red-700" style={{ minWidth: '48px' }}>A</th>
                                    <th className="bg-amber-700 text-amber-100 font-bold px-3 py-3 text-center" style={{ minWidth: '48px' }}>OD</th>
                                </tr>
                                {/* Day-of-week sub-header */}
                                <tr className="bg-slate-100">
                                    <th className="sticky left-0 z-30 bg-slate-100 border-r border-slate-200 border-b border-slate-200 px-4 py-1.5 text-left text-slate-500 font-semibold" style={{ minWidth: '180px' }}>
                                        Student Name
                                    </th>
                                    <th className="bg-slate-100 border-r border-slate-200 border-b border-slate-200 px-3 py-1.5 text-center text-slate-500 font-semibold" style={{ minWidth: '120px' }}>
                                        &nbsp;
                                    </th>
                                    {daysInMonth.map(d => {
                                        const dayDate = new Date(year, month - 1, d);
                                        const dow = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][dayDate.getDay()];
                                        const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
                                        return (
                                            <th
                                                key={d}
                                                className={`text-center py-1.5 border-r border-slate-200 border-b border-slate-200 font-medium ${isWeekend ? 'text-red-400' : 'text-slate-400'}`}
                                                style={{ minWidth: '42px', width: '42px' }}
                                            >
                                                {dow}
                                            </th>
                                        );
                                    })}
                                    <th className="bg-slate-100 border-b border-slate-200 border-r border-slate-200 text-center py-1.5" />
                                    <th className="bg-slate-100 border-b border-slate-200 border-r border-slate-200 text-center py-1.5" />
                                    <th className="bg-slate-100 border-b border-slate-200 text-center py-1.5" />
                                </tr>
                            </thead>
                            <tbody>
                                {data.students.map((student, idx) => {
                                    const summary = getSummary(student);
                                    return (
                                        <tr
                                            key={student.student_id}
                                            className={`border-b border-slate-100 hover:bg-indigo-50/30 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}
                                        >
                                            {/* Name */}
                                            <td className="sticky left-0 z-10 bg-inherit border-r border-slate-100 px-4 py-2 font-semibold text-slate-800 text-xs" style={{ minWidth: '180px' }}>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                                                        {student.name?.[0] || '?'}
                                                    </div>
                                                    <span className="truncate max-w-[130px]">{student.name || 'Unknown'}</span>
                                                </div>
                                            </td>
                                            {/* Enrollment */}
                                            <td className="border-r border-slate-100 px-3 py-2 text-slate-500 text-center" style={{ minWidth: '120px' }}>
                                                {student.enrollment_number}
                                            </td>
                                            {/* Day cells */}
                                            {daysInMonth.map(d => {
                                                const status = student.days[String(d)] || '';
                                                const cellKey = `${student.student_id}-${d}`;
                                                const isSaving = saving[cellKey];
                                                const isEditing = editCell?.studentId === student.student_id && editCell?.day === d;
                                                const dayDate = new Date(year, month - 1, d);
                                                const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;

                                                return (
                                                    <td
                                                        key={d}
                                                        className={`border-r border-slate-100 text-center relative ${isWeekend ? 'bg-slate-100/60' : ''}`}
                                                        style={{ minWidth: '42px', width: '42px', padding: 0 }}
                                                    >
                                                        {isEditing ? (
                                                            <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ minWidth: '120px', left: '-1px' }}>
                                                                <div className="bg-white shadow-xl rounded-xl border border-slate-200 overflow-hidden flex flex-col w-28">
                                                                    {STATUSES.map(s => (
                                                                        <button
                                                                            key={s}
                                                                            onClick={() => handleStatusChange(student.student_id, d, s)}
                                                                            className={`px-3 py-2 text-xs font-semibold text-left hover:bg-slate-50 transition flex items-center gap-2 ${status === s ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700'}`}
                                                                        >
                                                                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${s === 'PRESENT' ? 'bg-emerald-500' : s === 'ABSENT' ? 'bg-red-500' : 'bg-amber-500'}`} />
                                                                            {s}
                                                                        </button>
                                                                    ))}
                                                                    <button
                                                                        onClick={() => setEditCell(null)}
                                                                        className="px-3 py-1.5 text-xs text-slate-400 hover:bg-slate-50 border-t border-slate-100"
                                                                    >
                                                                        Cancel
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ) : null}
                                                        <button
                                                            onClick={() => setEditCell(isEditing ? null : { studentId: student.student_id, day: d })}
                                                            className={`w-full h-full py-2 font-bold transition-all text-xs border ${STATUS_STYLES[status]} hover:opacity-80 hover:scale-105 focus:outline-none`}
                                                            style={{ minHeight: '36px' }}
                                                            title={status || 'Click to mark'}
                                                        >
                                                            {isSaving ? (
                                                                <span className="inline-block w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                                                            ) : (
                                                                STATUS_SHORT[status]
                                                            )}
                                                        </button>
                                                    </td>
                                                );
                                            })}
                                            {/* Summary */}
                                            <td className="text-center py-2 border-r border-slate-100">
                                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                                                    {summary.present}
                                                </span>
                                            </td>
                                            <td className="text-center py-2 border-r border-slate-100">
                                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-100 text-red-800 font-bold text-xs">
                                                    {summary.absent}
                                                </span>
                                            </td>
                                            <td className="text-center py-2">
                                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-800 font-bold text-xs">
                                                    {summary.od}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                            {/* Footer summary row */}
                            {data.students.length > 0 && (
                                <tfoot>
                                    <tr className="bg-indigo-50 border-t-2 border-indigo-200 sticky bottom-0">
                                        <td className="sticky left-0 z-10 bg-indigo-50 px-4 py-2 font-bold text-indigo-800 text-xs border-r border-indigo-100">
                                            Day Summary
                                        </td>
                                        <td className="border-r border-indigo-100 text-center py-2 text-xs text-slate-500">Total: {data.students.length}</td>
                                        {daysInMonth.map(d => {
                                            const totalMarked = data.students.filter(s => s.days[String(d)]).length;
                                            const presentCount = data.students.filter(s => s.days[String(d)] === 'PRESENT').length;
                                            return (
                                                <td key={d} className="border-r border-indigo-100 text-center py-2 font-semibold" style={{ minWidth: '42px' }}>
                                                    {totalMarked > 0 ? (
                                                        <span className={`text-xs font-bold ${presentCount === data.students.length ? 'text-emerald-700' : presentCount === 0 ? 'text-red-600' : 'text-amber-700'}`}>
                                                            {presentCount}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-300 text-xs">—</span>
                                                    )}
                                                </td>
                                            );
                                        })}
                                        <td colSpan={3} />
                                    </tr>
                                </tfoot>
                            )}
                        </table>
                    </div>
                )}
            </div>

            {/* ── Bulk Upload Modal ── */}
            {showUpload && (
                <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-black/40 backdrop-blur-sm" onClick={() => { setShowUpload(false); setUploadResult(null); setUploadFile(null); }}>
                    <div className="bg-white rounded-none shadow-2xl border-x border-slate-200 w-full max-w-lg h-[100dvh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <div className="shrink-0 flex items-center justify-between p-6 pb-4 border-b border-slate-100">
                            <h3 className="text-lg font-bold text-slate-800">📤 Upload Attendance Excel</h3>
                            <button onClick={() => { setShowUpload(false); setUploadResult(null); setUploadFile(null); }} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400 transition cursor-pointer">✕</button>
                        </div>

                        <div className="p-6 pt-4 flex-1 overflow-y-auto">
                            {uploadResult ? (
                                <div className="space-y-3">
                                    {uploadResult.error ? (
                                        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{uploadResult.error}</div>
                                    ) : (
                                        <>
                                            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                                                <p className="text-emerald-800 font-semibold text-sm">✅ Upload complete</p>
                                            </div>
                                            <div className="grid grid-cols-3 gap-3 text-center">
                                                <div className="bg-emerald-50 rounded-xl py-3">
                                                    <p className="text-2xl font-bold text-emerald-700">{uploadResult.created}</p>
                                                    <p className="text-xs text-emerald-600 font-semibold">Created</p>
                                                </div>
                                                <div className="bg-blue-50 rounded-xl py-3">
                                                    <p className="text-2xl font-bold text-blue-700">{uploadResult.updated}</p>
                                                    <p className="text-xs text-blue-600 font-semibold">Updated</p>
                                                </div>
                                                <div className="bg-slate-50 rounded-xl py-3">
                                                    <p className="text-2xl font-bold text-slate-600">{uploadResult.skipped}</p>
                                                    <p className="text-xs text-slate-500 font-semibold">Skipped</p>
                                                </div>
                                            </div>
                                            {uploadResult.errors?.length > 0 && (
                                                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 max-h-32 overflow-y-auto">
                                                    <p className="text-xs font-semibold text-amber-700 mb-1">Warnings/Errors:</p>
                                                    {uploadResult.errors.map((e, i) => (
                                                        <p key={i} className="text-xs text-amber-600">• {e}</p>
                                                    ))}
                                                </div>
                                            )}
                                        </>
                                    )}
                                    <button onClick={() => { setShowUpload(false); setUploadResult(null); setUploadFile(null); }} className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-semibold text-sm hover:bg-slate-700 transition cursor-pointer">Done</button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Excel Format</p>
                                        <ul className="text-xs text-slate-600 space-y-1">
                                            <li>• <b>Row 1</b> = headers (Student Name, then dates)</li>
                                            <li>• <b>Column A</b> = student name/email</li>
                                            <li>• <b>Date columns</b> = day numbers (1-31) or full dates</li>
                                            <li>• <b>Status codes:</b> P / A / L / OD / HD</li>
                                            <li className="text-indigo-600 font-semibold mt-1">📌 Uses current month/year from the view above</li>
                                        </ul>
                                    </div>

                                    <label className="block">
                                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Select Excel File (.xlsx)</span>
                                        <input
                                            type="file"
                                            accept=".xlsx,.xls"
                                            onChange={e => setUploadFile(e.target.files[0])}
                                            className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition"
                                        />
                                    </label>

                                    <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
                                        <button
                                            onClick={() => { setShowUpload(false); setUploadResult(null); setUploadFile(null); }}
                                            className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition min-h-[44px] cursor-pointer"
                                        >Cancel</button>
                                        <button
                                            onClick={handleUpload}
                                            disabled={!uploadFile || uploading}
                                            className="flex-1 py-2.5 rounded-xl bg-[#0B192C] text-white font-semibold text-sm hover:bg-blue-900 transition disabled:opacity-40 flex items-center justify-center gap-2 min-h-[44px] cursor-pointer"
                                        >
                                            {uploading ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Uploading...</> : '📤 Upload'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Attendance;
