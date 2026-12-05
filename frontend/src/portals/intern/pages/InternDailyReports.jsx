import React, { useState, useEffect } from 'react';
import api from '../../../services/api';
import { FormModal, FormField, Input, Textarea, FormButton } from '../../../components/FormUI';
import { FileText, Send, Plus, CheckCircle2, Code2, Calendar, AlertCircle, Wrench } from 'lucide-react';

const InternDailyReports = () => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        tasks_completed: '',
        work_description: '',
        technologies_used: '',
        challenges: '',
        next_day_plan: '',
    });
    const [msg, setMsg] = useState('');

    const fetchReports = async () => {
        try {
            const res = await api.get('/intern-portal/daily-reports');
            setReports(res.data);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, []);

    const handleCreateReport = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.post('/intern-portal/daily-reports', formData);
            setMsg('Daily work report submitted successfully!');
            setModalOpen(false);
            setFormData({ tasks_completed: '', work_description: '', technologies_used: '', challenges: '', next_day_plan: '' });
            fetchReports();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to submit report');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading daily reports...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200/60 flex items-center justify-center text-indigo-700 shadow-xs">
                        <FileText className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Daily Engineering Standup Reports</h1>
                        <p className="text-xs text-slate-500">Record daily work output, technical blockers, and next-day milestones for mentor review</p>
                    </div>
                </div>
                <FormButton
                    type="button"
                    variant="primary"
                    onClick={() => setModalOpen(true)}
                    icon={Plus}
                >
                    Submit Today's Report
                </FormButton>
            </div>

            {msg && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{msg}</span>
                </div>
            )}

            <div className="space-y-4">
                {reports.length === 0 ? (
                    <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xs text-center text-xs text-slate-400">
                        No daily reports recorded yet. Click "+ Submit Today's Report" to log your work.
                    </div>
                ) : (
                    reports.map((r) => (
                        <div key={r.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4 text-slate-400" />
                                    <span className="text-xs font-bold text-slate-900">Date: {r.date}</span>
                                </div>
                                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                    r.status === 'REVIEWED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                    {r.status}
                                </span>
                            </div>

                            <div className="space-y-2.5 text-xs text-slate-600">
                                <div>
                                    <strong className="text-slate-800 block mb-0.5">Key Tasks Accomplished:</strong>
                                    <p className="text-slate-700 font-medium">{r.tasks_completed}</p>
                                </div>
                                <div>
                                    <strong className="text-slate-800 block mb-0.5">Detailed Work Output:</strong>
                                    <p className="leading-relaxed">{r.work_description}</p>
                                </div>
                                {r.technologies_used && (
                                    <div>
                                        <strong className="text-slate-800 block mb-0.5">Technologies / Tools:</strong>
                                        <span className="font-mono text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 text-[11px]">
                                            {r.technologies_used}
                                        </span>
                                    </div>
                                )}
                                {r.challenges && (
                                    <div>
                                        <strong className="text-slate-800 block mb-0.5">Challenges / Blockers:</strong>
                                        <p className="text-amber-800 bg-amber-50/60 p-2 rounded-xl border border-amber-200 text-[11px]">{r.challenges}</p>
                                    </div>
                                )}
                                {r.next_day_plan && (
                                    <div>
                                        <strong className="text-slate-800 block mb-0.5">Tomorrow's Roadmap:</strong>
                                        <p className="text-slate-700">{r.next_day_plan}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Modal */}
            <FormModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title="Submit Daily Standup Report"
                subtitle="Intern Engineering Log • Zhahi Info Tech"
                icon={FileText}
                badge="Engineering Sprint"
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleCreateReport} className="p-6 space-y-4 text-xs">
                    <FormField label="Tasks Completed" required>
                        <Input
                            type="text"
                            required
                            value={formData.tasks_completed}
                            onChange={e => setFormData({ ...formData, tasks_completed: e.target.value })}
                            placeholder="e.g. Completed REST API endpoints for user evaluation"
                        />
                    </FormField>

                    <FormField label="Work Description & Implementation Details" required>
                        <Textarea
                            rows={3}
                            required
                            value={formData.work_description}
                            onChange={e => setFormData({ ...formData, work_description: e.target.value })}
                            placeholder="Explain code architecture, tests performed, and PR commits made..."
                        />
                    </FormField>

                    <FormField label="Technologies & Frameworks Used" icon={Code2}>
                        <Input
                            type="text"
                            hasIcon
                            value={formData.technologies_used}
                            onChange={e => setFormData({ ...formData, technologies_used: e.target.value })}
                            placeholder="FastAPI, React 19, Tailwind CSS, PostgreSQL"
                        />
                    </FormField>

                    <FormField label="Challenges / Blockers Encountered" icon={Wrench}>
                        <Input
                            type="text"
                            hasIcon
                            value={formData.challenges}
                            onChange={e => setFormData({ ...formData, challenges: e.target.value })}
                            placeholder="Any architectural bottlenecks or merge conflicts"
                        />
                    </FormField>

                    <FormField label="Next Day Plan / Milestones">
                        <Input
                            type="text"
                            value={formData.next_day_plan}
                            onChange={e => setFormData({ ...formData, next_day_plan: e.target.value })}
                            placeholder="What features or tickets will you tackle tomorrow?"
                        />
                    </FormField>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                        <FormButton
                            type="button"
                            variant="secondary"
                            onClick={() => setModalOpen(false)}
                        >
                            Cancel
                        </FormButton>
                        <FormButton
                            type="submit"
                            variant="primary"
                            loading={submitting}
                            icon={Send}
                        >
                            Submit Report
                        </FormButton>
                    </div>
                </form>
            </FormModal>
        </div>
    );
};

export default InternDailyReports;
