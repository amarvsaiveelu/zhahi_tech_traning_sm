import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../../services/api';
import {
    Calendar,
    CheckSquare,
    FileText,
    Zap,
    Laptop,
    Award,
    Clock,
    UserCheck,
    Info,
    AlertCircle,
    ArrowRight,
    TrendingUp,
    CheckCircle2
} from 'lucide-react';

const InternDashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const res = await api.get('/intern-portal/dashboard');
                setData(res.data);
            } catch (err) {
                setError(err.response?.data?.detail || 'Failed to load intern dashboard');
            } finally {
                setLoading(false);
            }
        };
        fetchDashboard();
    }, []);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-slate-500 font-medium">Loading your engineering workspace...</p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 max-w-lg mx-auto text-center mt-12">
                <div className="flex items-center justify-center gap-2 mb-1 text-red-800 font-bold text-lg">
                    <AlertCircle className="w-5 h-5" />
                    <span>Error Loading Intern Portal</span>
                </div>
                <p className="text-sm">{error || 'Could not load intern profile'}</p>
            </div>
        );
    }

    const { intern, progress, tasks, upcoming_deadlines, project, reports, mentor_feedback, certificate_eligibility } = data;

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* 1. Welcome Header Banner - Official R&D Internship Navy Theme */}
            <div
                className="relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-lg border border-[#1E3A5F]"
                style={{ background: 'linear-gradient(135deg, #071426 0%, #0B1F3A 60%, #13315C 100%)' }}
            >
                <div
                    className="absolute inset-0 opacity-[0.04]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #94A3B8 1px, transparent 1px), linear-gradient(to bottom, #94A3B8 1px, transparent 1px)',
                        backgroundSize: '36px 36px',
                    }}
                />
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4 sm:gap-6">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-emerald-500/15 border-2 border-emerald-400/45 flex-shrink-0 shadow-lg flex items-center justify-center text-3xl font-extrabold text-emerald-300">
                            {intern.name?.[0] || 'I'}
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1.5">
                                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 font-mono">
                                    {intern.intern_id}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/20 text-blue-200 border border-blue-400/25">
                                    {intern.status || 'Active'}
                                </span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                                Welcome, {intern.name}!
                            </h1>
                            <p className="text-slate-300 text-xs sm:text-sm mt-1">
                                {intern.program} &bull; Mentor: <span className="font-semibold text-white">{intern.mentor}</span> ({intern.mentor_role})
                            </p>
                            <p className="text-[11px] text-amber-300 mt-1 flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5" />
                                <span>{intern.start_date} to {intern.end_date} ({intern.duration})</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link
                            to="/intern/tasks"
                            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm transition shadow-md no-underline flex items-center gap-2"
                        >
                            <CheckSquare className="w-4 h-4" />
                            <span>Sprint Tasks</span>
                        </Link>
                        <Link
                            to="/intern/daily-reports"
                            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm transition border border-white/20 no-underline flex items-center gap-2"
                        >
                            <FileText className="w-4 h-4" />
                            <span>Log Daily Work</span>
                        </Link>
                    </div>
                </div>

                <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/10 rounded-full blur-2xl" />
                <div className="absolute right-40 -top-10 w-48 h-48 bg-indigo-500/10 rounded-full blur-xl" />
            </div>

            {/* 2. Key Metrics Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Sprint Tasks Progress */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Sprint Velocity</span>
                        <Zap className="w-5 h-5 text-amber-500" />
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold text-slate-900">{progress}%</span>
                        <span className="text-xs text-slate-400">({tasks.completed}/{tasks.total} done)</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 mt-3 overflow-hidden">
                        <div
                            className="bg-blue-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2">{tasks.pending} pending backlog items</p>
                </div>

                {/* Project Workspace */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Capstone Status</span>
                        <Laptop className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
                            {project.status}
                        </span>
                    </div>
                    <p className="text-xs text-slate-800 font-semibold mt-2 line-clamp-1">{project.title}</p>
                    <Link to="/intern/projects" className="text-xs text-blue-600 font-semibold hover:underline block mt-2">
                        Open Project Workspace →
                    </Link>
                </div>

                {/* Daily / Weekly Reports */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Reports Log</span>
                        <Calendar className="w-5 h-5 text-slate-600" />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            reports.today_submitted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                            {reports.today_submitted ? 'Today Logged' : 'Pending Today'}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Weekly Reports: <strong className="text-slate-800">{reports.weekly_reports_count} Submitted</strong></p>
                    <Link to="/intern/weekly-reports" className="text-xs text-blue-600 font-semibold hover:underline block mt-2">
                        View Weekly Reports →
                    </Link>
                </div>

                {/* Certificate Eligibility */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Certification</span>
                        <Award className="w-5 h-5 text-amber-500" />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
                            {certificate_eligibility.is_eligible ? 'Criteria On Track' : 'In Progress'}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Progress: {certificate_eligibility.duration_completed} Duration</p>
                    <Link to="/intern/certificate" className="text-xs text-blue-600 font-semibold hover:underline block mt-2">
                        Check Criteria Checklist →
                    </Link>
                </div>
            </div>

            {/* 3. Detailed Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Cols: Sprint Deadlines & Mentor Feedback */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Upcoming Deadlines */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">Sprint Backlog &amp; Deadlines</h2>
                                <p className="text-xs text-slate-400">Assigned development tasks needing attention</p>
                            </div>
                            <Link to="/intern/tasks" className="text-xs font-semibold text-blue-600 hover:text-blue-800">
                                Task Board →
                            </Link>
                        </div>

                        <div className="space-y-3">
                            {upcoming_deadlines.map((t) => (
                                <div key={t.id} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50/40 transition border border-slate-100">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                                            t.priority === 'HIGH' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                                        }`}>
                                            <span className={`w-2 h-2 rounded-full ${t.priority === 'HIGH' ? 'bg-rose-600' : 'bg-blue-600'}`} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800">{t.title}</p>
                                            <p className="text-xs text-slate-400">Due: <strong className="text-slate-600">{t.due_date}</strong> • Priority: {t.priority}</p>
                                        </div>
                                    </div>
                                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
                                        {t.status.replace('_', ' ')}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Mentor Feedback Banner */}
                    <div className="bg-gradient-to-br from-blue-50/70 to-indigo-50/70 p-6 rounded-2xl border border-blue-100 shadow-xs">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                                <UserCheck className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-slate-900">Mentor Evaluation &amp; Guidance</h3>
                                <p className="text-[11px] text-blue-700 font-medium">From {intern.mentor} ({intern.mentor_role})</p>
                            </div>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed mt-2 pl-12">
                            "{mentor_feedback}"
                        </p>
                        <div className="mt-4 pl-12 flex items-center gap-4">
                            <Link to="/intern/mentor" className="text-xs font-bold text-blue-700 hover:text-blue-900 underline">
                                Schedule Meeting with Mentor →
                            </Link>
                            <Link to="/intern/evaluation" className="text-xs font-bold text-blue-700 hover:text-blue-900 underline">
                                View Full Scorecard →
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Right 1 Col: Program Summary & Quick Actions */}
                <div className="space-y-6">
                    {/* Program Card */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                        <h2 className="text-sm font-bold text-slate-900 mb-3 uppercase tracking-wider">Internship Details</h2>
                        <div className="space-y-3 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-slate-100">
                                <span className="text-slate-400">Program:</span>
                                <span className="font-semibold text-slate-800 text-right">{intern.program}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-slate-100">
                                <span className="text-slate-400">Department:</span>
                                <span className="font-semibold text-slate-800">{intern.department}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-slate-100">
                                <span className="text-slate-400">Mentor:</span>
                                <span className="font-semibold text-blue-700">{intern.mentor}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-slate-100">
                                <span className="text-slate-400">Duration:</span>
                                <span className="font-semibold text-slate-800">{intern.duration}</span>
                            </div>
                            <div className="flex justify-between py-1.5">
                                <span className="text-slate-400">End Date:</span>
                                <span className="font-semibold text-slate-800">{intern.end_date}</span>
                            </div>
                        </div>

                        <Link
                            to="/intern/details"
                            className="w-full mt-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 no-underline"
                        >
                            <Info className="w-4 h-4" />
                            <span>Full Internship Overview</span>
                        </Link>
                    </div>

                    {/* Quick Punch Attendance Card */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                        <h2 className="text-sm font-bold text-slate-900 mb-2 uppercase tracking-wider">Daily Attendance</h2>
                        <p className="text-xs text-slate-500 mb-4">Mark your daily work login to maintain 90%+ punctuality</p>
                        <Link
                            to="/intern/attendance"
                            className="w-full py-2.5 bg-[#0B192C] hover:bg-blue-900 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 no-underline"
                        >
                            <Clock className="w-4 h-4" />
                            <span>Check-In Attendance</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InternDashboard;
