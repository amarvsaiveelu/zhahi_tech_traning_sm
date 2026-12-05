import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const menuItems = [
    {
        group: 'Main',
        items: [
            { text: 'Dashboard', icon: '🏠', path: '/dashboard' },
        ]
    },
    {
        group: 'Academic',
        items: [
            { text: 'Students', icon: '🎓', path: '/students', adminOnly: true },
            { text: 'Staff', icon: '👥', path: '/staff', adminOnly: true },
            { text: 'Courses', icon: '📚', path: '/courses', adminOnly: true },
            { text: 'Batches', icon: '🗂️', path: '/batches' },
        ]
    },
    {
        group: 'Operations',
        items: [
            { text: 'Attendance', icon: '✅', path: '/attendance' },
            { text: 'Staff Attendance', icon: '🕐', path: '/staff-attendance' },
            { text: 'Attendance Report', icon: '📊', path: '/staff-attendance-report' },
            { text: 'Staff Profiles', icon: '👤', path: '/staff-profile' },
            { text: 'Fees', icon: '💳', path: '/fees', adminOnly: true },
            { text: 'Leaves', icon: '📋', path: '/leaves' },
            { text: 'Daily Tasks', icon: '📝', path: '/assignments' },
        ]
    },
    {
        group: 'AI & Reports',
        items: [
            { text: 'AI Insights', icon: '🤖', path: '/ai-insights', adminOnly: true },
            { text: 'Reports', icon: '📊', path: '/reports', adminOnly: true },
        ]
    }
];

