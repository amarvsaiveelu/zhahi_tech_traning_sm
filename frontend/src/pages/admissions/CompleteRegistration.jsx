import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { FormField, Input, Select, Textarea, FormButton } from '../../components/FormUI';
import { Calendar, User, Phone, CreditCard, FileText, Upload, CheckCircle2, ShieldCheck, MapPin } from 'lucide-react';

const CompleteRegistration = () => {
    const { token } = useParams();
    const [loading, setLoading] = useState(true);
    const [enquiry, setEnquiry] = useState(null);
    const [error, setError] = useState('');

    // Form inputs
    const [dob, setDob] = useState('');
    const [gender, setGender] = useState('Male');
    const [address, setAddress] = useState('');
    const [guardianName, setGuardianName] = useState('');
    const [guardianPhone, setGuardianPhone] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Google Pay / PhonePe (UPI)');
    const [paymentUtr, setPaymentUtr] = useState('');
    
    // File uploads state
    const [paymentScreenshot, setPaymentScreenshot] = useState('');
    const [aadhaarCard, setAadhaarCard] = useState('');
    const [studentProof, setStudentProof] = useState('');
    const [passportPhoto, setPassportPhoto] = useState('');
    
    const [uploadingField, setUploadingField] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        const fetchEnquiry = async () => {
            try {
                const res = await api.get(`/admissions/verify-token/${token}`);
                setEnquiry(res.data);
                if (res.data.dob) setDob(res.data.dob);
                if (res.data.address) setAddress(res.data.address);
                if (res.data.aadhaar_card_url) setAadhaarCard(res.data.aadhaar_card_url);
                if (res.data.student_id_proof_url) setStudentProof(res.data.student_id_proof_url);
                if (res.data.passport_photo_url) setPassportPhoto(res.data.passport_photo_url);
                if (res.data.status === 'ENROLLED_ACTIVE') {
                    setSuccess(true);
                }
            } catch (err) {
                setError(err.response?.data?.detail || 'Invalid or expired admission registration link.');
            } finally {
                setLoading(false);
            }
        };
        fetchEnquiry();
    }, [token]);

    const handleFileUpload = async (e, fieldSetter, fieldName) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploadingField(fieldName);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await api.post('/admissions/upload-file', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            fieldSetter(res.data.file_url);
        } catch (err) {
            alert('Failed to upload file. Please try again with JPG/PNG/PDF.');
        } finally {
            setUploadingField(null);
        }
    };

    const handleSubmitRegistration = async (e) => {
        e.preventDefault();
        if (!paymentScreenshot && !paymentUtr) {
            alert('Please provide your Payment Reference / UTR Number or upload the Payment Screenshot.');
            return;
        }

        setSubmitting(true);
        setError('');

        try {
            const payload = {
                dob,
                gender,
                address,
                guardian_name: guardianName,
                guardian_phone: guardianPhone,
                payment_method: paymentMethod,
                payment_utr_ref: paymentUtr,
                payment_screenshot_url: paymentScreenshot,
                aadhaar_card_url: aadhaarCard,
                student_id_proof_url: studentProof,
                passport_photo_url: passportPhoto
            };

            await api.post(`/admissions/submit-registration/${token}`, payload);
            setSuccess(true);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to submit documents. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="flex flex-col items-center gap-3">
                    <img src="/logo.png" alt="Logo" className="w-12 h-12 rounded-xl object-contain animate-pulse" />
                    <p className="text-slate-500 text-sm animate-pulse">Verifying admission security token...</p>
                </div>
            </div>
        );
    }

    if (error || !enquiry) {
        return (
            <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 font-sans">
                <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl text-center space-y-4">
                    <span className="text-5xl block">⚠️</span>
                    <h2 className="text-2xl font-black text-slate-800">Invalid Admission Link</h2>
                    <p className="text-xs text-slate-500 leading-relaxed">
                        {error || 'This link may have already been used, or the admission record could not be found.'}
                    </p>
                    <div className="pt-2">
                        <Link to="/" className="inline-block px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition">
                            Return to Zhahi Tech Home
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-100/70 font-sans text-slate-800 py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto space-y-6">
                {/* Brand Header */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <img src="/logo.png" alt="Zhahi Tech" className="w-12 h-12 rounded-xl object-contain shadow-xs bg-white p-1" />
                        <div>
                            <h1 className="text-lg font-black text-slate-900">Zhahi Tech Training</h1>
                            <p className="text-xs font-semibold text-indigo-600">Official Admission & Document Verification Portal</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Reference ID</span>
                        <span className="font-mono font-bold text-sm text-indigo-700">{enquiry.enquiry_no}</span>
                    </div>
                </div>

                {success ? (
                    <div className="bg-white rounded-3xl p-8 sm:p-12 shadow-xl border border-slate-200 text-center space-y-6">
                        <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-4xl mx-auto shadow-lg shadow-emerald-100">
                            ✓
                        </div>
                        <div className="space-y-2">
                            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                                Packet Submitted for Verification
                            </span>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                                Documents & Payment Proof Received!
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
                                Thank you, <span className="font-bold text-slate-800">{enquiry.full_name}</span>. Our admissions committee is verifying your transaction and student identity documents.
                            </p>
                        </div>

                        <div className="p-6 bg-indigo-50/70 rounded-2xl border border-indigo-100 text-left max-w-md mx-auto space-y-3">
                            <p className="text-xs font-bold text-indigo-950 flex items-center gap-2">
                                <span>🔐</span> What happens next?
                            </p>
                            <ul className="text-xs text-slate-600 space-y-2">
                                <li className="flex items-start gap-2">
                                    <span className="text-indigo-600 font-bold">1.</span>
                                    <span>Payment verification is completed by the finance desk.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-indigo-600 font-bold">2.</span>
                                    <span>Your official <strong>{enquiry.applicant_type === 'INTERN' ? 'Intern Portal' : 'Student Portal'}</strong> account credentials (Username and Password) will be sent to your email (<strong>{enquiry.email}</strong>).</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-indigo-600 font-bold">3.</span>
                                    <span>You can log in, access course materials, submit assignments/tasks, and track your attendance.</span>
                                </li>
                            </ul>
                        </div>

                        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                            <Link
                                to={enquiry.applicant_type === 'INTERN' ? '/intern/login' : '/student/login'}
                                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition"
                            >
                                Go to {enquiry.applicant_type === 'INTERN' ? 'Intern Login' : 'Student Login'} →
                            </Link>
                            <Link
                                to="/"
                                className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition"
                            >
                                Zhahi Tech Homepage
                            </Link>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmitRegistration} className="space-y-6">
                        {/* Approval Summary Banner */}
                        <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-indigo-800/60 pb-6 mb-6">
                                <div>
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-amber-400 text-slate-950 uppercase tracking-wider mb-2">
                                        Admission Approved
                                    </span>
                                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                                        Welcome, {enquiry.full_name}
                                    </h2>
                                    <p className="text-indigo-200 text-xs mt-1">
                                        {enquiry.course_or_program} ({enquiry.applicant_type === 'INTERN' ? 'Engineering Internship' : 'Academic Course'})
                                    </p>
                                </div>

                                <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 text-right">
                                    <span className="text-[10px] uppercase font-bold text-indigo-300 block">Approved Fee Amount</span>
                                    <span className="text-2xl sm:text-3xl font-black text-amber-300">
                                        ₹{(enquiry.approved_fee_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                            </div>

                            {/* Payment Instructions Box */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-1.5">
                                    <p className="font-bold text-indigo-200">💳 Payment UPI ID:</p>
                                    <p className="font-mono text-sm font-bold text-white select-all bg-black/30 p-2 rounded-lg">
                                        {enquiry.payment_link_or_upi || 'zhahitech@upi'}
                                    </p>
                                    <p className="text-[11px] text-slate-400">Accepts GPay, PhonePe, Paytm, BHIM</p>
                                </div>
                                <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-1.5">
                                    <p className="font-bold text-indigo-200">📞 Payment Assistance & Helpline:</p>
                                    <p className="text-sm font-bold text-amber-300">
                                        {enquiry.admin_contact_phone || '+91 81229 75751'}
                                    </p>
                                    <p className="text-[11px] text-slate-400">Admin remarks: {enquiry.admin_remarks || 'None'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Step 1: Personal Details */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-4">
                            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                                <span className="w-6 h-6 rounded-full bg-[#0B192C] text-white flex items-center justify-center text-xs">1</span>
                                <span>Personal &amp; Contact Information</span>
                            </h3>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField label="Date of Birth" required icon={Calendar}>
                                    <Input
                                        type="date"
                                        required
                                        hasIcon
                                        value={dob}
                                        onChange={(e) => setDob(e.target.value)}
                                    />
                                </FormField>
                                <FormField label="Gender" required>
                                    <Select
                                        value={gender}
                                        onChange={(e) => setGender(e.target.value)}
                                    >
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </Select>
                                </FormField>
                            </div>

                            <FormField label="Residential Address" required icon={MapPin}>
                                <Textarea
                                    required
                                    rows={2}
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="Street, City, District, PIN code"
                                />
                            </FormField>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField label="Parent / Guardian Name" icon={User}>
                                    <Input
                                        type="text"
                                        hasIcon
                                        value={guardianName}
                                        onChange={(e) => setGuardianName(e.target.value)}
                                        placeholder="Father / Mother Name"
                                    />
                                </FormField>
                                <FormField label="Guardian Phone" icon={Phone}>
                                    <Input
                                        type="tel"
                                        hasIcon
                                        value={guardianPhone}
                                        onChange={(e) => setGuardianPhone(e.target.value)}
                                        placeholder="+91 9876543210"
                                    />
                                </FormField>
                            </div>
                        </div>

                        {/* Step 2: Payment Details & Screenshot */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-4">
                            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                                <span className="w-6 h-6 rounded-full bg-[#0B192C] text-white flex items-center justify-center text-xs">2</span>
                                <span>Fee Payment Verification</span>
                            </h3>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField label="Payment Method" required icon={CreditCard}>
                                    <Select
                                        hasIcon
                                        value={paymentMethod}
                                        onChange={(e) => setPaymentMethod(e.target.value)}
                                    >
                                        <option value="Google Pay / PhonePe (UPI)">Google Pay / PhonePe (UPI)</option>
                                        <option value="Net Banking / IMPS / NEFT">Net Banking / IMPS / NEFT</option>
                                        <option value="Direct Cash at Campus">Direct Cash at Theni Campus</option>
                                    </Select>
                                </FormField>
                                <FormField label="Transaction UTR / Reference No" required>
                                    <Input
                                        type="text"
                                        required
                                        value={paymentUtr}
                                        onChange={(e) => setPaymentUtr(e.target.value)}
                                        placeholder="e.g. UPI/2026/898912345678"
                                        className="font-mono"
                                    />
                                </FormField>
                            </div>

                            {/* Payment Screenshot Upload */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                    Upload Payment Screenshot * (Receipt or Confirmation Screen)
                                </label>
                                <div className="flex items-center gap-3">
                                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition">
                                        <span>📷 Choose Screenshot</span>
                                        <input
                                            type="file"
                                            accept="image/*,.pdf"
                                            className="hidden"
                                            onChange={(e) => handleFileUpload(e, setPaymentScreenshot, 'payment')}
                                        />
                                    </label>
                                    {uploadingField === 'payment' && (
                                        <span className="text-xs text-slate-400 animate-pulse">Uploading file...</span>
                                    )}
                                    {paymentScreenshot && (
                                        <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                                            ✓ Uploaded
                                        </span>
                                    )}
                                </div>
                                {paymentScreenshot && (
                                    <div className="mt-2 p-2 bg-slate-50 rounded-xl border border-slate-200 inline-block">
                                        <img src={paymentScreenshot} alt="Payment Proof" className="w-28 h-20 object-cover rounded-lg" />
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Step 3: Identity & Student Proofs */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-4">
                            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">3</span>
                                <span>Verification Documents</span>
                            </h3>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {/* Aadhaar Card */}
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                                    <p className="text-xs font-bold text-slate-800">Aadhaar Card (Front/Back)</p>
                                    <label className="cursor-pointer block text-center py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold">
                                        {aadhaarCard ? '✓ Change Aadhaar' : '📁 Upload Aadhaar'}
                                        <input
                                            type="file"
                                            accept="image/*,.pdf"
                                            className="hidden"
                                            onChange={(e) => handleFileUpload(e, setAadhaarCard, 'aadhaar')}
                                        />
                                    </label>
                                    {uploadingField === 'aadhaar' && <p className="text-[10px] text-slate-400">Uploading...</p>}
                                    {aadhaarCard && (
                                        <img src={aadhaarCard} alt="Aadhaar" className="w-full h-16 object-cover rounded-lg" />
                                    )}
                                </div>

                                {/* Student ID Proof */}
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                                    <p className="text-xs font-bold text-slate-800">College / Student ID Proof</p>
                                    <label className="cursor-pointer block text-center py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold">
                                        {studentProof ? '✓ Change ID Proof' : '📁 Upload ID Proof'}
                                        <input
                                            type="file"
                                            accept="image/*,.pdf"
                                            className="hidden"
                                            onChange={(e) => handleFileUpload(e, setStudentProof, 'studentProof')}
                                        />
                                    </label>
                                    {uploadingField === 'studentProof' && <p className="text-[10px] text-slate-400">Uploading...</p>}
                                    {studentProof && (
                                        <img src={studentProof} alt="Student Proof" className="w-full h-16 object-cover rounded-lg" />
                                    )}
                                </div>

                                {/* Passport Photo */}
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                                    <p className="text-xs font-bold text-slate-800">Passport Size Photo</p>
                                    <label className="cursor-pointer block text-center py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold">
                                        {passportPhoto ? '✓ Change Photo' : '📷 Upload Photo'}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => handleFileUpload(e, setPassportPhoto, 'photo')}
                                        />
                                    </label>
                                    {uploadingField === 'photo' && <p className="text-[10px] text-slate-400">Uploading...</p>}
                                    {passportPhoto && (
                                        <img src={passportPhoto} alt="Photo" className="w-16 h-16 mx-auto object-cover rounded-full border border-slate-200" />
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <div className="pt-2">
                            <FormButton
                                type="submit"
                                variant="primary"
                                size="lg"
                                loading={submitting}
                                icon={ShieldCheck}
                                className="w-full !py-3.5 !rounded-2xl !text-sm !font-bold"
                            >
                                {submitting ? 'Submitting Admission Packet...' : 'Submit Completed Registration & Proofs'}
                            </FormButton>
                            <p className="text-center text-xs text-slate-400 mt-2">
                                By submitting, you confirm that the uploaded payment reference and identity documents are authentic.
                            </p>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default CompleteRegistration;
