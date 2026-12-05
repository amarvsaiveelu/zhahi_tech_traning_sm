import React, { useState, useEffect } from 'react';
import api from '../../../services/api';
import { FormField, Input, Textarea, FormButton } from '../../../components/FormUI';
import { Calendar, FileText, Send, CheckCircle2, Clock } from 'lucide-react';

const StudentLeaves = () => {
    const [leaves, setLeaves] = useState([]);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({ start_date: '', end_date: '', reason: '' });
    const [submitting, setSubmitting] = useState(false);
    const [msg, setMsg] = useState('');

    const fetchLeaves = async () => {
        try {
            const res = await api.get('/student-portal/leaves');
            setLeaves(res.data);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLeaves();
    }, []);

    const handleApply = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.post('/student-portal/leaves', formData);
            setMsg('Leave application submitted for approval!');
            setFormData({ start_date: '', end_date: '', reason: '' });
            fetchLeaves();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to submit leave application');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading leave requests...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 border border-teal-200/60 flex items-center justify-center text-teal-700 shadow-xs">
                    <Calendar className="w-5 h-5" />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight">Leave Applications</h1>
                    <p className="text-xs text-slate-500">Apply for formal leave of absence and check approval status</p>
                </div>
            </div>

            {msg && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{msg}</span>
                </div>
            )}

            {/* Apply Form */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <FileText className="w-4 h-4 text-teal-600" />
                    <h2 className="text-sm font-bold text-slate-800">Submit New Leave Request</h2>
                </div>

                <form onSubmit={handleApply} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="From Date" required icon={Calendar}>
                            <Input
                                type="date"
                                required
                                hasIcon
                                value={formData.start_date}
                                onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                            />
                        </FormField>
                        <FormField label="To Date" required icon={Calendar}>
                            <Input
                                type="date"
                                required
                                hasIcon
                                value={formData.end_date}
                                onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                            />
                        </FormField>
                    </div>

                    <FormField label="Reason for Absence" required>
                        <Textarea
                            rows={3}
                            required
                            value={formData.reason}
                            onChange={e => setFormData({ ...formData, reason: e.target.value })}
                            placeholder="State reason clearly (e.g. Medical emergency, family function, fever)..."
                        />
                    </FormField>

                    <div className="pt-2 flex justify-end">
                        <FormButton
                            type="submit"
                            variant="primary"
                            loading={submitting}
                            icon={Send}
                        >
                            Submit Leave Application
                        </FormButton>
                    </div>
                </form>
            </div>

            {/* Past Leaves */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-800">Application History</h2>
                    <span className="text-[11px] font-semibold text-slate-400">{leaves.length} records</span>
                </div>
                {leaves.length === 0 ? (
                    <p className="p-8 text-center text-xs text-slate-400">No leave applications on file</p>
                ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                        {leaves.map((l) => (
                            <div key={l.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                                        <p className="font-bold text-slate-800">{l.start_date} &bull; {l.end_date}</p>
                                    </div>
                                    <p className="text-slate-600 mt-1 pl-5.5 leading-relaxed">{l.reason}</p>
                                </div>
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold w-fit ${
                                    l.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                                    l.status === 'Rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                    {l.status}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default StudentLeaves;