const SidebarLayout = ({ children }) => {
    const { user, logout } = useAuth();
    const pathname = usePathname();
    const router = useRouter();
    const [sidebarOpen, setSidebarOpen] = React.useState(false);
    const [notifOpen, setNotifOpen] = React.useState(false);
    const [notifications, setNotifications] = React.useState([]);
    const [unreadCount, setUnreadCount] = React.useState(0);
    const notifRef = useRef(null);

    const isAdmin = user?.role?.name === 'SuperAdmin' || user?.role?.name === 'Admin'
        || (user?.role?.permissions || []).includes('*');

    const fetchNotifications = useCallback(async () => {
        try {
            const res = await api.get('/notifications/');
            setNotifications(res.data.notifications || []);
            setUnreadCount(res.data.unread_count || 0);
        } catch { /* silent */ }
    }, []);

    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    useEffect(() => {
        const handleClick = (e) => {
            if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const handleMarkRead = async (notifId) => {
        try { await api.put(`/notifications/${notifId}/read`); fetchNotifications(); }
        catch { /* silent */ }
    };

    const handleMarkAllRead = async () => {
        try { await api.put('/notifications/read-all'); fetchNotifications(); }
        catch { /* silent */ }
    };

    const handleLogout = () => {
        logout();
        router.push('/login');
    };

    const isActive = (path) => pathname.startsWith(path);

    const SidebarContent = () => (
        <div className="flex flex-col h-full">
            <div className="px-6 py-5 border-b border-indigo-800/50">
                <div className="flex items-center gap-3">
                    <img src="/logo.png" alt="Logo" className="w-9 h-9 rounded-xl object-contain shadow-lg bg-white p-0.5" />
                    <div>
                        <p className="text-white font-bold text-sm leading-tight">Zhahi Tech Training</p>
                        <p className="text-indigo-300 text-xs">ERP System</p>
                    </div>
                </div>
            </div>

            <nav className="flex-1 px-3 py-4 overflow-y-auto scrollbar-thin">
                {menuItems.map((group) => {
                    const visibleItems = group.items.filter(item => !item.adminOnly || isAdmin);
                    if (visibleItems.length === 0) return null;
                    return (
                        <div key={group.group} className="mb-5">
                            <p className="text-indigo-400 text-xs font-semibold uppercase tracking-widest px-3 mb-2">
                                {group.group}
                            </p>
                            {visibleItems.map((item) => (
                                <Link
                                    key={item.path}
                                    href={item.path}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 transition-all duration-200 no-underline
                                        ${isActive(item.path)
                                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/50'
                                            : 'text-indigo-200 hover:bg-indigo-800/60 hover:text-white'
                                        }`}
                                >
                                    <span className="text-lg w-6 text-center">{item.icon}</span>
                                    <span className="text-sm font-medium">{item.text}</span>
                                    {isActive(item.path) && (
                                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-300" />
                                    )}
                                </Link>
                            ))}
                        </div>
                    );
                })}
            </nav>

            <div className="p-3 border-t border-indigo-800/50">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-indigo-800/40">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-pink-400 to-indigo-500 flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-sm font-bold">
                            {user?.first_name?.[0]}{user?.last_name?.[0]}
                        </span>
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-semibold truncate">
                            {user?.first_name} {user?.last_name}
                        </p>
                        <p className="text-indigo-300 text-xs truncate">{user?.role?.name}</p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="text-indigo-300 hover:text-red-400 transition-colors p-1"
                        title="Logout"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden">
            <aside className="hidden md:flex w-64 flex-col bg-gradient-to-b from-indigo-900 to-indigo-950 flex-shrink-0">
                <SidebarContent />
            </aside>

            {sidebarOpen && (
                <div className="md:hidden fixed inset-0 z-50 flex">
                    <div className="w-64 flex flex-col bg-gradient-to-b from-indigo-900 to-indigo-950">
                        <SidebarContent />
                    </div>
                    <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
                </div>
            )}

            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 flex-shrink-0">
                    <div className="flex items-center gap-4">
                        <button
                            className="md:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                            onClick={() => setSidebarOpen(true)}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                        <div>
                            <h1 className="text-slate-800 font-semibold text-base leading-tight">
                                {menuItems.flatMap(g => g.items.filter(i => !i.adminOnly || isAdmin)).find(m => isActive(m.path))?.text || 'Zhahi Tech Training'}
                            </h1>
                            <p className="text-slate-400 text-xs">
                                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3" ref={notifRef}>
                        <div className="relative">
                            <button onClick={() => { setNotifOpen(!notifOpen); if (!notifOpen) fetchNotifications(); }}
                                className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                </svg>
                                {unreadCount > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md shadow-red-200" style={{ minWidth: '18px', minHeight: '18px' }}>
                                        {unreadCount > 9 ? '9+' : unreadCount}
                                    </span>
                                )}
                            </button>
                            {notifOpen && (
                                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 max-h-[70vh] flex flex-col">
                                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
                                        <p className="text-sm font-bold text-slate-700">Notifications</p>
                                        {unreadCount > 0 && (
                                            <button onClick={handleMarkAllRead} className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold transition">
                                                Mark all read
                                            </button>
                                        )}
                                    </div>
                                    <div className="overflow-y-auto flex-1">
                                        {notifications.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 mb-2 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                                </svg>
                                                <p className="text-sm font-medium">No notifications</p>
                                            </div>
                                        ) : notifications.map((n, idx) => (
                                            <button key={n.id} onClick={() => handleMarkRead(n.id)}
                                                className={`w-full text-left px-4 py-3 border-b border-slate-50 hover:bg-indigo-50/50 transition flex items-start gap-3 ${!n.is_read ? 'bg-indigo-50/30' : ''}`}>
                                                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                                                    n.type === 'task' ? 'bg-purple-100 text-purple-600' :
                                                    n.type === 'leave' ? 'bg-amber-100 text-amber-600' :
                                                    n.type === 'enrollment' ? 'bg-emerald-100 text-emerald-600' :
                                                    'bg-slate-100 text-slate-500'
                                                }`}>
                                                    {n.type === 'task' ? '📋' : n.type === 'leave' ? '📅' : n.type === 'enrollment' ? '🎓' : '🔔'}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-sm ${n.is_read ? 'text-slate-600' : 'text-slate-800 font-semibold'}`}>{n.title}</p>
                                                    <p className="text-xs text-slate-400 mt-0.5 truncate">{n.message}</p>
                                                    <p className="text-[10px] text-slate-300 mt-1">{new Date(n.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                                                </div>
                                                {!n.is_read && <span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0 mt-2" />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                            <span className="text-white text-xs font-bold">
                                {user?.first_name?.[0]}{user?.last_name?.[0]}
                            </span>
                        </div>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto p-4 md:p-6">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default SidebarLayout;
