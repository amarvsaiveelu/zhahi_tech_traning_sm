import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const StudentPayments = () => {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPayments = async () => {
            try {
                const res = await api.get('/student-portal/fees');
                setHistory(res.data.payment_history || []);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchPayments();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading payment receipts...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Payment History & Receipts</h1>
                <p className="text-xs text-slate-500">Record of official fee installments received by Zhahi Tech Academy</p>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-800">Receipts Generated</h2>
                    <span className="text-xs text-slate-400">Total {history.length} transactions</span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 font-semibold">
                                <th className="p-3.5 pl-5">Receipt No</th>
                                <th className="p-3.5">Date</th>
                                <th className="p-3.5">Payment Mode</th>
                                <th className="p-3.5">Amount</th>
                                <th className="p-3.5">Notes</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {history.map((p) => (
                                <tr key={p.id} className="hover:bg-slate-50/70 transition">
                                    <td className="p-3.5 pl-5 font-mono font-bold text-slate-800">{p.receipt_no}</td>
                                    <td className="p-3.5 text-slate-600">{p.payment_date}</td>
                                    <td className="p-3.5 font-medium text-slate-700">{p.payment_mode}</td>
                                    <td className="p-3.5 font-extrabold text-emerald-600">₹{p.amount.toLocaleString('en-IN')}</td>
                                    <td className="p-3.5 text-slate-500">{p.notes || '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default StudentPayments;
