import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../../services/api';

const StudentFees = () => {
    const [feeData, setFeeData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFees = async () => {
            try {
                const res = await api.get('/student-portal/fees');
                setFeeData(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchFees();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading fee details...</div>;
    if (!feeData) return <div className="p-8 text-center text-slate-500">Fee records unavailable.</div>;

    const { summary, payment_history } = feeData;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Fee Structure & Balance</h1>
                    <p className="text-xs text-slate-500">Course fee breakdown, pending installment dues, and payment options</p>
                </div>
                <Link
                    to="/student/payments"
                    className="px-4 py-2 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-semibold rounded-xl transition no-underline flex items-center gap-1.5"
                >
                    <span>🧾</span> <span>View Receipts History</span>
                </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Total Course Fees</span>
                    <p className="text-2xl font-extrabold text-slate-900 mt-1">₹{summary.total_fees.toLocaleString('en-IN')}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">Plan: {summary.payment_type}</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Paid Till Date</span>
                    <p className="text-2xl font-extrabold text-emerald-600 mt-1">₹{summary.paid_fees.toLocaleString('en-IN')}</p>
                    <span className="text-[10px] text-emerald-700 font-semibold mt-1 block">Verified Receipts</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Pending Due</span>
                    <p className={`text-2xl font-extrabold mt-1 ${summary.pending_fees > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        ₹{summary.pending_fees.toLocaleString('en-IN')}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">{summary.status}</span>
                </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
                <h2 className="text-sm font-bold text-slate-800 mb-4">Payment Methods Accepted at Desk</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <strong className="text-slate-800 block mb-0.5">UPI / QR Code:</strong>
                        <span>Scan at reception desk for instant fee receipt generation.</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <strong className="text-slate-800 block mb-0.5">Bank Transfer:</strong>
                        <span>NEFT / IMPS transfer to academy official current account.</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <strong className="text-slate-800 block mb-0.5">Cash / Cheque:</strong>
                        <span>Direct payment at accounts counter during working hours.</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentFees;
