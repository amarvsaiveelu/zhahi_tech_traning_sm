import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';

const StatCard = ({ icon, label, value, color, trend }) => (
    <div className={`bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow`}>
        <div className="flex items-start justify-between">
            <div>
                <p className="text-slate-500 text-xs sm:text-sm font-medium">{label}</p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-800 mt-1">{value}</p>
                {trend && (
                    <p className={`text-xs mt-2 font-medium ${trend.up ? 'text-emerald-600' : 'text-red-500'}`}>
                        {trend.up ? '▲' : '▼'} {trend.text}
                    </p>
                )}
            </div>
            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-xl sm:text-2xl ${color}`}>
                {icon}
            </div>
        </div>
    </div>
);

const ActivityRow = ({ text, time, color }) => (
    <div className="flex items-center gap-3 py-3 border-b border-slate-50 last:border-0">
        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${color}`} />
        <p className="text-sm text-slate-700 flex-1">{text}</p>
        <span className="text-xs text-slate-400">{time}</span>
    </div>
);

const Dashboard = () => {
    const { user } = useAuth();
    const router = useRouter();

    const stats = [
        { icon: '🎓', label: 'Total Students', value: '0', color: 'bg-indigo-50', trend: { up: true, text: 'Enroll your first student' } },
        { icon: '👥', label: 'Total Staff', value: '1', color: 'bg-emerald-50', trend: { up: true, text: 'Active' } },
        { icon: '📚', label: 'Active Courses', value: '0', color: 'bg-amber-50', trend: { up: false, text: 'No courses yet' } },
        { icon: '💳', label: 'Fees Collected', value: '₹0', color: 'bg-rose-50', trend: { up: true, text: 'This month' } },
    ];

    const activities = [
        { text: 'System initialized successfully', time: 'Just now', color: 'bg-emerald-500' },
        { text: 'Admin account created', time: 'Today', color: 'bg-indigo-500' },
        { text: 'Database migrated to SQLite', time: 'Today', color: 'bg-amber-500' },
    ];

    return (
        <div>
            {/* Welcome Banner */}
            <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 rounded-2xl p-4 sm:p-6 mb-6 text-white shadow-lg shadow-indigo-200">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold">
                            Welcome back, {user?.first_name}! 👋
                        </h2>
                        <p className="text-indigo-200 mt-1 text-sm">
                            Here's what's happening at your institute today.
                        </p>
                    </div>
                    <div className="hidden sm:block text-5xl opacity-80">🏫</div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            {/* Lower Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Activity */}
                <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                    <h3 className="font-bold text-slate-800 mb-4">Recent Activity</h3>
                    {activities.map((a, i) => <ActivityRow key={i} {...a} />)}
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                    <h3 className="font-bold text-slate-800 mb-4">Quick Actions</h3>
                    <div className="flex flex-col gap-3">
                        {[
                            { label: 'Enroll Student', icon: '🎓', path: '/students', color: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100' },
                            { label: 'Add Staff', icon: '👤', path: '/staff', color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' },
                            { label: 'Create Course', icon: '📚', path: '/courses', color: 'bg-amber-50 text-amber-700 hover:bg-amber-100' },
                            { label: 'Mark Attendance', icon: '✅', path: '/attendance', color: 'bg-rose-50 text-rose-700 hover:bg-rose-100' },
                        ].map((action) => (
                            <button
                                key={action.label}
                                onClick={() => router.push(action.path)}
                                className={`flex items-center gap-3 p-3 rounded-xl font-medium text-sm transition-colors text-left ${action.color}`}
                            >
                                <span className="text-lg">{action.icon}</span>
                                {action.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
