import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from 'next/navigation';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const router = useRouter();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(email, password);
            router.push('/dashboard');
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to login. Check your credentials.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-slate-50">
            {/* Left Panel - Branding */}
            <div className="hidden lg:flex flex-col justify-between w-1/2 bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 p-12 text-white">
                <div className="flex items-center gap-3">
                    <img src="/logo.png" alt="Logo" className="w-10 h-10 rounded-xl object-contain bg-white/20 p-1" />
                    <span className="text-xl font-bold">Zhahi Tech Training</span>
                </div>

                <div>
                    <div className="text-5xl mb-4">🏫</div>
                    <h2 className="text-4xl font-bold leading-tight mb-4">
                        AI-Powered<br />
                        Institute Management
                    </h2>
                    <p className="text-indigo-200 text-lg leading-relaxed">
                        Manage students, staff, courses, attendance, fees, and more — all in one unified platform.
                    </p>

                    <div className="mt-10 grid grid-cols-2 gap-4">
                        {[
                            { icon: '🎓', label: 'Student Management' },
                            { icon: '✅', label: 'QR Attendance' },
                            { icon: '💳', label: 'Fee Tracking' },
                            { icon: '🤖', label: 'AI Analytics' },
                        ].map(f => (
                            <div key={f.label} className="flex items-center gap-2 text-sm text-indigo-100">
                                <span className="text-xl">{f.icon}</span>
                                <span>{f.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <p className="text-indigo-400 text-sm">© 2026 Zhahi Tech Training. All rights reserved.</p>
            </div>

            {/* Right Panel - Form */}
            <div className="flex-1 flex items-center justify-center p-8">
                <div className="w-full max-w-md">
                    {/* Mobile Logo */}
                    <div className="lg:hidden flex items-center gap-2 mb-8">
                        <img src="/logo.png" alt="Logo" className="w-9 h-9 rounded-xl object-contain" />
                        <span className="text-xl font-bold text-slate-800">Zhahi Tech Training</span>
                    </div>

                    <h1 className="text-3xl font-bold text-slate-800 mb-2">Welcome back</h1>
                    <p className="text-slate-500 mb-8">Sign in to your account to continue</p>

                    {error && (
                        <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                            ⚠️ {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email Address</label>
                            <input
                                id="email"
                                type="email"
                                required
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-slate-50 focus:bg-white transition text-sm"
                                placeholder="mail@example.com"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
                            <input
                                id="password"
                                type="password"
                                required
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-slate-50 focus:bg-white transition text-sm"
                                placeholder="••••••••"
                            />
                        </div>

                        <button
                            id="login-btn"
                            type="submit"
                            disabled={loading}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl shadow-lg shadow-indigo-200 transition hover:scale-[1.01] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                    </svg>
                                    Signing in...
                                </>
                            ) : 'Sign in →'}
                        </button>
                    </form>

                    <div className="mt-6 p-4 bg-slate-100 rounded-xl">
                        <p className="text-xs font-semibold text-slate-500 mb-2">🔑 Default Credentials</p>
                        <p className="text-xs text-slate-600">Email: <span className="font-mono font-semibold">admin@zhahitech.com</span></p>
                        <p className="text-xs text-slate-600">Password: <span className="font-mono font-semibold">admin123</span></p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
