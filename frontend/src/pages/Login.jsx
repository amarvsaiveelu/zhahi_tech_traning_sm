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
            setError(err.response?.data?.detail || 'Failed to login. Please verify your credentials.');
        } finally {
            setLoading(false);
        }
    };

    const fillCredentials = (demoEmail, demoPass) => {
        setEmail(demoEmail);
        setPassword(demoPass);
    };

    return (
        <div className="min-h-screen flex bg-[#F8FAFC] font-sans selection:bg-blue-600 selection:text-white">
            {/* Left Panel - Minimalist Executive Navy Blue Branding */}
            <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#0B192C] p-12 text-white border-r border-slate-800 relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(37,99,235,0.15),transparent_40%)]" />

                <div className="relative z-10 flex items-center gap-3">
                    <div className="bg-white px-2.5 py-1.5 rounded-xl shadow-md flex items-center justify-center">
                        <img
                            src="/zhahi-logo.png"
                            onError={(e) => { e.currentTarget.src = 'https://zhahi.in/wp-content/uploads/2024/03/ZHAHI-final-LOGO-1.png'; }}
                            alt="Zhahi Tech Training"
                            className="h-8 w-auto object-contain"
                        />
                    </div>
                    <div>
                        <span className="text-base font-extrabold tracking-tight block">Zhahi Tech Training</span>
                        <p className="text-xs text-blue-300 font-medium">Zhahi Info Tech &bull; Central Enterprise Console</p>
                    </div>
                </div>

                <div className="relative z-10 max-w-md">
                    <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-6 shadow-md shadow-slate-950">
                        <ShieldCheck className="w-6 h-6 text-blue-400" />
                    </div>
                    <h2 className="text-3xl font-extrabold leading-tight mb-3 text-white">
                        Unified Institute &amp; Learning Portal
                    </h2>
                    <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-8">
                        One unified access point for Students, Interns, Faculty Trainers, HR Placement Officers, and Institute Administrators.
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { icon: GraduationCap, label: 'Student Learning & LMS' },
                            { icon: Briefcase, label: 'Intern Project Workspace' },
                            { icon: Users, label: 'HR & Placement Drives' },
                            { icon: ShieldCheck, label: 'Faculty & Admin ERP' },
                        ].map((f) => {
                            const IconComponent = f.icon;
                            return (
                                <div key={f.label} className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-blue-600/20 flex items-center justify-center text-blue-400 shrink-0">
                                        <IconComponent className="w-4 h-4" />
                                    </div>
                                    <span className="text-xs font-semibold text-slate-200">{f.label}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="relative z-10 text-xs text-slate-400 border-t border-slate-800/80 pt-4 flex items-center justify-between">
                    <span>&copy; {new Date().getFullYear()} Zhahi Tech Training &amp; Zhahi Info Tech</span>
                    <Link to="/" className="text-blue-400 hover:text-blue-300 font-medium no-underline">
                        &larr; Back to Website
                    </Link>
                </div>
            </div>

            {/* Right Panel - Form */}
            <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12">
                <div className="max-w-sm w-full mx-auto">
                    {/* Header */}
                    <div className="mb-6">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200 text-xs font-semibold mb-3">
                            <Lock className="w-3.5 h-3.5 text-blue-800" />
                            <span>Unified Portal Login</span>
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sign In to Your Account</h1>
                        <p className="text-xs text-slate-500 mt-1">
                            Enter your registered email and password to automatically enter your student, intern, HR, staff, or admin panel.
                        </p>
                    </div>

                    {/* Role Access Indicator Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-6">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                            🎓 Student
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            💻 Intern
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                            💼 HR
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            👥 Staff / Trainer
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            🛡️ Admin
                        </span>
                    </div>

                    {error && (
                        <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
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
                                placeholder="your-email@zhahitech.com"
                            />
                        </FormField>

                        <FormField label="Password" required icon={Lock}>
                            <PasswordInput
                                id="password"
                                required
                                hasIcon
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="••••••••"
                            />
                        </FormField>

                        <FormButton
                            id="login-btn"
                            type="submit"
                            variant="primary"
                            loading={loading}
                            icon={ArrowRight}
                            className="w-full mt-2"
                        >
                            {loading ? 'Authenticating Role...' : 'Sign In to Portal'}
                        </FormButton>
                    </form>

                    {/* Quick Demo Credentials for Fast Switching */}
                    <div className="mt-6 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                        <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Quick Fill Test Accounts (Password: admin123):</p>
                        <div className="flex flex-wrap gap-1.5">
                            <button
                                type="button"
                                onClick={() => fillCredentials('hr@zhahitech.com', 'admin123')}
                                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-purple-700 hover:bg-purple-50 transition cursor-pointer"
                            >
                                HR Demo
                            </button>
                            <button
                                type="button"
                                onClick={() => fillCredentials('student.demo@zhahitech.com', 'admin123')}
                                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 transition cursor-pointer"
                            >
                                Student Demo
                            </button>
                            <button
                                type="button"
                                onClick={() => fillCredentials('intern@zhahitech.com', 'admin123')}
                                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                            >
                                Intern Demo
                            </button>
                            <button
                                type="button"
                                onClick={() => fillCredentials('staff@zhahitech.com', 'admin123')}
                                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-amber-700 hover:bg-amber-50 transition cursor-pointer"
                            >
                                Staff Demo
                            </button>
                            <button
                                type="button"
                                onClick={() => fillCredentials('admin@zhahitech.com', 'admin123')}
                                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                            >
                                Admin Demo
                            </button>
                        </div>
                    </div>

                    {/* Footer Nav */}
                    <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                        <Link to="/" className="hover:text-blue-700 transition font-medium">&larr; Back to Home</Link>
                        <span className="text-slate-300">&bull;</span>
                        <a href="/#programs" className="hover:text-blue-700 transition font-medium">Explore Courses</a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
