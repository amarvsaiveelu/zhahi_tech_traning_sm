import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../services/api';
import {
    GraduationCap,
    Users,
    BookOpen,
    CalendarCheck,
    Briefcase,
    Activity,
    ArrowUpRight,
    TrendingUp,
    ShieldCheck,
    PhoneCall,
    CreditCard,
    Clock,
    CheckCircle2,
    UserPlus
} from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, trend, iconColor, bgAccent, to }) => {
    const content = (
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all h-full flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-slate-500 text-[11px] font-bold uppercase tracking-wider truncate">{label}</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5 tabular-nums">{value}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${bgAccent || 'bg-blue-50'} ${iconColor || 'text-blue-700'}`}>
                    <Icon className="w-5 h-5" />
                </div>
            </div>
            {trend && (
                <p className={`text-xs mt-3 font-medium flex items-center gap-1.5 ${trend.alert ? 'text-amber-700 font-semibold' : trend.up ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {trend.alert ? <Clock className="w-3.5 h-3.5 shrink-0" /> : trend.up ? <TrendingUp className="w-3.5 h-3.5 shrink-0" /> : null}
                    <span className="truncate">{trend.text}</span>
                </p>
            )}
        </div>
    );

    return to ? <Link to={to} className="block no-underline">{content}</Link> : content;
};

