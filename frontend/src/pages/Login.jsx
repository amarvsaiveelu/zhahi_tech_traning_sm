import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { FormField, Input, PasswordInput, FormButton } from '../components/FormUI';
import {
    ShieldCheck,
    Briefcase,
    Users,
    GraduationCap,
    Lock,
    Mail,
    ArrowRight,
    CheckCircle2,
    Building2,
    CalendarCheck,
    CreditCard,
    AlertCircle
} from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const userData = await login(email, password);
            const roleName = userData.role?.name;
            
            // Unified Role-Based Routing
            if (roleName === 'HR') {
                navigate('/hr/placements');
            } else if (roleName === 'Student') {
                navigate('/student/dashboard');
            } else if (roleName === 'Intern') {
                navigate('/intern/dashboard');
            } else {
                // Admin, SuperAdmin, Staff, Trainer
                navigate('/dashboard');
            }
        } catch (err) {
            const detail = err.response?.data?.detail;
            const message = typeof detail === 'string'
                ? detail
                : Array.isArray(detail)
                ? detail.map((d) => d?.msg).filter(Boolean).join(', ')
                : 'Failed to login. Please verify your credentials.';
            setError(message || 'Failed to login. Please verify your credentials.');
        } finally {
            setLoading(false);
        }
    };

    const fillCredentials = (demoEmail, demoPass) => {
        setEmail(demoEmail);
        setPassword(demoPass);
    };

    return (
        <div className="min-h-screen flex bg-[#F8FAFC] font-sans selection:bg-[#0B1F3A] selection:text-white">
            {/* Left Panel - Official Institute Navy & Gold Academic Branding */}
            <div
                className="hidden lg:flex flex-col justify-between gap-8 w-1/2 p-10 xl:p-12 text-white border-r border-slate-800 relative overflow-hidden"
                style={{ background: 'linear-gradient(155deg, #071426 0%, #0B1F3A 58%, #102A4C 100%)' }}
            >
                {/* Subtle architectural grid */}
                <div
                    className="absolute inset-0 opacity-[0.04]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #94A3B8 1px, transparent 1px), linear-gradient(to bottom, #94A3B8 1px, transparent 1px)',
                        backgroundSize: '48px 48px',
                    }}
                />
                <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

                <div className="relative z-10 flex items-center gap-3.5 pb-5 border-b border-slate-800/70">
                    <div className="bg-white px-2.5 py-1.5 rounded-xl shadow-md flex items-center justify-center">
                        <img
                            src="/zhahi-logo.png"
                            onError={(e) => { e.currentTarget.src = 'https://zhahi.in/wp-content/uploads/2024/03/ZHAHI-final-LOGO-1.png'; }}
                            alt="Zhahi Tech Training"
                            className="h-8 w-auto object-contain"
                        />
                    </div>
                    <div>
                        <span className="text-base font-extrabold tracking-wide block text-white">ZHAHI TECH TRAINING</span>
                        <p className="text-[10px] text-amber-400 font-bold tracking-[0.14em] uppercase mt-0.5">
                            Zhahi Info Tech &bull; Academic &amp; Career Campus
                        </p>
                    </div>
                </div>

                <div className="relative z-10 max-w-lg">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-bold tracking-[0.14em] uppercase mb-5">
                        <Building2 className="w-3.5 h-3.5 text-amber-400" />
                        <span>Official Campus &amp; Academic Portal</span>
                    </div>
                    <h2 className="text-3xl xl:text-4xl font-extrabold leading-tight mb-3 text-white tracking-tight">
                        Empowering Technical Excellence &amp; Careers
                    </h2>
                    <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-8">
                        Centralized academic portal for Students, Engineering Interns, Faculty Trainers, HR Placement Officers, and Institute Administration.
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { icon: GraduationCap, title: 'Student Learning Portal', sub: 'Courses, Attendance & Assessments' },
                            { icon: Briefcase, title: 'Internship Workspace', sub: 'Mentorship, Sprints & Reviews' },
                            { icon: Users, title: 'Placement & HR Cell', sub: 'Corporate Drives & Alumni Hiring' },
                            { icon: ShieldCheck, title: 'Faculty & Campus ERP', sub: 'Batches, Schedules & Records' },
                        ].map((f) => {
                            const IconComponent = f.icon;
                            return (
                                <div
                                    key={f.title}
                                    className="group p-4 rounded-xl bg-[#0F294A]/75 border border-[#1E3A5F] hover:border-amber-400/45 hover:-translate-y-0.5 transition-all duration-200"
                                >
                                    <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/25 flex items-center justify-center text-amber-300 mb-2.5 group-hover:bg-amber-500/25 transition-colors">
                                        <IconComponent className="w-4 h-4" />
                                    </div>
                                    <p className="text-xs font-bold text-white leading-snug">{f.title}</p>
                                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{f.sub}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="relative z-10 text-xs text-slate-400 border-t border-slate-800/80 pt-4 flex items-center justify-between">
                    <span>Bungalowmedu, Theni &bull; Tamil Nadu</span>
                    <Link to="/" className="text-amber-300 hover:text-amber-200 font-semibold no-underline">
                        &larr; Back to Institute Website
                    </Link>
                </div>
            </div>

            {/* Right Panel - Clean Academic Sign-In Card */}
            <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-10">
                <div className="max-w-md w-full mx-auto bg-white rounded-2xl border border-slate-200/90 shadow-xl shadow-slate-900/5 p-7 sm:p-9">
                    {/* Mobile Brand Header */}
                    <div className="flex lg:hidden items-center gap-2.5 mb-6 pb-4 border-b border-slate-100">
                        <img src="/zhahi-logo.png" alt="Zhahi Tech Training" className="h-7 w-auto object-contain" />
                        <span className="text-sm font-extrabold text-[#0B1F3A]">Zhahi Tech Training</span>
                    </div>

                    {/* Header */}
                    <div className="mb-6">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#1E3A8A] mb-1.5">
                            Institute Sign In
                        </p>
                        <h1 className="text-2xl font-extrabold text-[#0B1F3A] tracking-tight">
                            Welcome to Zhahi Portal
                        </h1>
                        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                            Sign in with your registered institute credentials to access your role dashboard.
                        </p>
                    </div>

                    {error && (
                        <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <FormField label="Registered Email Address" required icon={Mail}>
                            <Input
                                id="email"
                                type="email"
                                required
                                hasIcon
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="name@zhahitech.com"
                            />
                        </FormField>

                        <FormField label="Password" required icon={Lock}>
                            <PasswordInput
                                id="password"
                                required
                                hasIcon
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="••••••••••••"
                            />
                        </FormField>

                        <FormButton
                            id="login-btn"
                            type="submit"
                            variant="primary"
                            loading={loading}
                            icon={ArrowRight}
                            className="w-full mt-2 !bg-[#0B1F3A] hover:!bg-[#13315C]"
                        >
                            {loading ? 'Verifying Credentials...' : 'Sign In to Campus Portal'}
                        </FormButton>
                    </form>

                    {/* Quick Role Directory for Testing */}
                    <div className="mt-6 pt-5 border-t border-slate-100">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                Quick Role Access (Demo)
                            </p>
                            <span className="text-[10px] font-mono text-slate-400">Pass: admin123</span>
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                            {[
                                { label: 'Student', email: 'student.demo@zhahitech.com' },
                                { label: 'Intern', email: 'intern@zhahitech.com' },
                                { label: 'Staff', email: 'staff@zhahitech.com' },
                                { label: 'HR', email: 'hr@zhahitech.com' },
                                { label: 'Admin', email: 'admin@zhahitech.com' },
                            ].map((item) => (
                                <button
                                    key={item.label}
                                    type="button"
                                    onClick={() => fillCredentials(item.email, 'admin123')}
                                    className="px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-semibold text-[#0B1F3A] hover:bg-[#EFF6FF] hover:border-[#BFDBFE] transition cursor-pointer text-center"
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Footer Nav */}
                    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <Link to="/" className="hover:text-[#0B1F3A] transition font-medium">&larr; Back to Home</Link>
                        <a href="/#programs" className="hover:text-[#0B1F3A] transition font-medium">Explore Courses</a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
