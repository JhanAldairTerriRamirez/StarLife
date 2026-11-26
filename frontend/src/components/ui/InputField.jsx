import React from 'react';

/**
 * InputField: Campo de entrada accesible estándar con soporte para monedas y prefijos.
 */
export default function InputField({
    label,
    id,
    prefix = null,
    isNumeric = false,
    error = null,
    className = "",
    ...props
}) {
    return (
        <div className="w-full space-y-1">
            {label && (
                <label htmlFor={id} className="block text-xs font-semibold text-slate-700">
                    {label}
                </label>
            )}
            <div className="relative rounded-lg shadow-2xs">
                {prefix && (
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500 font-semibold text-sm">
                        {prefix}
                    </div>
                )}
                <input
                    id={id}
                    className={`block w-full rounded-lg border text-sm transition-colors duration-140 min-h-[44px] px-3 py-1.5 ${
                        prefix ? 'pl-8' : ''
                    } ${
                        isNumeric ? 'font-sans font-semibold tabular-nums text-right' : 'text-slate-900'
                    } ${
                        error 
                            ? 'border-rose-300 text-rose-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-500' 
                            : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700'
                    } focus:outline-none ${className}`}
                    {...props}
                />
            </div>
            {error && (
                <p className="text-xs font-medium text-rose-600 mt-0.5">{error}</p>
            )}
        </div>
    );
}
