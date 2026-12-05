import React, { useState, useEffect } from 'react';
import { Lock, Printer, Info, Clock, CheckCircle } from 'lucide-react';
import api from '../../../services/api';

const InternCertificate = () => {
    const [cert, setCert] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCert = async () => {
            try {
                const res = await api.get('/intern-portal/certificate');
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
                        border: 3px double #1e3a8a !important;
                        border-radius: 16px !important;
                        background: #0B192C !important;
                        color: white !important;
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
                        <span>Internship Completion Credential</span>
                        {isApproved ? (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle className="w-3 h-3 inline mr-0.5" /> Accredited &amp; Issued
                            </span>
                        ) : (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Pending Mentor, HR &amp; Admin Sign-Off
                            </span>
                        )}
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">Accreditation status, verified completion certificate, and public validation link</p>
                </div>
                {isApproved && (
                    <button
                        onClick={handlePrint}
                        className="no-print px-5 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                    >
                        <Printer className="w-4 h-4" /> <span>Print Internship Certificate</span>
                    </button>
                )}
            </div>

            {/* Case 1: NOT APPROVED - Pending Verification Gate */}
            {!isApproved ? (
                <div className="bg-white rounded-3xl border border-slate-200/90 p-8 shadow-xs space-y-6 text-center max-w-2xl mx-auto">
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                        <Lock className="w-7 h-7" />
                    </div>

                    <div>
                        <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 mb-2 uppercase tracking-wider">
                            Accreditation Review In Progress
                        </span>
                        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                            Internship Completion Under Verification
                        </h2>
                        <p className="text-xs text-slate-600 max-w-md mx-auto mt-2 leading-relaxed">
                            Hello <strong className="text-slate-900">{cert.intern_name}</strong>, your engineering deliverables for the <strong className="text-slate-900">{cert.internship_title}</strong> are undergoing final verification by your <strong>Technical Mentor, HR, and Admin</strong>.
                        </p>
                    </div>

                    {/* Criteria Checklist */}
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 text-left space-y-2 text-xs">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Internship Accreditation Checkpoints
                        </p>
                        {cert.eligibility_criteria?.map((c, i) => (
                            <div key={i} className={`flex items-center justify-between p-2.5 rounded-xl border ${
                                c.status.includes('MET')
                                    ? 'bg-white border-slate-200/60'
                                    : 'bg-amber-50/70 border-amber-200 text-amber-900 font-semibold'
                            }`}>
                                <span className="text-slate-700 font-medium">{c.criterion}</span>
                                <span className={`flex items-center gap-1 ${c.status.includes('MET') ? 'font-bold text-emerald-700' : 'font-bold text-amber-800'}`}>
                                    {c.status.includes('MET')
                                        ? <CheckCircle className="w-3.5 h-3.5" />
                                        : <Clock className="w-3.5 h-3.5" />
                                    }
                                    {c.status}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200/60 text-xs text-blue-900 text-left flex items-start gap-2.5">
                        <Info className="w-4 h-4 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                            Once your project evaluation and sprint deliverables receive final sign-off from HR and Admin, your certificate will immediately unlock here with official verification credential ID.
                        </p>
                    </div>
                </div>
            ) : (
                /* Case 2: APPROVED - Full Printable Certificate */
                <>
                    {/* Accreditation Checklist */}
                    <div className="no-print bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                        <h2 className="text-xs font-bold text-slate-800 mb-2 uppercase tracking-wider">Accreditation Requirements Fulfilled</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {cert.eligibility_criteria?.map((c, i) => (
                                <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                                    <span className="font-semibold text-slate-700 truncate">{c.criterion}</span>
                                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[11px] flex items-center gap-1">
                                        <CheckCircle className="w-3 h-3" /> {c.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Certificate Preview Card */}
                    <div 
                        id="printable-certificate"
                        className="bg-gradient-to-br from-slate-950 via-[#0B192C] to-slate-900 p-8 sm:p-12 rounded-3xl border-2 border-blue-400/40 text-white shadow-2xl relative overflow-hidden text-center"
                    >
                        <div className="max-w-2xl mx-auto">
                            <div className="text-5xl mb-3 flex items-center justify-center">
                                <img src="/logo.png" alt="Logo" className="w-10 h-10 object-contain rounded-lg" />
                            </div>                    
                            <p className="text-xs font-bold text-blue-300 tracking-widest uppercase">
                                Zhahi Tech Training &amp; Zhahi Info Tech
                            </p>
                            
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 font-serif tracking-tight">
                                Certificate of Internship Completion
                            </h2>

                            <p className="text-xs text-blue-200 mt-4 uppercase tracking-wider">This certificate is awarded to</p>
                            <p className="text-2xl sm:text-3xl font-bold text-blue-200 mt-1 border-b-2 border-blue-500/60 pb-2 inline-block font-serif">
                                {cert.intern_name}
                            </p>

                            <p className="text-xs sm:text-sm text-slate-200 mt-4 max-w-xl mx-auto leading-relaxed">
                                for successfully fulfilling the professional engineering internship as part of the <strong className="text-white font-bold">{cert.internship_title}</strong> in the {cert.department} Department from {cert.start_date} to {cert.end_date}.
                            </p>

                            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-blue-800/60 text-xs">
                                <div className="text-left">
                                    <span className="text-blue-400 block text-[10px] uppercase tracking-wider">Credential Identifier</span>
                                    <span className="font-mono font-bold text-blue-200">{cert.certificate_id}</span>
                                </div>
                                <div className="text-center">
                                    <span className="text-blue-400 block text-[10px] uppercase tracking-wider">Accreditation Authority</span>
                                    <span className="font-semibold text-white">Zhahi Tech Training &amp; Zhahi Info Tech</span>
                                </div>
                                <div className="text-right">
                                    <span className="text-blue-400 block text-[10px] uppercase tracking-wider">Verification Status</span>
                                    <span className="font-bold text-emerald-400 flex items-center gap-1 justify-end">Authenticated <CheckCircle className="w-3.5 h-3.5" /></span>
                                </div>
                            </div>

                            {/* Signatures */}
                            <div className="mt-8 pt-6 border-t border-slate-700/60 flex items-center justify-between text-xs">
                                <div className="text-left">
                                    <div className="w-28 border-b border-slate-500 pb-1 mb-1 text-[11px] font-signature italic text-blue-200">
                                        Engineering Mentor
                                    </div>
                                    <span className="text-[10px] text-slate-400">Technical Lead</span>
                                </div>
                                <div className="w-16 h-16 rounded-full border border-blue-400/60 bg-blue-950/60 flex items-center justify-center text-center p-1 text-[9px] font-bold text-blue-300 uppercase tracking-tighter">
                                    Official Verified
                                </div>
                                <div className="text-right">
                                    <div className="w-28 border-b border-slate-500 pb-1 mb-1 text-[11px] font-signature italic text-blue-200">
                                        Zhahi Info Tech
                                    </div>
                                    <span className="text-[10px] text-slate-400">Managing Director</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {isApproved && (
                <div className="no-print flex justify-end gap-3">
                    <button
                        onClick={handlePrint}
                        className="px-5 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                    >
                        <Printer className="w-4 h-4" /> <span>Print Internship Certificate</span>
                    </button>
                </div>
            )}
        </div>
    );
};

export default InternCertificate;
