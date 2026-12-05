import React, { useState } from 'react';
import api from '../../../services/api';
import { FormField, PasswordInput, FormButton } from '../../../components/FormUI';
import { Lock, ShieldCheck, CheckCircle2, AlertCircle, KeyRound } from 'lucide-react';

const InternChangePassword = () => {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [msg, setMsg] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const isMatch = newPassword && confirmPassword && newPassword === confirmPassword;
    const isMinLength = newPassword.length >= 6;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMsg('');

        if (newPassword !== confirmPassword) {
            setError('New passwords do not match.');
            return;
        }

        if (newPassword.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }

        setLoading(true);
        try {
            await api.post('/auth/change-password', {
                current_password: currentPassword,
                new_password: newPassword,
            });
            setMsg('Password updated successfully! Please remember your new password for subsequent logins.');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to update password.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200/60 flex items-center justify-center text-indigo-700 shadow-xs">
                    <KeyRound className="w-5 h-5" />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight">Security &amp; Password</h1>
                    <p className="text-xs text-slate-500">Update your intern workspace login credentials</p>
                </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                {msg && (
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{msg}</span>
                    </div>
                )}
                {error && (
                    <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                    <FormField label="Current Password" required icon={Lock}>
                        <PasswordInput
                            required
                            hasIcon
                            value={currentPassword}
                            onChange={e => setCurrentPassword(e.target.value)}
                            placeholder="Enter current password"
                        />
                    </FormField>

                    <FormField label="New Password (Min 6 characters)" required icon={Lock}>
                        <PasswordInput
                            required
                            hasIcon
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                            placeholder="At least 6 characters"
                        />
                    </FormField>

                    <FormField label="Confirm New Password" required icon={Lock}>
                        <PasswordInput
                            required
                            hasIcon
                            value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter new password"
                        />
                    </FormField>

                    {/* Password Requirements Guide */}
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] space-y-1.5">
                        <div className="flex items-center gap-1.5 text-slate-600">
                            <span className={isMinLength ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                                {isMinLength ? '✓' : '•'}
                            </span>
                            <span>At least 6 characters</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600">
                            <span className={isMatch ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                                {isMatch ? '✓' : '•'}
                            </span>
                            <span>Passwords match</span>
                        </div>
                    </div>

                    <FormButton
                        type="submit"
                        variant="primary"
                        loading={loading}
                        icon={ShieldCheck}
                        className="w-full"
                    >
                        {loading ? 'Updating Password...' : 'Save New Password'}
                    </FormButton>
                </form>
            </div>
        </div>
    );
};

export default InternChangePassword;