const Dashboard = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [counts, setCounts] = useState({
        students: 0,
        staff: 0,
        courses: 0,
        interns: 0,
        pendingPayments: 0,
        newAdmissions: 0,
        newCounseling: 0,
        totalCounseling: 0,
    });

    useEffect(() => {
        const fetchOverview = async () => {
            try {
                const [studRes, staffRes, courseRes, admStatsRes, counselRes, internRes] = await Promise.all([
                    api.get('/students/?limit=1').catch(() => ({ data: { total: 0 } })),
                    api.get('/staff/?limit=1').catch(() => ({ data: { total: 0 } })),
                    api.get('/courses/?limit=1').catch(() => ({ data: { total: 0 } })),
                    api.get('/admissions/stats/summary').catch(() => ({ data: {} })),
                    api.get('/counseling/?page=1&page_size=1').catch(() => ({ data: { stats: {} } })),
                    api.get('/internships/interns').catch(() => ({ data: [] })),
                ]);

                const cStats = counselRes.data?.stats || {};
                const aStats = admStatsRes.data || {};
                setCounts({
                    students: studRes.data?.total ?? (Array.isArray(studRes.data) ? studRes.data.length : 0),
                    staff: staffRes.data?.total ?? (Array.isArray(staffRes.data) ? staffRes.data.length : 0),
                    courses: courseRes.data?.total ?? (Array.isArray(courseRes.data) ? courseRes.data.length : 0),
                    interns: Array.isArray(internRes.data) ? internRes.data.length : 0,
                    pendingPayments: aStats.ready_for_provisioning ?? 0,
                    newAdmissions: aStats.new ?? 0,
                    newCounseling: cStats.New ?? 0,
                    totalCounseling: cStats.total ?? 0,
                });
            } catch {
                // silent fallback
            } finally {
                setLoading(false);
            }
        };
        fetchOverview();
    }, []);

    const stats = [
        {
            icon: GraduationCap,
            label: 'Total Students',
            value: loading ? '—' : counts.students,
            iconColor: 'text-blue-700',
            bgAccent: 'bg-blue-50',
            trend: { up: true, text: 'Active & enrolled cohorts' },
            to: '/students',
        },
        {
            icon: Briefcase,
            label: 'Active Interns',
            value: loading ? '—' : counts.interns,
            iconColor: 'text-indigo-700',
            bgAccent: 'bg-indigo-50',
            trend: { up: true, text: 'Batch & venue tracked' },
            to: '/internships',
        },
        {
            icon: CreditCard,
            label: 'Payment Verifications',
            value: loading ? '—' : counts.pendingPayments,
            iconColor: counts.pendingPayments > 0 ? 'text-amber-700' : 'text-emerald-700',
            bgAccent: counts.pendingPayments > 0 ? 'bg-amber-50' : 'bg-emerald-50',
            trend: counts.pendingPayments > 0
                ? { alert: true, text: `${counts.pendingPayments} awaiting Admin approval` }
                : { up: true, text: 'All submitted payments verified' },
            to: '/admissions',
        },
        {
            icon: PhoneCall,
            label: 'Counseling Leads',
            value: loading ? '—' : counts.totalCounseling,
            iconColor: 'text-teal-700',
            bgAccent: 'bg-teal-50',
            trend: counts.newCounseling > 0
                ? { alert: true, text: `${counts.newCounseling} new request(s) to contact` }
                : { up: true, text: 'All counseling leads addressed' },
            to: '/counseling',
        },
    ];

    const secondaryMetrics = [
        { label: 'Faculty & Staff', value: loading ? '—' : counts.staff, icon: Users, to: '/staff', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
        { label: 'Active Courses', value: loading ? '—' : counts.courses, icon: BookOpen, to: '/courses', color: 'text-blue-700 bg-blue-50 border-blue-200' },
        { label: 'New Enquiries', value: loading ? '—' : counts.newAdmissions, icon: UserPlus, to: '/admissions', color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
    ];

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Welcome Banner */}
            <div className="bg-gradient-to-br from-[#0B192C] via-[#13294B] to-[#0B192C] rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-slate-950/15 relative overflow-hidden">
                <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 text-xs font-semibold mb-3">
                            <ShieldCheck className="w-3.5 h-3.5 text-blue-300" />
                            <span>{user?.role?.name || 'Administrator'} Console</span>
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                            Welcome back, {user?.first_name || 'Admin'}!
                        </h2>
                        <p className="text-slate-300 text-xs sm:text-sm mt-1.5 max-w-2xl leading-relaxed">
                            Central operational overview for Zhahi Tech Training — monitor admissions, verify fee payments before issuing portal credentials, and manage counseling &amp; internship cohorts.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Link
                            to="/admissions"
                            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm transition shadow-md no-underline flex items-center gap-2"
                        >
                            <GraduationCap className="w-4 h-4" />
                            <span>Admissions Hub</span>
                            {counts.pendingPayments > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                                    {counts.pendingPayments}
                                </span>
                            )}
                        </Link>
                        <Link
                            to="/counseling"
                            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm transition border border-white/20 no-underline flex items-center gap-2"
                        >
                            <PhoneCall className="w-4 h-4" />
                            <span>Counseling Desk</span>
                        </Link>
                    </div>
                </div>

                <div className="pointer-events-none absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/10 rounded-full blur-2xl" />
                <div className="pointer-events-none absolute right-40 -top-10 w-48 h-48 bg-indigo-500/10 rounded-full blur-xl" />
            </div>

            {/* Primary KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            {/* Secondary Strip + Operations Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Operational Pipeline & Live Summary */}
                <div className="lg:col-span-2 bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/80 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                            <Activity className="w-4 h-4 text-blue-600" />
                            <span>Institute Operations &amp; Verification Gate</span>
                        </h3>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Live System Status
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {secondaryMetrics.map((m) => {
                            const MIcon = m.icon;
                            return (
                                <Link
                                    key={m.label}
                                    to={m.to}
                                    className="p-4 rounded-xl bg-slate-50/80 hover:bg-slate-100/80 border border-slate-200/70 transition flex items-center gap-3 no-underline"
                                >
                                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${m.color}`}>
                                        <MIcon className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-semibold text-slate-500 truncate">{m.label}</p>
                                        <p className="text-xl font-extrabold text-slate-900 tabular-nums">{m.value}</p>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>

                    <div className="divide-y divide-slate-100 text-xs">
                        <div className="flex items-center justify-between gap-3 py-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span className="text-slate-700 font-medium">
                                    Payment-Verified Credential Gate active: Student/Intern IDs &amp; passwords are generated only after Admin verification.
                                </span>
                            </div>
                            <Link to="/admissions" className="text-blue-700 font-semibold hover:underline shrink-0">
                                Review →
                            </Link>
                        </div>
                        <div className="flex items-center justify-between gap-3 py-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <PhoneCall className="w-4 h-4 text-teal-600 shrink-0" />
                                <span className="text-slate-700 font-medium">
                                    {counts.newCounseling > 0
                                        ? `${counts.newCounseling} new free counseling request(s) waiting for counselor outreach.`
                                        : 'Counseling queue is up to date.'}
                                </span>
                            </div>
                            <Link to="/counseling" className="text-blue-700 font-semibold hover:underline shrink-0">
                                Open →
                            </Link>
                        </div>
                        <div className="flex items-center justify-between gap-3 py-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <Briefcase className="w-4 h-4 text-indigo-600 shrink-0" />
                                <span className="text-slate-700 font-medium">
                                    Internship batches support venue tracking (Zhahi / LD / MR) across Admin &amp; HR portals.
                                </span>
                            </div>
                            <Link to="/internships" className="text-blue-700 font-semibold hover:underline shrink-0">
                                Manage →
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/80">
                    <h3 className="font-bold text-sm text-slate-900 mb-4 border-b border-slate-100 pb-3">
                        Operational Shortcuts
                    </h3>
                    <div className="flex flex-col gap-2.5">
                        {[
                            { label: 'Verify Payments & Admissions', icon: ShieldCheck, path: '/admissions' },
                            { label: 'Manage Counseling Leads', icon: PhoneCall, path: '/counseling' },
                            { label: 'All Students & Status', icon: GraduationCap, path: '/students' },
                            { label: 'Internships & Batch Venues', icon: Briefcase, path: '/internships' },
                            { label: 'Record Batch Attendance', icon: CalendarCheck, path: '/attendance' },
                            { label: 'Faculty & Staff Directory', icon: Users, path: '/staff' },
                        ].map((action) => {
                            const ActionIcon = action.icon;
                            return (
                                <Link
                                    key={action.label}
                                    to={action.path}
                                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-blue-50/70 border border-slate-100 hover:border-blue-200 text-xs font-semibold text-slate-700 hover:text-blue-900 transition-all no-underline"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <ActionIcon className="w-4 h-4 text-slate-500 shrink-0" />
                                        <span className="truncate">{action.label}</span>
                                    </div>
                                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
