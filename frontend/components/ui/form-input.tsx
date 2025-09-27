"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface FormInputProps
	extends React.InputHTMLAttributes<HTMLInputElement> {
	label?: string;
	required?: boolean;
	error?: string;
}

const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
	({ className, label, required, error, ...props }, ref) => {
		return (
			<div className="space-y-2">
				{label && (
					<label className="text-xs text-gray-400 uppercase tracking-wider font-medium">
						{label} {required && "*"}
					</label>
				)}
				<div className="relative">
					<input
						className={cn(
							"flex h-10 w-full rounded-full border border-white/20 bg-black/20 backdrop-blur-sm px-4 py-2 text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500/50 focus:border-yellow-500/50 disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-300 hover:border-white/30 hover:bg-black/30 shadow-lg shadow-black/20 relative overflow-hidden",
							error && "border-red-500/50 focus:ring-red-500/50 bg-red-900/10",
							className
						)}
						ref={ref}
						{...props}
					/>
					{/* Shine effect overlay */}
					<div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
				</div>
				{error && <p className="text-xs text-red-400">{error}</p>}
			</div>
		);
	}
);
FormInput.displayName = "FormInput";

export { FormInput };
