import React, { useState, useEffect } from 'react';
import api from '../../services/api';

const EditCourseModal = ({ open, onClose, onSuccess, course }) => {
    const [formData, setFormData] = useState({ name: '', description: '', duration_weeks: '', fees: '', offer_fees: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (course) {
            setFormData({
                name: course.name || '',
                description: course.description || '',
                duration_weeks: course.duration_weeks || '',
                fees: course.fees || '',
                offer_fees: course.offer_fees || '',
            });
        }
    }, [course]);

    const handleChange = e => setFormData({ ...formData, [e.target.name]: e.target.value });

    const finalFees = (parseFloat(formData.fees) || 0) - (parseFloat(formData.offer_fees) || 0);

    const handleSubmit = async e => {
        e.preventDefault(); setLoading(true); setError('');
        try {
            await api.put(`/courses/${course.id}`, {
                ...formData,
                duration_weeks: parseInt(formData.duration_weeks),
                fees: parseFloat(formData.fees),
                offer_fees: parseFloat(formData.offer_fees) || 0,
                final_fees: finalFees
            });
            onSuccess();
        } catch (err) {
            const d = err.response?.data?.detail;
            setError(typeof d === 'string' ? d : 'Failed to update course.');
        } finally { setLoading(false); }
    };

    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-lg max-h-[95vh] sm:max-h-[90vh] flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 shrink-0">
                    <h2 className="text-base sm:text-lg font-bold text-slate-800">Edit Course</h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 min-w-[44px] min-h-[44px] flex items-center justify-center">✕</button>
                </div>
                <form id="edit-course-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-3 sm:space-y-4">
                    {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">⚠️ {error}</div>}
                    {[
                        { label: 'Course Name', name: 'name', placeholder: 'e.g. Full Stack Development' },
                        { label: 'Description', name: 'description', placeholder: 'Brief description...', required: false },
                        { label: 'Duration (Weeks)', name: 'duration_weeks', placeholder: 'e.g. 12', type: 'number' },
                        { label: 'Actual Fees (₹)', name: 'fees', placeholder: 'e.g. 25000', type: 'number' },
                        { label: 'Offer Fees (₹)', name: 'offer_fees', placeholder: 'Discount amount', type: 'number', required: false },
                    ].map(f => (
                        <div key={f.name} className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">{f.label} {f.required !== false && <span className="text-red-400">*</span>}</label>
                            <input type={f.type || 'text'} name={f.name} value={formData[f.name]} onChange={handleChange} required={f.required !== false} placeholder={f.placeholder}
                                className="border border-slate-200 rounded-xl px-3.5 py-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition w-full" />
                        </div>
                    ))}
                </form>
                {formData.fees > 0 && (
                    <div className="mx-4 sm:mx-6 mt-0 p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-sm text-indigo-700 shrink-0">
                        <span className="font-semibold">Final Fees: ₹{finalFees > 0 ? finalFees.toLocaleString() : 0}</span>
                    </div>
                )}
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 shrink-0">
                    <button onClick={onClose} className="px-5 py-3 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 min-h-[44px]">Cancel</button>
                    <button type="submit" form="edit-course-form" disabled={loading}
                        className="px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 flex items-center justify-center gap-2 min-h-[44px]">
                        {loading ? 'Updating...' : 'Update Course'}
                    </button>
                </div>
            </div>
        </div>
    );
};
export default EditCourseModal;
