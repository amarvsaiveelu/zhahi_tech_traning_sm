import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
    LayoutDashboard,
    UserPlus,
    GraduationCap,
    Building2,
    Users,
    BookOpen,
    Layers,
    CalendarCheck,
    Clock,
    BarChart3,
    User,
    CreditCard,
    CalendarDays,
    CheckSquare,
    ShieldCheck,
    Briefcase,
    Sparkles,
    FileBarChart,
    LogOut,
    Bell,
    Menu,
    X,
    Inbox,
    Mail,
    FileText,
    PhoneCall
} from 'lucide-react';

const menuItems = [
    {
        group: 'Main',
        items: [
            { text: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
        ]
    },
    {
        group: 'Academic',
        items: [
            { text: 'Counseling', icon: PhoneCall, path: '/counseling', adminOnly: true },
            { text: 'Admissions', icon: UserPlus, path: '/admissions', adminOnly: true },
            { text: 'Students', icon: GraduationCap, path: '/students' },
            { text: 'Internships', icon: Building2, path: '/internships' },
            { text: 'Staff', icon: Users, path: '/staff', adminOnly: true },
            { text: 'Courses', icon: BookOpen, path: '/courses', adminOnly: true },
            { text: 'Batches', icon: Layers, path: '/batches' },
        ]
    },
    {
        group: 'Operations',
        items: [
            { text: 'Attendance', icon: CalendarCheck, path: '/attendance' },
            { text: 'Staff Attendance', icon: Clock, path: '/staff-attendance' },
            { text: 'Attendance Report', icon: BarChart3, path: '/staff-attendance-report' },
            { text: 'Staff Profiles', icon: User, path: '/staff-profile' },
            { text: 'Fees', icon: CreditCard, path: '/fees', adminOnly: true },
            { text: 'Leaves', icon: CalendarDays, path: '/leaves' },
            { text: 'Daily Tasks', icon: CheckSquare, path: '/assignments' },
            { text: 'Access & Approvals', icon: ShieldCheck, path: '/admin/approvals' },
        ]
    },
    {
        group: 'Career & Placements',
        items: [
            { text: 'Placement Support', icon: Briefcase, path: '/admin/placements' },
        ]
    },
    {
        group: 'AI & Reports',
        items: [
            { text: 'AI Insights', icon: Sparkles, path: '/ai-insights', adminOnly: true },
            { text: 'Reports', icon: FileBarChart, path: '/reports', adminOnly: true },
        ]
    }
];

const SidebarLayout = ({ children }) => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const notifRef = useRef(null);

    const navRef = useRef(null);
    const activeItemRef = useRef(null);
    const mainRef = useRef(null);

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
        const interval = setInterval(fetchNotifications, 10000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    useEffect(() => {
        const handleClick = (e) => {
            if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const handleNavScroll = (e) => {
        sessionStorage.setItem('admin_sidebar_scroll', String(e.target.scrollTop));
    };

    // Keep sidebar stopped at selected section, reset main scroll to top
    useEffect(() => {
        const savedScroll = sessionStorage.getItem('admin_sidebar_scroll');
        if (savedScroll !== null && navRef.current) {
            navRef.current.scrollTop = Number(savedScroll);
        } else if (activeItemRef.current) {
            activeItemRef.current.scrollIntoView({ block: 'nearest' });
        }
        if (mainRef.current) {
            mainRef.current.scrollTop = 0;
        }
    }, [location.pathname]);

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
        navigate('/login');
    };

    const isActive = (path) => location.pathname === path || (path !== '/dashboard' && location.pathname.startsWith(path));

    const renderSidebarContent = () => (
        <div className="flex flex-col h-full bg-[#0B192C] text-slate-100 border-r border-slate-800">
            {/* Logo */}
            <div className="px-6 py-5 border-b border-slate-800/80">
                <div className="flex items-center gap-3">
                    <img src="/logo.png" alt="Logo" className="w-9 h-9 rounded-xl object-contain shadow-md bg-white p-0.5" />
                    <div>
                        <p className="text-white font-bold text-sm leading-tight tracking-wide">Zhahi Tech Training</p>
                        <p className="text-blue-300 text-xs font-medium">ERP &amp; Management</p>
                    </div>
                </div>
            </div>

            {/* Nav */}
            <nav 
                ref={navRef} 
                onScroll={handleNavScroll} 
                className="flex-1 px-3 py-4 overflow-y-auto space-y-4 scrollbar-thin"
            >
                {menuItems.map((group) => {
                    const visibleItems = group.items.filter(item => !item.adminOnly || isAdmin);
                    if (visibleItems.length === 0) return null;
                    return (
                        <div key={group.group} className="mb-2">
                            <p className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider px-3 mb-1.5">
                                {group.group}
                            </p>
                            {visibleItems.map((item) => {
                                const active = isActive(item.path);
                                const IconComponent = item.icon;
                                return (
                                    <Link
                                        key={item.path}
                                        ref={active ? activeItemRef : null}
                                        to={item.path}
                                        onClick={() => {
                                            if (navRef.current) {
                                                sessionStorage.setItem('admin_sidebar_scroll', String(navRef.current.scrollTop));
                                            }
                                            setSidebarOpen(false);
                                        }}
                                        className={`group flex items-center gap-3 px-3 py-2 rounded-xl mb-1 transition-all duration-200 no-underline text-xs ${
                                            active
                                                ? 'bg-blue-600 text-white font-semibold shadow-xs'
                                                : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                                        }`}
                                    >
                                        <span className="w-5 flex items-center justify-center">
                                            <IconComponent className={`w-4 h-4 transition-colors ${active ? 'text-white' : 'text-slate-400 group-hover:text-blue-300'}`} />
                                        </span>
                                        <span className="font-medium truncate">{item.text}</span>
                                        {active && (
                                            <span className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-300" />
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    );
                })}
            </nav>

            {/* User Card */}
            <div className="p-3 border-t border-slate-800">
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 text-white text-xs font-bold">
                        {user?.first_name?.[0]}{user?.last_name?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-white text-xs font-semibold truncate">
                            {user?.first_name} {user?.last_name}
                        </p>
                        <p className="text-blue-300 text-[10px] truncate">{user?.role?.name}</p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="text-slate-400 hover:text-rose-400 transition-colors p-1 cursor-pointer"
                        title="Logout"
                    >
                        <LogOut className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="flex h-screen bg-[#F8FAFC] overflow-hidden font-sans">
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex w-64 flex-col flex-shrink-0 shadow-lg z-20">
                {renderSidebarContent()}
            </aside>

            {/* Mobile Sidebar Overlay */}
            {sidebarOpen && (
                <div className="md:hidden fixed inset-0 z-50 flex">
                    <div className="w-64 flex flex-col h-full shadow-2xl">
                        {renderSidebarContent()}
                    </div>
                    <div className="flex-1 bg-black/60 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
                </div>
            )}

            {/* Main Area */}
            <div className="flex-1 flex flex-col overflow-hidden min-w-0">
                {/* Top Bar */}
                <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 flex-shrink-0 z-10">
                    <div className="flex items-center gap-4">
                        <button
                            className="md:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                            onClick={() => setSidebarOpen(true)}
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-900 border border-blue-200">
                                    {user?.role?.name || 'Staff'}
                                </span>
                                <h1 className="text-slate-800 font-bold text-sm sm:text-base leading-tight">
                                    {menuItems.flatMap(g => g.items.filter(i => !i.adminOnly || isAdmin)).find(m => isActive(m.path))?.text || 'Zhahi Tech Training'}
                                </h1>
                            </div>
                            <p className="text-slate-400 text-[11px] mt-0.5">
                                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3" ref={notifRef}>
                        <div className="relative">
                            <button onClick={() => { setNotifOpen(!notifOpen); if (!notifOpen) fetchNotifications(); }}
                                className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer">
                                <Bell className="w-5 h-5 text-slate-600" />
                                {unreadCount > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs" style={{ minWidth: '18px', minHeight: '18px' }}>
                                        {unreadCount > 9 ? '9+' : unreadCount}
                                    </span>
                                )}
                            </button>
                            {notifOpen && (
                                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 max-h-[70vh] flex flex-col">
                                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
                                        <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">Admin Notifications</p>
                                        {unreadCount > 0 && (
                                            <button onClick={handleMarkAllRead} className="text-xs text-blue-700 hover:text-blue-900 font-semibold transition cursor-pointer">
                                                Mark all read
                                            </button>
                                        )}
                                    </div>
                                    <div className="overflow-y-auto flex-1">
                                        {notifications.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                                                <Inbox className="w-8 h-8 mb-2 text-slate-300" />
                                                <p className="text-xs font-medium text-slate-500">No new notifications</p>
                                            </div>
                                        ) : notifications.map((n) => (
                                            <button key={n.id} onClick={() => handleMarkRead(n.id)}
                                                className={`w-full text-left px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition flex items-start gap-3 ${!n.is_read ? 'bg-blue-50/40' : ''}`}>
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold">
                                                    {n.type === 'enrollment' ? <GraduationCap className="w-4 h-4 text-blue-600" /> : n.type === 'enquiry' ? <Mail className="w-4 h-4 text-amber-600" /> : n.type === 'admission_payment' ? <CreditCard className="w-4 h-4 text-emerald-600" /> : n.type === 'leave' ? <CalendarDays className="w-4 h-4 text-purple-600" /> : <Bell className="w-4 h-4 text-slate-600" />}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-xs ${n.is_read ? 'text-slate-600' : 'text-slate-900 font-bold'}`}>{n.title}</p>
                                                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">{n.message}</p>
                                                    <p className="text-[10px] text-slate-400 mt-1">{new Date(n.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                                                </div>
                                                {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0 mt-2" />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="w-8 h-8 rounded-full bg-[#0B192C] text-white flex items-center justify-center text-xs font-bold">
                            {user?.first_name?.[0]}{user?.last_name?.[0]}
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main ref={mainRef} className="flex-1 overflow-y-auto p-4 md:p-6 min-w-0">
                    {children || <Outlet />}
                </main>
            </div>
        </div>
    );
};

export default SidebarLayout;
