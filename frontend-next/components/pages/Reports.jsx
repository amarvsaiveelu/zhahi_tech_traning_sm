import React, { useState, useEffect } from 'react';
import api from '../services/api';

const StatCard = ({ icon, label, value, color }) => (
    <div className={`bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow`}>
        <div className="flex items-start justify-between">
            <div>
                <p className="text-slate-500 text-xs sm:text-sm font-medium">{label}</p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-800 mt-1">{value}</p>
            </div>
            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-xl sm:text-2xl ${color}`}>
                {icon}
            </div>
        </div>
    </div>
);

const Reports = () => {
    const [stats, setStats] = useState(null);
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Export state
    const [exportBatchId, setExportBatchId] = useState('');
    const [exportMonth, setExportMonth] = useState('');
    const [exportYear, setExportYear] = useState(new Date().getFullYear());
    const [exporting, setExporting] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [statsRes, batchesRes] = await Promise.all([
                api.get('/dashboard/stats'),
                api.get('/batches/')
            ]);
            setStats(statsRes.data);
            setBatches(batchesRes.data);
        } catch (error) {
            console.error("Error fetching report data", error);
        } finally {
            setLoading(false);
        }
    };

    const handleExport = async () => {
        if (!exportBatchId) {
            alert('Please select a batch to export attendance.');
            return;
        }
        
        try {
            setExporting(true);

            const batchIds = exportBatchId === 'all'
                ? batches.map(b => b.id)
                : [exportBatchId];

            for (const bid of batchIds) {
                let url = `/attendance/export/batch/${bid}`;
                if (exportMonth && exportYear) {
                    url += `?year=${exportYear}&month=${exportMonth}`;
                }
                const response = await api.get(url, { responseType: 'blob' });
                const blob = new Blob([response.data], { type: 'text/csv' });
                const downloadUrl = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = downloadUrl;

                const contentDisposition = response.headers['content-disposition'];
                let fileName = 'Attendance_Export.csv';
                if (contentDisposition) {
                    const fileNameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
                    if (fileNameMatch && fileNameMatch.length === 2) {
                        fileName = fileNameMatch[1];
                    }
                }

                link.setAttribute('download', fileName);
                document.body.appendChild(link);
                link.click();
                link.remove();
            }
        } catch (error) {
            console.error("Error exporting data", error);
            alert("Failed to export data. Please try again.");
        } finally {
            setExporting(false);
        }
    };

    if (loading) {
        return <div className="flex justify-center items-center h-[60vh]">Loading Reports...</div>;
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 rounded-2xl p-4 sm:p-6 text-white shadow-lg shadow-indigo-200">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold">Analytics & Reports 📊</h2>
                        <p className="text-indigo-200 mt-1 text-sm">
                            Gain insights into your institute's performance and export data.
                        </p>
                    </div>
                </div>
            </div>

            {/* Overview Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon="🎓" label="Total Students" value={stats?.total_students || 0} color="bg-indigo-50 text-indigo-600" />
                <StatCard icon="👥" label="Total Staff" value={stats?.total_staff || 0} color="bg-emerald-50 text-emerald-600" />
                <StatCard icon="📚" label="Total Courses" value={stats?.total_courses || 0} color="bg-amber-50 text-amber-600" />
                <StatCard icon="🏫" label="Active Batches" value={stats?.total_batches || 0} color="bg-rose-50 text-rose-600" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Batch Occupancy Chart */}
                <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <span className="text-xl">📈</span> Batch Occupancy
                    </h3>
                    
                    {stats?.batch_occupancy?.length === 0 ? (
                        <p className="text-slate-500 text-sm">No active batches to display.</p>
                    ) : (
                        <div className="space-y-5">
                            {stats?.batch_occupancy?.map((batch, idx) => (
                                <div key={idx}>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="font-medium text-slate-700">{batch.batch_name}</span>
                                        <span className="text-slate-500">{batch.enrolled} / {batch.max_students} Students ({batch.percentage}%)</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                                        <div 
                                            className={`h-2.5 rounded-full ${batch.percentage >= 90 ? 'bg-rose-500' : batch.percentage >= 50 ? 'bg-amber-400' : 'bg-emerald-500'}`} 
                                            style={{ width: `${Math.min(batch.percentage, 100)}%` }}
                                        ></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Additional Insights */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col gap-4">
                    <h3 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                        <span className="text-xl">💡</span> Quick Insights
                    </h3>
                    
                    <div className="bg-rose-50 rounded-xl p-4 border border-rose-100">
                        <p className="text-rose-800 font-medium">Low Attendance Alert</p>
                        <p className="text-3xl font-bold text-rose-600 mt-1">{stats?.low_attendance_students || 0}</p>
                        <p className="text-xs text-rose-600/80 mt-1">Students below 75% attendance</p>
                    </div>

                    <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                        <p className="text-emerald-800 font-medium">Today's Attendance</p>
                        <p className="text-3xl font-bold text-emerald-600 mt-1">{stats?.today_attendance_pct || 0}%</p>
                        <p className="text-xs text-emerald-600/80 mt-1">Overall present percentage today</p>
                    </div>
                </div>
            </div>

            {/* Export Section */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">📥</span> Export Reports
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
                    <div className="col-span-1 md:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-1">Select Batch *</label>
                        <select 
                            className="w-full rounded-xl border-slate-200 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2.5 border"
                            value={exportBatchId}
                            onChange={(e) => setExportBatchId(e.target.value)}
                        >
                            <option value="">-- Choose a batch --</option>
                            <option value="all">All Batches</option>
                            {batches.map(b => (
                                <option key={b.id} value={b.id}>{b.name}</option>
                            ))}
                        </select>
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Month (Optional)</label>
                        <select 
                            className="w-full rounded-xl border-slate-200 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2.5 border"
                            value={exportMonth}
                            onChange={(e) => setExportMonth(e.target.value)}
                        >
                            <option value="">Today Only</option>
                            <option value="1">January</option>
                            <option value="2">February</option>
                            <option value="3">March</option>
                            <option value="4">April</option>
                            <option value="5">May</option>
                            <option value="6">June</option>
                            <option value="7">July</option>
                            <option value="8">August</option>
                            <option value="9">September</option>
                            <option value="10">October</option>
                            <option value="11">November</option>
                            <option value="12">December</option>
                        </select>
                    </div>

                    <div>
                        <button 
                            onClick={handleExport}
                            disabled={exporting || !exportBatchId}
                            className="w-full bg-indigo-600 text-white p-2.5 rounded-xl font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {exporting ? 'Exporting...' : 'Download CSV'}
                        </button>
                    </div>
                </div>
                <p className="text-xs text-slate-500 mt-3">
                    Leave "Month" as "Today Only" to download today's attendance, or select a month to download the full monthly matrix.
                </p>
            </div>
        </div>
    );
};

export default Reports;
