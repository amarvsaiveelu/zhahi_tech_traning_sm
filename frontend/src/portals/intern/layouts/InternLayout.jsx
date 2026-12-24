import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../services/api';
import {
    LayoutDashboard,
    User,
    Building2,
    UserCheck,
    CheckSquare,
    Laptop,
    Calendar,
    BarChart2,
    BookOpen,
    Clock,
    TrendingUp,
    CalendarDays,
    MessageSquare,
    Award,
    Bell,
    Wrench,
    Lock,
    LogOut,
    Menu,
    Zap
} from 'lucide-react';

const internNavGroups = [
    {
        label: 'Workspace',
        items: [
            { text: 'Dashboard', icon: LayoutDashboard, path: '/intern/dashboard' },
            { text: 'My Profile', icon: User, path: '/intern/profile' },
            { text: 'Internship Details', icon: Building2, path: '/intern/details' },
            { text: 'My Mentor', icon: UserCheck, path: '/intern/mentor' },
        ],
    },
    {
        label: 'Engineering & Reports',
        items: [
            { text: 'Task Management', icon: CheckSquare, path: '/intern/tasks' },
            { text: 'Project Workspace', icon: Laptop, path: '/intern/projects' },
            { text: 'Daily Reports', icon: Calendar, path: '/intern/daily-reports' },
            { text: 'Weekly Reports', icon: BarChart2, path: '/intern/weekly-reports' },
            { text: 'Learning Resources', icon: BookOpen, path: '/intern/resources' },
        ],
    },
    {
        label: 'Attendance & Evaluation',
        items: [
            { text: 'Attendance', icon: Clock, path: '/intern/attendance' },
            { text: 'Performance & Evaluation', icon: TrendingUp, path: '/intern/evaluation' },
            { text: 'Meeting Schedule', icon: CalendarDays, path: '/intern/meetings' },
            { text: 'Feedback', icon: MessageSquare, path: '/intern/feedback' },
            { text: 'Certificate', icon: Award, path: '/intern/certificate' },
        ],
    },
    {
        label: 'Account & Support',
        items: [
            { text: 'Notifications', icon: Bell, path: '/intern/notifications' },
            { text: 'Support / Helpdesk', icon: Wrench, path: '/intern/support' },
            { text: 'Change Password', icon: Lock, path: '/intern/change-password' },
        ],
    },
];
const internNavItems = internNavGroups.flatMap(g => g.items);

