import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../../services/api';
import {
    Calendar,
    CheckSquare,
    CheckCircle2,
    BookOpen,
    CreditCard,
    Award,
    Target,
    FileDown,
    AlertCircle,
    Clock,
    User,
    Bell,
    ArrowRight
} from 'lucide-react';

const StudentDashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const res = await api.get('/student-portal/dashboard');
                setData(res.data);
            } catch (err) {
                setError(err.response?.data?.detail || 'Failed to load student dashboard');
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
                <p className="text-sm text-slate-500 font-medium">Loading your student dashboard...</p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 max-w-lg mx-auto text-center mt-12">
                <div className="flex items-center justify-center gap-2 mb-1 text-red-800 font-bold text-lg">
                    <AlertCircle className="w-5 h-5" />
                    <span>Error Loading Portal</span>
                </div>
                <p className="text-sm">{error || 'Could not load student profile'}</p>
            </div>
        );
    }

    const { student, attendance, progress_percentage, fees, upcoming_classes, recent_notifications, upcoming_assessments } = data;

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* 1. Welcome Header Banner - Official Institute Navy & Academic Gold */}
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
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-amber-500/20 border-2 border-amber-400/50 flex-shrink-0 shadow-lg flex items-center justify-center text-3xl font-extrabold text-amber-300">
                            {student.name?.[0] || 'S'}
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1.5">
                                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30 font-mono">
                                    {student.student_id}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/25">
                                    {student.status || 'Active'}
                                </span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                                Welcome back, {student.name}!
                            </h1>
                            <p className="text-slate-300 text-xs sm:text-sm mt-1">
                                {student.enrolled_course} &bull; {student.batch} &bull; Faculty: <span className="font-semibold text-white">{student.trainer}</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link
                            to="/student/timetable"
                            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm transition shadow-md no-underline flex items-center gap-2"
                        >
                            <Calendar className="w-4 h-4" />
                            <span>View Timetable</span>
                        </Link>
                        <Link
                            to="/student/assignments"
                            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm transition border border-white/20 no-underline flex items-center gap-2"
                        >
                            <CheckSquare className="w-4 h-4" />
                            <span>My Tasks</span>
                        </Link>
                    </div>
                </div>

                <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/10 rounded-full blur-2xl" />
                <div className="absolute right-40 -top-10 w-48 h-48 bg-indigo-500/10 rounded-full blur-xl" />
            </div>

            {/* 2. Key Metrics Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Attendance */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Attendance</span>
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold text-slate-900">{attendance.percentage}%</span>
                        <span className="text-xs text-slate-400">({attendance.present}/{attendance.total_classes} classes)</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 mt-3 overflow-hidden">
                        <div
                            className={`h-full rounded-full ${attendance.percentage >= 75 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                            style={{ width: `${Math.min(attendance.percentage, 100)}%` }}
                        />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2">
                        {attendance.percentage >= 75 ? 'Good attendance standing' : 'Warning: Below minimum 75%'}
                    </p>
                </div>

                {/* Course Completion */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Course Progress</span>
                        <BookOpen className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold text-slate-900">{progress_percentage}%</span>
                        <span className="text-xs text-slate-400">{student.course_duration}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 mt-3 overflow-hidden">
                        <div
                            className="bg-blue-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${progress_percentage}%` }}
                        />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2">Module 3 of 4 in progress</p>
                </div>

                {/* Fees Status */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Fee Balance</span>
                        <CreditCard className="w-5 h-5 text-slate-600" />
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold text-slate-900">₹{fees.pending_fees.toLocaleString('en-IN')}</span>
                        <span className="text-xs text-slate-400">Due</span>
                    </div>
                    <div className="flex items-center justify-between text-xs mt-3 pt-2 border-t border-slate-100 text-slate-500">
                        <span>Paid: ₹{fees.paid_fees.toLocaleString('en-IN')}</span>
                        <Link to="/student/fees" className="text-blue-600 font-semibold hover:underline">Pay / History →</Link>
                    </div>
                </div>

                {/* Certificate Eligibility */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Certification</span>
                        <Award className="w-5 h-5 text-amber-500" />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
                            Eligible on Completion
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-3">Final Capstone &amp; Attendance verified</p>
                    <Link to="/student/certificates" className="text-xs text-blue-600 font-semibold hover:underline block mt-2">
                        View Certificate Status →
                    </Link>
                </div>
            </div>

            {/* 3. Two Column Details Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Cols: Upcoming Classes & Assessments */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Upcoming Classes */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">Upcoming Schedule &amp; Classes</h2>
                                <p className="text-xs text-slate-400">Classes scheduled for your batch this week</p>
                            </div>
                            <Link to="/student/timetable" className="text-xs font-semibold text-blue-600 hover:text-blue-800">
                                Full Timetable →
                            </Link>
                        </div>

                        <div className="space-y-3">
                            {upcoming_classes.map((cls, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50/50 transition border border-slate-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm">
                                            {cls.day.slice(0, 3)}
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800">{cls.subject}</p>
                                            <p className="text-xs text-slate-400">{cls.day} • Room: <span className="text-slate-600 font-medium">{cls.room}</span></p>
                                        </div>
                                    </div>
                                    <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
                                        {cls.time}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Upcoming Assessments */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">Upcoming Assessments &amp; Tests</h2>
                                <p className="text-xs text-slate-400">Scheduled evaluations and project milestones</p>
                            </div>
                            <Link to="/student/assessments" className="text-xs font-semibold text-blue-600 hover:text-blue-800">
                                View All →
                            </Link>
                        </div>

                        <div className="space-y-3">
                            {upcoming_assessments.map((a) => (
                                <div key={a.id} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center">
                                            <Target className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800">{a.title}</p>
                                            <p className="text-xs text-slate-400">Date: {a.date} • Duration: {a.duration}</p>
                                        </div>
                                    </div>
                                    <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
                                        {a.total_marks} Marks
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right 1 Col: Course & Trainer Info & Notifications */}
                <div className="space-y-6">
                    {/* Course & Batch Card */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                        <h2 className="text-sm font-bold text-slate-900 mb-3 uppercase tracking-wider">My Enrolment</h2>
                        <div className="space-y-3 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-slate-100">
                                <span className="text-slate-400">Course:</span>
                                <span className="font-semibold text-slate-800 text-right">{student.enrolled_course}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-slate-100">
                                <span className="text-slate-400">Batch Code:</span>
                                <span className="font-semibold text-slate-800">{student.batch}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-slate-100">
                                <span className="text-slate-400">Assigned Trainer:</span>
                                <span className="font-semibold text-blue-700">{student.trainer}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-slate-100">
                                <span className="text-slate-400">Duration:</span>
                                <span className="font-semibold text-slate-800">{student.course_duration}</span>
                            </div>
                            <div className="flex justify-between py-1.5">
                                <span className="text-slate-400">Enrolled On:</span>
                                <span className="font-semibold text-slate-800">{student.joining_date}</span>
                            </div>
                        </div>

                        <Link
                            to="/student/materials"
                            className="w-full mt-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 no-underline"
                        >
                            <FileDown className="w-4 h-4" />
                            <span>Download Learning Materials</span>
                        </Link>
                    </div>

                    {/* Recent Notifications */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Announcements</h2>
                            <Link to="/student/notifications" className="text-xs text-blue-600 hover:underline">All</Link>
                        </div>

                        <div className="space-y-3">
                            {recent_notifications.length === 0 ? (
                                <p className="text-xs text-slate-400 py-4 text-center">No new announcements today</p>
                            ) : (
                                recent_notifications.map(n => (
                                    <div key={n.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                                        <p className="text-xs font-bold text-slate-800">{n.title}</p>
                                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentDashboard;
