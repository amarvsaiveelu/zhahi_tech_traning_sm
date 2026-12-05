import React, { useState } from 'react';
import api from '../../services/api';
import { AlertCircle, GraduationCap, X } from 'lucide-react';

const Field = ({ label, name, type = 'text', value, onChange, required = true, placeholder, rows }) => (
    <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        {rows ? (
            <textarea
                name={name}
                value={value}
                onChange={onChange}
                required={required}
                rows={rows}
                placeholder={placeholder}
                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none bg-slate-50 focus:bg-white transition"
            />
        ) : (
            <input
                type={type}
                name={name}
                value={value}
                onChange={onChange}
                required={required}
                placeholder={placeholder}
                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition"
            />
        )}
    </div>
);

const AddStudentModal = ({ open, onClose, onSuccess }) => {

    const [formData, setFormData] = useState({
        name: "",
        date_of_birth: "",
        mobile_no: "",
        email: "",
        institute_name: "",
        work_experience: "",
        qualification: "",
        year_of_completion: "",
        address: "",
        joining_date: "",
        batch: "",
        mode: "",
        course_name: "",
        time: "",
        english: "",
        certificate_no: "",
        issue_date: "",
        collected_date: "",
        enrollment_number: "",
        guardian_name: "",
        proof: {
            photo: false,
            aadhar: false,
            student_proof: false,
        },
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleCheckbox = (e) => {
        const { name, checked } = e.target;

        setFormData((prev) => ({
            ...prev,
            proof: {
                ...prev.proof,
                [name]: checked,
            },
        }));
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        // Optional fields: send null instead of empty string
        const optionalStrings = ['institute_name', 'work_experience', 'qualification', 'english', 'certificate_no', 'time', 'enrollment_number', 'guardian_name'];
        const optionalDates   = ['issue_date', 'collected_date'];
        const optionalNumbers = ['year_of_completion'];

        const payload = { ...formData };

        optionalStrings.forEach(key => {
            if (payload[key] === '') payload[key] = null;
        });
        optionalDates.forEach(key => {
            if (payload[key] === '') payload[key] = null;
        });
        optionalNumbers.forEach(key => {
            if (payload[key] === '' || payload[key] === undefined) payload[key] = null;
        });

        try {
            await api.post('/students/', payload);
            setFormData({name:'',date_of_birth:'',mobile_no:'',email:'',institute_name:'',work_experience:'',qualification:'',year_of_completion:'',address:'',joining_date:'',batch:'',mode:'',course_name:'',time:'',english:'',certificate_no:'',issue_date:'',collected_date:'',enrollment_number:'',guardian_name:'',proof:{photo:false,aadhar:false,student_proof:false}});
            onSuccess();
        } catch (err) {
            const detail = err.response?.data?.detail;
            if (Array.isArray(detail)) {
                // Pydantic validation errors — show field names
                const msgs = detail.map(d => `${d.loc?.slice(-1)[0]}: ${d.msg}`).join(', ');
                setError(msgs);
            } else {
                setError(typeof detail === 'string' ? detail : 'Failed to create student. Check all fields and try again.');
            }
        } finally {
            setLoading(false);
        }
    };


    if (!open) return null;

    return (
        <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full flex-1 flex flex-col overflow-hidden">
                {/* Header */}
                <div className="shrink-0 flex items-center justify-between px-6 py-5 border-b border-slate-100">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">Enroll New Student</h2>
                        <p className="text-slate-400 text-sm">Fill in the student details below</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Body */}
                <form id="add-student-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-6 py-5">
                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                  
                    {/* --- New Updates --- */}
                    {/* Personal Information */}

                    <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">
                        Personal Information
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

                        <Field
                            label="Full Name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                        />

                        <Field
                            label="Date of Birth"
                            type="date"
                            name="date_of_birth"
                            value={formData.date_of_birth}
                            onChange={handleChange}
                        />

                        <Field
                            label="Mobile Number"
                            name="mobile_no"
                            value={formData.mobile_no}
                            onChange={handleChange}
                        />

                        <Field
                            label="Email ID"
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                        />

                    </div>

                    {/* Education */}

                    <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">
                        Education Details
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

                        <Field
                            label="College / School Name"
                            name="institute_name"
                            value={formData.institute_name}
                            onChange={handleChange}
                        />

                        <Field
                            label="Educational Qualification"
                            name="qualification"
                            value={formData.qualification}
                            onChange={handleChange}
                        />

                        <Field
                            label="Work Experience"
                            name="work_experience"
                            value={formData.work_experience}
                            onChange={handleChange}
                            required={false}
                            placeholder="Fresher / 2 Years"
                        />

                        <Field
                            label="Year of Completion"
                            type="number"
                            name="year_of_completion"
                            value={formData.year_of_completion}
                            onChange={handleChange}
                        />

                    </div>

                    {/* Course Details */}

                    <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">
                        Course Details
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

                        <Field
                            label="Joining Date"
                            type="date"
                            name="joining_date"
                            value={formData.joining_date}
                            onChange={handleChange}
                        />

                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase">
                                Batch
                            </label>

                            <select
                                name="batch"
                                value={formData.batch}
                                onChange={handleChange}
                                className="border rounded-xl px-3 py-2.5 bg-slate-50"
                            >
                                <option value="">Select</option>
                                <option>Morning</option>
                                <option>Evening</option>
                            </select>
                        </div>

                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase">
                                Mode
                            </label>

                            <select
                                name="mode"
                                value={formData.mode}
                                onChange={handleChange}
                                className="border rounded-xl px-3 py-2.5 bg-slate-50"
                            >
                                <option value="">Select</option>
                                <option>Online</option>
                                <option>Offline</option>
                                <option>Hybrid</option>
                            </select>
                        </div>

                        <Field
                            label="Course Name"
                            name="course_name"
                            value={formData.course_name}
                            onChange={handleChange}
                        />

                        <Field
                            label="Time"
                            type="text"
                            name="time"
                            value={formData.time}
                            onChange={handleChange}
                            placeholder="e.g. 10 AM to 11 AM"
                            required={false}
                        />

                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase">
                                English
                            </label>

                            <select
                                name="english"
                                value={formData.english}
                                onChange={handleChange}
                                className="border rounded-xl px-3 py-2.5 bg-slate-50"
                            >
                                <option value="">Select</option>
                                <option>Yes</option>
                                <option>No</option>
                            </select>
                        </div>

                    </div>

                    {/* Certificate */}

                    <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">
                        Certificate Details
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

                        <Field
                            label="Certificate Number"
                            name="certificate_no"
                            value={formData.certificate_no}
                            onChange={handleChange}
                            required={false}
                        />

                        <Field
                            label="Issue Date"
                            type="date"
                            name="issue_date"
                            value={formData.issue_date}
                            onChange={handleChange}
                            required={false}
                        />

                        <Field
                            label="Collected Date"
                            type="date"
                            name="collected_date"
                            value={formData.collected_date}
                            onChange={handleChange}
                            required={false}
                        />

                    </div>

                    {/* Address */}

                    <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">
                        Address
                    </p>

                    <Field
                        label="Address"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        rows={3}
                    />

                    {/* Proof */}

                    <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mt-6 mb-3">
                        Submitted Proof
                    </p>

                    <div className="flex flex-wrap gap-6">

                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                name="photo"
                                checked={formData.proof.photo}
                                onChange={handleCheckbox}
                            />
                            Photo
                        </label>

                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                name="aadhar"
                                checked={formData.proof.aadhar}
                                onChange={handleCheckbox}
                            />
                            Aadhaar
                        </label>

                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                name="student_proof"
                                checked={formData.proof.student_proof}
                                onChange={handleCheckbox}
                            />
                            Student Proof
                        </label>

                    </div>
                    <div className="flex items-center gap-2 mb-3">
                        <GraduationCap className="w-4 h-4 text-blue-600" />
                        <p className="text-xs font-bold text-slate-700 uppercase tracking-widest">Academic & Guardian Info</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="Enrollment Number" name="enrollment_number" value={formData.enrollment_number} onChange={handleChange} placeholder="TM-2024-001" />
                        <Field label="Guardian Name" name="guardian_name" value={formData.guardian_name} onChange={handleChange} placeholder="Parent / Guardian" />
                        <div className="sm:col-span-2">
                            <Field label="Address" name="address" value={formData.address} onChange={handleChange} placeholder="Full address..." rows={2} />
                        </div>
                    </div>
                </form>

                {/* Footer */}
                <div className="shrink-0 flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium text-sm hover:bg-slate-100 transition"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="add-student-form"
                        disabled={loading}
                        className="px-6 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {loading ? (
                            <>
                                <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                </svg>
                                Enrolling...
                            </>
                        ) : 'Enroll Student'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AddStudentModal;

