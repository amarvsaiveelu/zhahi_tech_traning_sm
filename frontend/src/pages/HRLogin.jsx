import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const HRLogin = () => {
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
            if (userData.role?.name === 'HR') {
                navigate('/hr/placements');
            } else if (userData.role?.name === 'SuperAdmin' || userData.role?.name === 'Admin') {
                navigate('/hr/placements');
            } else if (userData.role?.name === 'Student') {
                navigate('/student/placements');
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to login. Please check your HR credentials.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-[#F8FAFC]">
            {/* Left Panel - Navy Blue Minimalist Branding */}
            <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#0B192C] p-12 text-white border-r border-slate-800">
                <div className="flex items-center gap-3">
                    <img src="/logo.png" alt="Logo" className="w-10 h-10 rounded-xl object-contain bg-white/10 p-1" />
                    <div>
                        <span className="text-lg font-bold tracking-tight">Zhahi Tech Training</span>
                        <p className="text-xs text-blue-300">Corporate & HR Career Portal</p>
                    </div>
                </div>

                <div className="max-w-md">
                    <div className="w-14 h-14 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-3xl mb-6">
                        💼
                    </div>
                    <h2 className="text-3xl font-bold leading-tight mb-3">
                        Placement & Career Support Hub
                    </h2>
                    <p className="text-slate-300 text-sm leading-relaxed mb-8">
                        Streamline campus recruitment, manage corporate job postings, coordinate candidate interviews, and track student offers.
                    </p>

                    <div className="space-y-3">
                        {[
                            { title: 'Job Openings & Campus Drives', desc: 'Post full-time and internship openings with full job specifications.' },
                            { title: 'Applicant Tracking Pipeline', desc: 'Review student resumes, shortlist candidates, and log interview schedules.' },
                            { title: 'Offer Rollouts & Placement Records', desc: 'Track accepted offers and celebrate successful student placement milestones.' },
                        ].map((item, idx) => (
                            <div key={idx} className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/50">
                                <p className="text-xs font-semibold text-white">{item.title}</p>
                                <p className="text-[11px] text-slate-300 mt-0.5">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="text-xs text-slate-400">
                    Zhahi Tech Institute Management • Career Development Center
                </div>
            </div>

            {/* Right Panel - Login Form */}
            <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12">
                <div className="max-w-sm w-full mx-auto">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200 text-xs font-semibold mb-3">
                            <span>💼 Corporate Relations</span>
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">HR & Recruiter Sign In</h1>
                        <p className="text-xs text-slate-500 mt-1">Access the placement management console</p>
                    </div>

                    {error && (
                        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Corporate Email Address</label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="hr@zhahitech.com"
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
                            className="w-full py-2.5 px-4 rounded-xl bg-[#0B192C] hover:bg-blue-900 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50 cursor-pointer"
                        >
                            {loading ? 'Authenticating...' : 'Sign In to Placement Hub'}
                        </button>
                    </form>

                    {/* Default credentials hint */}
                    <div className="mt-6 p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                        <p className="text-[11px] text-slate-500 font-medium">Demo HR Account:</p>
                        <p className="text-xs font-mono text-slate-700 mt-0.5 font-semibold">hr@zhahitech.com • hrpassword123</p>
                    </div>

                    {/* Switch Portals */}
                    <div className="mt-6 pt-6 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                        <Link to="/login" className="hover:text-blue-700 transition">Admin / Staff Portal</Link>
                        <Link to="/student/login" className="hover:text-blue-700 transition">Student Portal</Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HRLogin;
