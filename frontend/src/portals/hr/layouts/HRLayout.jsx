import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../services/api';
import {
    Briefcase,
    Megaphone,
    Users,
    Award,
    ShieldCheck,
    Lock,
    LogOut,
    Menu,
    Video,
    PhoneCall,
    GraduationCap,
    Building2
} from 'lucide-react';

const hrNavItems = [
    { text: 'Placement Hub', icon: Briefcase, path: '/hr/placements' },
    { text: 'Students', icon: GraduationCap, path: '/hr/students' },
    { text: 'Interns', icon: Building2, path: '/hr/internships' },
    { text: 'Counseling', icon: PhoneCall, path: '/hr/counseling' },
    { text: 'Recorded Classes', icon: Video, path: '/hr/recordings' },
    { text: 'Job Drives', icon: Megaphone, path: '/hr/jobs' },
    { text: 'Applicants Pipeline', icon: Users, path: '/hr/applicants' },
    { text: 'Placed Students', icon: Award, path: '/hr/placed' },
    { text: 'Access & Approvals', icon: ShieldCheck, path: '/hr/approvals' },
    { text: 'Change Password', icon: Lock, path: '/hr/change-password' },
];

const HRLayout = ({ children }) => {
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
        sessionStorage.setItem('hr_sidebar_scroll', String(e.target.scrollTop));
    };

    useEffect(() => {
        const savedScroll = sessionStorage.getItem('hr_sidebar_scroll');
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

    const isActive = (path) => {
        if (path === '/hr/placements' && (location.pathname === '/hr' || location.pathname === '/hr/dashboard')) return true;
        return location.pathname === path;
    };

    const renderSidebarContent = () => (
        <div className="flex flex-col h-full bg-[#0B192C] text-slate-100 border-r border-slate-800">
            {/* Branding Header */}
            <div className="px-5 py-4 border-b border-slate-800/80">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-md shadow-slate-950">
                        <Briefcase className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                        <p className="text-white font-bold text-sm leading-tight tracking-wide">HR &amp; Career Portal</p>
                        <p className="text-blue-300 text-xs font-medium">Zhahi Tech Placements</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav 
                ref={navRef} 
                onScroll={handleNavScroll} 
                className="flex-1 px-3 py-4 overflow-y-auto space-y-1 scrollbar-thin"
            >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 mb-2">
                    Placement Operations
                </div>
                {hrNavItems.map((item) => {
                    const active = isActive(item.path);
                    const IconComponent = item.icon;
                    return (
                        <Link
                            key={item.path}
                            ref={active ? activeItemRef : null}
                            to={item.path}
                            onClick={() => {
                                if (navRef.current) {
                                    sessionStorage.setItem('hr_sidebar_scroll', String(navRef.current.scrollTop));
                                }
                                setSidebarOpen(false);
                            }}
                            className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all no-underline ${
                                active
                                    ? 'bg-blue-600 text-white shadow-xs font-semibold'
                                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                            }`}
                        >
                            <span className="w-5 flex items-center justify-center">
                                <IconComponent className={`w-4 h-4 transition-colors ${active ? 'text-white' : 'text-slate-400 group-hover:text-blue-300'}`} />
                            </span>
                            <span className="truncate">{item.text}</span>
                            {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-300" />}
                        </Link>
                    );
                })}

                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-950/40 hover:text-rose-200 transition-all text-left mt-6 cursor-pointer"
                >
                    <span className="w-5 flex items-center justify-center">
                        <LogOut className="w-4 h-4 text-rose-400" />
                    </span>
                    <span>Sign Out</span>
                </button>
            </nav>

            {/* HR User Card */}
            <div className="p-3 border-t border-slate-800">
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
                    <div className="w-8 h-8 rounded-full bg-blue-700 flex items-center justify-center font-bold text-xs text-white">
                        {user?.first_name?.[0] || 'H'}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-white text-xs font-semibold truncate">{user?.first_name || 'HR Manager'} {user?.last_name || ''}</p>
                        <p className="text-blue-300 text-[10px] truncate">{user?.email || 'hr@zhahitech.com'}</p>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="flex h-screen bg-[#F8FAFC] overflow-hidden font-sans">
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
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-900 border border-blue-200">
                                    HR Portal
                                </span>
                                <h1 className="text-slate-800 font-bold text-sm sm:text-base">
                                    Zhahi Placements &amp; Career Cell
                                </h1>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                            <div className="w-8 h-8 rounded-full bg-[#0B192C] text-white font-bold text-xs flex items-center justify-center">
                                {user?.first_name?.[0] || 'H'}
                            </div>
                            <span className="text-xs font-semibold text-slate-700 hidden sm:inline">{user?.first_name || 'HR Team'}</span>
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

export default HRLayout;
