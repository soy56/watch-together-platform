import React from 'react';
import { cn } from '../utils/cn';

const Input = ({ label, error, className = '', containerClassName, icon: Icon, ...props }) => {
    return (
        <div className={cn("flex flex-col gap-2", containerClassName)}>
            {label && (
                <label className="text-sm font-medium text-gray-300 ml-1">
                    {label}
                </label>
            )}
            <div className="relative group">
                {Icon && (
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors">
                        <Icon size={18} />
                    </div>
                )}
                <input
                    className={cn(
                        "w-full bg-bg-card/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 transition-all duration-200",
                        "focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 focus:bg-bg-card",
                        "hover:border-white/20",
                        Icon && "pl-10",
                        error && "border-red-500/50 focus:border-red-500/50 focus:ring-red-500/20",
                        className
                    )}
                    {...props}
                />
            </div>
            {error && (
                <span className="text-xs text-red-400 ml-1 animate-in slide-in-from-top-1">{error}</span>
            )}
        </div>
    );
};

export default Input;