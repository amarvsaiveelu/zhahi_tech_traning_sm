import React, { useState } from 'react';
import api from '../../services/api';
import { User, Camera, Briefcase, UserPlus, X, AlertCircle } from 'lucide-react';

const Field = ({ label, name, type = 'text', value, onChange, required = true, placeholder }) => (
    <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
            {label} {required && <span className="text-red-400">*</span>}
        </label>
        <input
            type={type} name={name} value={value} onChange={onChange}
            required={required} placeholder={placeholder}
            className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition"
        />
    </div>
);

const AddStaffModal = ({ open, onClose, onSuccess }) => {
    const [formData, setFormData] = useState({
        first_name: '', last_name: '', email: '', password: '',
        employee_id: '', department: '', designation: '',
        qualification: '', join_date: '', contact_number: ''
    });
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = e => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleImageChange = e => {
        const file = e.target.files[0];
        if (!file) return;
        setImageFile(file);
        const reader = new FileReader();
        reader.onload = ev => setImagePreview(ev.target.result);
        reader.readAsDataURL(file);
    };

    const handleSubmit = async e => {
        e.preventDefault();
        setLoading(true); setError('');
        try {
            const res = await api.post('/staff/', formData);
            const staffId = res.data.id;
            if (imageFile) {
                const fd = new FormData();
                fd.append('file', imageFile);
                await api.post(`/staff/${staffId}/upload-image`, fd, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            }
            setFormData({ first_name: '', last_name: '', email: '', password: '', employee_id: '', department: '', designation: '', qualification: '', join_date: '', contact_number: '' });
            setImageFile(null);
            setImagePreview(null);
            onSuccess();
        } catch (err) {
            const d = err.response?.data?.detail;
            setError(typeof d === 'string' ? d : 'Failed to add staff. Check all fields.');
        } finally { setLoading(false); }
    };

    if (!open) return null;

    return (
        <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                            <UserPlus className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#0B192C]">Add New Staff Member</h2>
                            <p className="text-slate-500 text-xs mt-0.5">Creates a user account with Staff role</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <form id="add-staff-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-6 py-5">
                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-widest mb-3">
                        <User className="w-3.5 h-3.5 text-blue-600" />
                        <span>Personal Info</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                        <Field label="First Name" name="first_name" value={formData.first_name} onChange={handleChange} placeholder="e.g. Priya" />
                        <Field label="Last Name" name="last_name" value={formData.last_name} onChange={handleChange} placeholder="e.g. Sharma" />
                        <Field label="Email" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="priya@example.com" />
                        <Field label="Password" name="password" type="password" value={formData.password} onChange={handleChange} placeholder="Min 6 characters" />
                        <Field label="Contact Number" name="contact_number" value={formData.contact_number} onChange={handleChange} placeholder="+91 99999 88888" />
                        <Field label="Qualification" name="qualification" value={formData.qualification} onChange={handleChange} placeholder="e.g. M.Tech" />
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-widest mb-3">
                        <Camera className="w-3.5 h-3.5 text-blue-600" />
                        <span>Profile Image</span>
                    </div>
                    <div className="flex items-center gap-4 mb-5">
                        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border-2 border-slate-200 text-slate-400">
                            {imagePreview ? (
                                <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" />
                            ) : (
                                <User className="w-7 h-7" />
                            )}
                        </div>
                        <label className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-medium text-sm hover:bg-slate-50 transition cursor-pointer">
                            Choose Image
                            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} className="hidden" />
                        </label>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-widest mb-3">
                        <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                        <span>Employment Details</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="Employee ID" name="employee_id" value={formData.employee_id} onChange={handleChange} placeholder="EMP-001" />
                        <Field label="Department" name="department" value={formData.department} onChange={handleChange} placeholder="e.g. Computer Science" />
                        <Field label="Designation" name="designation" value={formData.designation} onChange={handleChange} placeholder="e.g. Senior Trainer" />
                        <Field label="Join Date" name="join_date" type="date" value={formData.join_date} onChange={handleChange} />
                    </div>
                </form>
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
                    <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium text-sm hover:bg-slate-100 transition">Cancel</button>
                    <button type="submit" form="add-staff-form" disabled={loading}
                        className="px-6 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 flex items-center gap-2">
                        {loading ? <><svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Adding...</> : 'Add Staff'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AddStaffModal;