const InternLayout = ({ children }) => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    const navRef = useRef(null);
    const activeItemRef = useRef(null);
    const mainRef = useRef(null);

    useEffect(() => {
        const fetchNotifs = async () => {
            try {
                const res = await api.get('/notifications/');
                setUnreadCount(res.data.unread_count || 0);
            } catch {
                // silent
            }
        };
        fetchNotifs();
    }, []);

    const handleNavScroll = (e) => {
        sessionStorage.setItem('intern_sidebar_scroll', String(e.target.scrollTop));
    };

    // Keep sidebar stopped at selected section, reset main scroll to top
    useEffect(() => {
        const savedScroll = sessionStorage.getItem('intern_sidebar_scroll');
        if (savedScroll !== null && navRef.current) {
            navRef.current.scrollTop = Number(savedScroll);
        } else if (activeItemRef.current) {
            activeItemRef.current.scrollIntoView({ block: 'nearest' });
        }
        if (mainRef.current) {
            mainRef.current.scrollTop = 0;
        }
    }, [location.pathname]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const isActive = (path) => location.pathname === path;

    const renderSidebarContent = () => (
        <div
            className="flex flex-col h-full text-slate-100 border-r border-slate-800"
            style={{ background: 'linear-gradient(180deg, #071426 0%, #0B1F3A 100%)' }}
        >
            {/* Intern Portal Branding */}
            <div className="px-5 py-4 border-b border-slate-800/80">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shadow-md shadow-slate-950">
                        <Laptop className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-white font-extrabold text-sm leading-tight tracking-wide">Intern Workspace</p>
                        <p className="text-emerald-300 text-[10px] font-bold tracking-wider uppercase mt-0.5">Zhahi R&amp;D Labs</p>
                    </div>
                </div>
            </div>

            {/* Categorized Navigation (Strictly NO Placement Support) */}
            <nav
                ref={navRef}
                onScroll={handleNavScroll}
                className="flex-1 px-3 py-3 overflow-y-auto space-y-4 scrollbar-thin"
            >
                {internNavGroups.map((group) => (
                    <div key={group.label} className="space-y-0.5">
                        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400/80">
                            {group.label}
                        </p>
                        {group.items.map((item) => {
                            const active = isActive(item.path);
                            const IconComponent = item.icon;
                            return (
                                <Link
                                    key={item.path}
                                    ref={active ? activeItemRef : null}
                                    to={item.path}
                                    onClick={() => {
                                        if (navRef.current) {
                                            sessionStorage.setItem('intern_sidebar_scroll', String(navRef.current.scrollTop));
                                        }
                                        setSidebarOpen(false);
                                    }}
                                    className={`group flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all no-underline ${
                                        active
                                            ? 'bg-[#163661] text-white border border-[#2A548E] shadow-xs font-semibold'
                                            : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                                    }`}
                                >
                                    <span className="w-5 flex items-center justify-center">
                                        <IconComponent className={`w-4 h-4 transition-colors ${active ? 'text-emerald-300' : 'text-slate-400 group-hover:text-emerald-200'}`} />
                                    </span>
                                    <span className="truncate">{item.text}</span>
                                    {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                                </Link>
                            );
                        })}
                    </div>
                ))}

                {/* Logout Item */}
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-950/40 hover:text-rose-200 transition-all text-left mt-2 cursor-pointer"
                >
                    <span className="w-5 flex items-center justify-center">
                        <LogOut className="w-4 h-4 text-rose-400" />
                    </span>
                    <span>Sign Out</span>
                </button>
            </nav>

            {/* Intern User Badge */}
            <div className="p-3 border-t border-slate-800">
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
                    {user?.photo_url ? (
                        <img
                            src={user.photo_url}
                            alt={user?.first_name || 'Intern'}
                            className="w-8 h-8 rounded-full object-cover border border-blue-400/50"
                        />
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-xs text-white">
                            {user?.first_name?.[0] || 'I'}
                        </div>
                    )}
                    <div className="flex-1 min-w-0">
                        <p className="text-white text-xs font-semibold truncate">{user?.first_name} {user?.last_name}</p>
                        <p className="text-blue-300 text-[10px] truncate">Engineering Intern</p>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="flex h-dvh bg-[#F8FAFC] overflow-hidden font-sans">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex w-64 flex-col flex-shrink-0 shadow-lg z-20">
                {renderSidebarContent()}
            </aside>

            {/* Mobile Drawer */}
            {sidebarOpen && (
                <div className="lg:hidden fixed inset-0 z-50 flex">
                    <div className="w-64 flex flex-col h-full shadow-2xl">
                        {renderSidebarContent()}
                    </div>
                    <div className="flex-1 bg-black/60 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
                </div>
            )}

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden min-w-0">
                {/* Header */}
                <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 flex-shrink-0 z-10 shadow-xs">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-900 border border-blue-200">
                                    Intern Portal
                                </span>
                                <h1 className="text-slate-800 font-bold text-sm sm:text-base">
                                    {internNavItems.find(i => isActive(i.path))?.text || 'Intern Portal'}
                                </h1>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                            {user?.photo_url ? (
                                <img
                                    src={user.photo_url}
                                    alt={user?.first_name || 'Intern'}
                                    className="w-8 h-8 rounded-full object-cover border border-slate-200"
                                />
                            ) : (
                                <div className="w-8 h-8 rounded-full bg-[#0B192C] text-white font-bold text-xs flex items-center justify-center">
                                    {user?.first_name?.[0] || 'I'}
                                </div>
                            )}
                            <span className="text-xs font-semibold text-slate-700 hidden sm:inline">{user?.first_name}</span>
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

export default InternLayout;
