import React, { useState, useEffect } from 'react';
import api from '../../../services/api';
import { FormField, Input, Select, Textarea, FormButton } from '../../../components/FormUI';
import { HelpCircle, Send, CheckCircle2, MessageSquare, AlertCircle, Clock } from 'lucide-react';

const StudentSupport = () => {
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({ category: 'Academic', subject: '', message: '', priority: 'MEDIUM' });
    const [submitting, setSubmitting] = useState(false);
    const [msg, setMsg] = useState('');

    const fetchTickets = async () => {
        try {
            const res = await api.get('/student-portal/support');
            setTickets(res.data);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTickets();
    }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.post('/student-portal/support', formData);
            setMsg('Support ticket submitted successfully! Our academy support team will respond shortly.');
            setFormData({ category: 'Academic', subject: '', message: '', priority: 'MEDIUM' });
            fetchTickets();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to submit support ticket');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading support desk...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 border border-teal-200/60 flex items-center justify-center text-teal-700 shadow-xs">
                    <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight">Student Helpdesk &amp; Support</h1>
                    <p className="text-xs text-slate-500">Raise support tickets for academic doubts, lab issues, fee queries, or technical assistance</p>
                </div>
            </div>

            {msg && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{msg}</span>
                </div>
            )}

            {/* Ticket Form */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <MessageSquare className="w-4 h-4 text-teal-600" />
                    <h2 className="text-sm font-bold text-slate-800">Raise a Support Ticket</h2>
                </div>

                <form onSubmit={handleCreate} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Issue Category" required>
                            <Select
                                value={formData.category}
                                onChange={e => setFormData({ ...formData, category: e.target.value })}
                            >
                                <option value="Academic">Academic / Curriculum Doubt</option>
                                <option value="Lab & Infrastructure">Lab Setup / Technical Issue</option>
                                <option value="Fee & Accounts">Fee Query / Receipt Request</option>
                                <option value="General">General Inquiry</option>
                            </Select>
                        </FormField>

                        <FormField label="Priority" required>
                            <Select
                                value={formData.priority}
                                onChange={e => setFormData({ ...formData, priority: e.target.value })}
                            >
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High (Urgent)</option>
                            </Select>
                        </FormField>
                    </div>

                    <FormField label="Subject" required>
                        <Input
                            type="text"
                            required
                            value={formData.subject}
                            onChange={e => setFormData({ ...formData, subject: e.target.value })}
                            placeholder="Brief summary of your query"
                        />
                    </FormField>

                    <FormField label="Detailed Message" required>
                        <Textarea
                            rows={3}
                            required
                            value={formData.message}
                            onChange={e => setFormData({ ...formData, message: e.target.value })}
                            placeholder="Explain your issue in detail..."
                        />
                    </FormField>

                    <div className="pt-2 flex justify-end">
                        <FormButton
                            type="submit"
                            variant="primary"
                            loading={submitting}
                            icon={Send}
                        >
                            Submit Ticket
                        </FormButton>
                    </div>
                </form>
            </div>

            {/* Ticket List */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-800">Your Tickets</h2>
                    <span className="text-[11px] font-semibold text-slate-400">{tickets.length} tickets</span>
                </div>
                {tickets.length === 0 ? (
                    <p className="p-8 text-center text-xs text-slate-400">No support tickets submitted yet</p>
                ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                        {tickets.map((t) => (
                            <div key={t.id} className="p-4 hover:bg-slate-50/80 transition space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-900">{t.subject}</span>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                            {t.category}
                                        </span>
                                    </div>
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                        t.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-800' :
                                        t.status === 'IN_PROGRESS' ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'
                                    }`}>
                                        {t.status}
                                    </span>
                                </div>
                                <p className="text-slate-600 leading-relaxed">{t.message}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default StudentSupport;
