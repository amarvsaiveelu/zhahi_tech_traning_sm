import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const InternProjects = () => {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        github_url: '',
        live_demo_url: '',
        technologies: '',
        requirements: '',
        description: '',
    });

    const fetchProjects = async () => {
        try {
            const res = await api.get('/intern-portal/projects');
            setProjects(res.data);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    const handleSubmitProject = async (e) => {
        e.preventDefault();
        try {
            await api.post('/intern-portal/projects/submit', formData);
            setModalOpen(false);
            setFormData({ title: '', github_url: '', live_demo_url: '', technologies: '', requirements: '', description: '' });
            fetchProjects();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to submit project');
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading project workspace...</div>;

    if (modalOpen) {
        return (

                <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
                    <div className="bg-white rounded-2xl w-full p-6 shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                        <div className="shrink-0 flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                            <h2 className="text-base font-bold text-slate-900">Update Project Workspace</h2>
                            <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700 w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center font-bold text-sm cursor-pointer">✕</button>
                        </div>
                        <form onSubmit={handleSubmitProject} className="space-y-3.5 text-xs flex-1 overflow-y-auto pr-1">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Project Title</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.title}
                                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                                    placeholder="e.g. Distributed Cloud File Storage"
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#0B192C] focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">GitHub Repository URL</label>
                                <input
                                    type="url"
                                    required
                                    value={formData.github_url}
                                    onChange={e => setFormData({ ...formData, github_url: e.target.value })}
                                    placeholder="https://github.com/zhahi-intern/repo"
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#0B192C] focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Live Demo URL</label>
                                <input
                                    type="url"
                                    value={formData.live_demo_url}
                                    onChange={e => setFormData({ ...formData, live_demo_url: e.target.value })}
                                    placeholder="https://myproject.zhahitech.com"
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#0B192C] focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Technologies Used</label>
                                <input
                                    type="text"
                                    value={formData.technologies}
                                    onChange={e => setFormData({ ...formData, technologies: e.target.value })}
                                    placeholder="FastAPI, React 19, PostgreSQL, Docker"
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#0B192C] focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Key Requirements Completed</label>
                                <textarea
                                    rows="2"
                                    value={formData.requirements}
                                    onChange={e => setFormData({ ...formData, requirements: e.target.value })}
                                    placeholder="1. JWT RBAC&#10;2. Database indexing..."
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#0B192C] focus:bg-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Description &amp; Remarks</label>
                                <textarea
                                    rows="2"
                                    value={formData.description}
                                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Summary of implementation..."
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#0B192C] focus:bg-white"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer">Cancel</button>
                                <button type="submit" className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#0B192C] hover:bg-blue-900 cursor-pointer">Submit Project</button>
                            </div>
                        </form>
                    </div>
                </div>

        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Project Workspace</h1>
                    <p className="text-xs text-slate-500">Capstone engineering project, repository deliverables, and mentor evaluation</p>
                </div>
                <button
                    onClick={() => setModalOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition"
                >
                    Update Project Deliverables
                </button>
            </div>

            <div className="space-y-6">
                {projects.map((p) => (
                    <div key={p.id} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2 mb-1.5">
                                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                                        {p.status}
                                    </span>
                                    <span className="text-xs text-slate-400">Submitted: {p.submitted_at || 'In Development'}</span>
                                </div>
                                <h2 className="text-xl font-bold text-slate-900">{p.title}</h2>
                            </div>

                            {p.score !== null && (
                                <div className="text-right">
                                    <span className="text-xs text-slate-400 block">Final Evaluation</span>
                                    <span className="text-2xl font-extrabold text-indigo-700">{p.score}/100</span>
                                </div>
                            )}
                        </div>

                        <div className="mt-4 space-y-3 text-xs text-slate-600">
                            <div>
                                <strong className="text-slate-800 block mb-1">Architecture Description:</strong>
                                <p className="leading-relaxed">{p.description}</p>
                            </div>

                            {p.requirements && (
                                <div>
                                    <strong className="text-slate-800 block mb-1">Project Requirements Met:</strong>
                                    <p className="whitespace-pre-line text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100 font-mono text-[11px]">{p.requirements}</p>
                                </div>
                            )}

                            {p.technologies && (
                                <div>
                                    <strong className="text-slate-800 block mb-1.5">Technologies Used:</strong>
                                    <div className="flex flex-wrap gap-1.5">
                                        {p.technologies.split(',').map((t, i) => (
                                            <span key={i} className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-800 font-medium">
                                                {t.trim()}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {p.feedback && (
                                <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-2xl text-indigo-950 mt-4">
                                    <strong className="block mb-1">Mentor Review Feedback:</strong>
                                    <p>{p.feedback}</p>
                                </div>
                            )}
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-4">
                            {p.github_url && (
                                <a href={p.github_url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-slate-800 hover:text-black flex items-center gap-1.5 no-underline">
                                    <span>🐙</span> <span>GitHub Repository</span>
                                </a>
                            )}
                            {p.live_demo_url && (
                                <a href={p.live_demo_url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 no-underline">
                                    <span>🚀</span> <span>Live Deployment URL</span>
                                </a>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Modal */}
        </div>
    );
};

export default InternProjects;
