import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Zap, ClipboardList, Monitor, Users, Trophy, AlertCircle } from 'lucide-react';

const InternLogin = () => {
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
            if (userData.role?.name === 'Student') {
                navigate('/student/dashboard');
            } else if (userData.role?.name === 'HR') {
                navigate('/hr/placements');
            } else if (userData.role?.name === 'Intern' || userData.role?.name === 'SuperAdmin') {
                navigate('/intern/dashboard');
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            setError(err.response?.data?.detail || 'Login failed. Please check your intern credentials.');
        } finally {
            setLoading(false);
        }
    };

    const featureItems = [
        { icon: <ClipboardList className="w-4 h-4" />, label: 'Sprint Tasks' },
        { icon: <Monitor className="w-4 h-4" />, label: 'Workspace' },
        { icon: <Users className="w-4 h-4" />, label: 'Mentor 1-on-1s' },
        { icon: <Trophy className="w-4 h-4" />, label: 'Certification' },
    ];

    return (
        <div className="min-h-screen flex bg-[#F8FAFC]">
            {/* Left Panel - Intern Portal Branding */}
            <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#0B192C] p-12 text-white border-r border-slate-800">
                <div className="flex items-center gap-3">
                    <img src="/logo.png" alt="Logo" className="w-10 h-10 rounded-xl object-contain bg-white/10 p-1" />
                    <div>
                        <span className="text-lg font-bold tracking-tight">Zhahi R&D Labs</span>
                        <p className="text-xs text-blue-300">Engineering Internship Portal</p>
                    </div>
                </div>

                <div className="max-w-md">
                    <div className="w-14 h-14 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center mb-6 text-blue-300">
                        <Zap className="w-7 h-7" />
                    </div>
                    <h2 className="text-3xl font-bold leading-tight mb-3">
                        Build Real Products. Accelerate Career.
                    </h2>
                    <p className="text-slate-300 text-sm leading-relaxed mb-8">
                        Execute sprint tasks, submit project workspaces, collaborate with assigned industry mentors, log daily reports, and earn accredited credentials.
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                        {featureItems.map(item => (
                            <div key={item.label} className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/50 flex items-center gap-2.5">
                                <span className="text-blue-300">{item.icon}</span>
                                <span className="text-xs font-medium text-slate-200">{item.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <p className="text-xs text-slate-400">© 2026 Zhahi R&D Labs. All rights reserved.</p>
            </div>

            {/* Right Panel - Login Form */}
            <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12">
                <div className="max-w-sm w-full mx-auto">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200 text-xs font-semibold mb-3">
                            <Zap className="w-3.5 h-3.5" /> <span>Engineering Intern</span>
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Intern Sign In</h1>
                        <p className="text-xs text-slate-500 mt-1">Enter your registered email and password</p>
                    </div>

                    {error && (
                        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Intern Email Address</label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="intern@example.com"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-blue-600 focus:border-blue-600 outline-none bg-white transition"
                            />
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="block text-xs font-semibold text-slate-700">Password</label>
                            </div>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="••••••••••••"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-blue-600 focus:border-blue-600 outline-none bg-white transition"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-2.5 px-4 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                        >
                            {loading ? 'Authenticating...' : 'Sign In to Intern Portal'}
                        </button>
                    </form>

                    {/* Switch Portals */}
                    <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                        <Link to="/login" className="hover:text-blue-700 transition">Admin / Staff</Link>
                        <Link to="/student/login" className="hover:text-blue-700 transition">Student Portal</Link>
                        <Link to="/hr/login" className="hover:text-blue-700 transition">HR Portal</Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InternLogin;
