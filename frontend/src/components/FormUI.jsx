import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, X, AlertCircle } from 'lucide-react';

/**
 * Enterprise Form UI Components
 * Unified design system for HR, Admin, Super Admin, Staff, Student, and Intern portals.
 */

// Form Field Wrapper
export const FormField = ({
    label,
    required = false,
    error,
    hint,
    icon: Icon,
    children,
    className = '',
}) => {
    return (
        <div className={`space-y-1.5 ${className}`}>
            {label && (
                <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700 tracking-tight">
                        {label} {required && <span className="text-rose-500 font-bold">*</span>}
                    </label>
                    {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
                </div>
            )}
            <div className="relative">
                {Icon && (
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                        <Icon className="w-4 h-4" />
                    </div>
                )}
                {children}
            </div>
            {error && (
                <div className="flex items-center gap-1.5 text-[11px] text-rose-600 font-medium mt-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{error}</span>
                </div>
            )}
        </div>
    );
};

// Form Text/Email/Number/Date Input
export const Input = React.forwardRef(({
    hasIcon = false,
    hasRightIcon = false,
    error = false,
    className = '',
    ...props
}, ref) => {
    return (
        <input
            ref={ref}
            className={`w-full ${hasIcon ? 'pl-10' : 'px-3.5'} ${hasRightIcon ? 'pr-10' : 'pr-3.5'} py-2.5 rounded-xl border text-xs text-slate-800 bg-slate-50/50 hover:bg-white focus:bg-white transition-all outline-none shadow-2xs ${
                error
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15'
            } placeholder:text-slate-400 disabled:bg-slate-100 disabled:cursor-not-allowed ${className}`}
            {...props}
        />
    );
});
Input.displayName = 'Input';

// Password Input with built-in toggle
export const PasswordInput = React.forwardRef(({
    hasIcon = false,
    error = false,
    className = '',
    ...props
}, ref) => {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="relative">
            <input
                ref={ref}
                type={showPassword ? 'text' : 'password'}
                className={`w-full ${hasIcon ? 'pl-10' : 'px-3.5'} pr-10 py-2.5 rounded-xl border text-xs text-slate-800 bg-slate-50/50 hover:bg-white focus:bg-white transition-all outline-none shadow-2xs ${
                    error
                        ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                        : 'border-slate-200 focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15'
                } placeholder:text-slate-400 ${className}`}
                {...props}
            />
            <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer transition"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
        </div>
    );
});
PasswordInput.displayName = 'PasswordInput';

// Form Select Input
export const Select = React.forwardRef(({
    hasIcon = false,
    error = false,
    children,
    className = '',
    ...props
}, ref) => {
    return (
        <select
            ref={ref}
            className={`w-full ${hasIcon ? 'pl-10' : 'px-3.5'} pr-8 py-2.5 rounded-xl border text-xs text-slate-800 bg-slate-50/50 hover:bg-white focus:bg-white transition-all outline-none shadow-2xs cursor-pointer ${
                error
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15'
            } ${className}`}
            {...props}
        >
            {children}
        </select>
    );
});
Select.displayName = 'Select';

// Form Textarea Input
export const Textarea = React.forwardRef(({
    error = false,
    className = '',
    rows = 3,
    ...props
}, ref) => {
    return (
        <textarea
            ref={ref}
            rows={rows}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-slate-800 bg-slate-50/50 hover:bg-white focus:bg-white transition-all outline-none shadow-2xs ${
                error
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15'
            } placeholder:text-slate-400 resize-y ${className}`}
            {...props}
        />
    );
});
Textarea.displayName = 'Textarea';

// Primary / Secondary Form Button
export const FormButton = ({
    type = 'button',
    variant = 'primary', // 'primary' | 'secondary' | 'danger' | 'ghost' | 'success'
    size = 'md', // 'sm' | 'md' | 'lg'
    loading = false,
    disabled = false,
    icon: Icon,
    children,
    className = '',
    onClick,
    ...props
}) => {
    const baseClasses = 'inline-flex items-center justify-center font-semibold rounded-xl transition-all cursor-pointer select-none active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 shadow-2xs';

    const sizeClasses = {
        sm: 'px-3 py-1.5 text-[11px] gap-1.5',
        md: 'px-4 py-2.5 text-xs gap-2',
        lg: 'px-6 py-3 text-sm gap-2.5',
    }[size] || 'px-4 py-2.5 text-xs gap-2';

    const variantClasses = {
        primary: 'bg-[#0B192C] hover:bg-blue-900 text-white shadow-blue-950/10',
        blue: 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20',
        secondary: 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200',
        danger: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20',
        success: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20',
        ghost: 'bg-transparent hover:bg-slate-100 text-slate-600 shadow-none',
    }[variant] || 'bg-[#0B192C] hover:bg-blue-900 text-white';

    return (
        <button
            type={type}
            disabled={disabled || loading}
            onClick={onClick}
            className={`${baseClasses} ${sizeClasses} ${variantClasses} ${className}`}
            {...props}
        >
            {loading ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : Icon ? (
                <Icon className="w-4 h-4 shrink-0" />
            ) : null}
            <span>{children}</span>
        </button>
    );
};

// Form Modal Wrapper
export const FormModal = ({
    isOpen,
    onClose,
    title,
    subtitle,
    icon: Icon,
    badge,
    maxWidth = 'max-w-xl',
    children,
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs animate-fadeIn">
            <div className={`bg-white rounded-none border-x border-slate-200 shadow-2xl w-full ${maxWidth} h-[100dvh] overflow-hidden transition-all flex flex-col`}>
                {/* Header */}
                <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#0B192C] text-white flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        {Icon && (
                            <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-400/30 flex items-center justify-center text-blue-400 shrink-0">
                                <Icon className="w-4 h-4" />
                            </div>
                        )}
                        <div className="min-w-0">
                            <div className="flex items-center flex-wrap gap-2">
                                <h3 className="font-bold text-sm tracking-tight text-white truncate">{title}</h3>
                                {badge && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30 whitespace-nowrap">
                                        {badge}
                                    </span>
                                )}
                            </div>
                            {subtitle && <p className="text-[11px] text-blue-200/80 mt-0.5 truncate">{subtitle}</p>}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition cursor-pointer"
                        aria-label="Close modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Content */}
                <div className="overflow-y-auto flex-1">
                    {children}
                </div>
            </div>
        </div>
    );
};

export default {
    FormField,
    Input,
    PasswordInput,
    Select,
    Textarea,
    FormButton,
    FormModal,
};
