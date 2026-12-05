import React, { useState, useEffect } from 'react';
import { Lock, Printer, Info, Clock, CheckCircle } from 'lucide-react';
import api from '../../../services/api';

const StudentCertificates = () => {
    const [cert, setCert] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCert = async () => {
            try {
                const res = await api.get('/student-portal/certificates');
                setCert(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchCert();
    }, []);

    const handlePrint = () => {
        window.print();
    };

    if (loading) return <div className="p-8 text-center text-xs text-slate-400">Loading certificate status...</div>;
    if (!cert) return <div className="p-8 text-center text-xs text-slate-500">Certificate records unavailable.</div>;

    const isApproved = Boolean(cert.is_approved);

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <style>{`
                @media print {
                    aside, header, nav, button, .no-print {
                        display: none !important;
                    }
                    html, body, #root, main {
                        background: white !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        overflow: visible !important;
                        height: auto !important;
                        width: 100% !important;
                    }
                    body * {
                        visibility: hidden !important;
                    }
                    #printable-certificate, #printable-certificate * {
                        visibility: visible !important;
                    }
                    #printable-certificate {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        margin: 0 auto !important;
                        padding: 40px 48px !important;
                        box-shadow: none !important;
                        border: 3px double #d97706 !important;
                        border-radius: 16px !important;
                        background: white !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    @page {
                        size: landscape;
                        margin: 10mm;
                    }
                }
            `}</style>

            {/* Header */}
            <div className="no-print flex items-center justify-between pb-3 border-b border-slate-200">
                <div>
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        <span>Course Completion Certificate</span>
                        {isApproved ? (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> Verified &amp; Issued
                            </span>
                        ) : (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Pending Admin &amp; HR Approval
                            </span>
                        )}
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">Official course credentials, accreditation status, and verifiable completion certification</p>
                </div>
                {isApproved && (
                    <button
                        onClick={handlePrint}
                        className="no-print px-5 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                    >
                        <Printer className="w-4 h-4" /> <span>Print Certificate</span>
                    </button>
                )}
            </div>

            {/* Case 1: NOT APPROVED - Pending Admin / HR Verification Gate */}
            {!isApproved ? (
                <div className="bg-white rounded-3xl border border-slate-200/90 p-8 shadow-xs space-y-6 text-center max-w-2xl mx-auto">
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                        <Lock className="w-7 h-7" />
                    </div>

                    <div>
                        <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 mb-2 uppercase tracking-wider">
                            Verification In Progress
                        </span>
                        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                            Certificate Under Verification
                        </h2>
                        <p className="text-xs text-slate-600 max-w-md mx-auto mt-2 leading-relaxed">
                            Hello <strong className="text-slate-900">{cert.student_name}</strong>, your course completion for <strong className="text-slate-900">{cert.course_name}</strong> is currently undergoing academic audit and approval by <strong>Admin &amp; HR</strong>.
                        </p>
                    </div>

                    {/* Criteria Checklist */}
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 text-left space-y-2.5 text-xs">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Accreditation Checkpoints
                        </p>
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/60">
                            <span className="text-slate-700 font-medium">1. Curriculum &amp; Practical Syllabus Completion</span>
                            <span className="font-bold text-emerald-700 flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> Completed</span>
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/60">
                            <span className="text-slate-700 font-medium">2. Capstone Project Submission &amp; Viva Voce</span>
                            <span className="font-bold text-emerald-700 flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> Submitted</span>
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/60">
                            <span className="text-slate-700 font-medium">3. Minimum Attendance &amp; Lab Hours</span>
                            <span className="font-bold text-emerald-700 flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> Verified</span>
                        </div>
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900">
                            <span className="font-semibold">4. Academic Admin &amp; HR Final Sign-Off</span>
                            <span className="font-bold flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Awaiting Approval</span>
                        </div>
                    </div>

                    <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200/60 text-xs text-blue-900 text-left flex items-start gap-2.5">
                        <Info className="w-4 h-4 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                            Once your instructor and HR coordinator verify the final completion status, your official certificate will automatically unlock here for viewing and high-resolution printing.
                        </p>
                    </div>
                </div>
            ) : (
                /* Case 2: APPROVED - Full Printable Certificate */
                <div 
                    id="printable-certificate"
                    className="bg-gradient-to-br from-amber-50/60 via-white to-amber-50/30 p-8 sm:p-12 rounded-3xl border-2 border-amber-300/80 shadow-lg relative overflow-hidden text-center"
                >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-amber-200/20 rounded-full blur-2xl" />
                    <div className="max-w-2xl mx-auto">
                        {/* Organization Header */}
                        <div className="flex items-center justify-center gap-3 mb-2">
                            <img src="/logo.png" alt="Zhahi Tech Logo" className="w-10 h-10 object-contain rounded-lg" />
                        </div>
                        <p className="text-xs font-bold text-amber-900 tracking-widest uppercase">
                            Zhahi Tech Training &amp; Zhahi Info Tech
                        </p>
                        
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 font-serif tracking-tight">
                            Certificate of Course Completion
                        </h2>
                        
                        <p className="text-xs text-slate-500 mt-4 uppercase tracking-wider">This is to certify that</p>
                        <p className="text-2xl sm:text-3xl font-bold text-blue-900 mt-1 border-b-2 border-amber-300 pb-2 inline-block font-serif">
                            {cert.student_name}
                        </p>
                        
                        <p className="text-xs sm:text-sm text-slate-600 mt-4 max-w-xl mx-auto leading-relaxed">
                            has successfully completed the comprehensive professional training program in <strong className="text-slate-900 font-bold">{cert.course_name}</strong> and satisfied all academic curriculum, hands-on project evaluations, and attendance criteria.
                        </p>

                        {/* Metadata Details */}
                        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-amber-200 text-xs">
                            <div className="text-left">
                                <span className="text-slate-400 block text-[10px] uppercase tracking-wider">Certificate Number</span>
                                <span className="font-mono font-bold text-slate-800">{cert.certificate_number}</span>
                            </div>
                            <div className="text-center">
                                <span className="text-slate-400 block text-[10px] uppercase tracking-wider">Issue Date</span>
                                <span className="font-semibold text-slate-800">{cert.issue_date}</span>
                            </div>
                            <div className="text-center">
                                <span className="text-slate-400 block text-[10px] uppercase tracking-wider">Academic Grade</span>
                                <span className="font-bold text-emerald-700">{cert.grade}</span>
                            </div>
                            <div className="text-right">
                                <span className="text-slate-400 block text-[10px] uppercase tracking-wider">Accreditation</span>
                                <span className="font-bold text-slate-900">Zhahi Tech Training &amp; Zhahi Info Tech</span>
                            </div>
                        </div>

                        {/* Signatures */}
                        <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between text-xs">
                            <div className="text-left">
                                <div className="w-28 border-b border-slate-400 pb-1 mb-1 text-[11px] font-signature italic text-slate-700">
                                    Academic Lead
                                </div>
                                <span className="text-[10px] text-slate-400">Program Director</span>
                            </div>
                            <div className="w-16 h-16 rounded-full border border-amber-300/80 bg-amber-50/50 flex items-center justify-center text-center p-1 text-[9px] font-bold text-amber-800 uppercase tracking-tighter">
                                Official Verified
                            </div>
                            <div className="text-right">
                                <div className="w-28 border-b border-slate-400 pb-1 mb-1 text-[11px] font-signature italic text-slate-700">
                                    Zhahi Info Tech
                                </div>
                                <span className="text-[10px] text-slate-400">Managing Director</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {isApproved && (
                <div className="no-print flex justify-end gap-3">
                    <button
                        onClick={handlePrint}
                        className="px-5 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                    >
                        <Printer className="w-4 h-4" /> <span>Print Certificate</span>
                    </button>
                </div>
            )}
        </div>
    );
};

export default StudentCertificates;
