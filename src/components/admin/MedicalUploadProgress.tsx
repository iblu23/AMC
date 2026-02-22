import React from 'react';
import { Check, AlertCircle, Activity } from 'lucide-react';

export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

interface MedicalUploadProgressProps {
    progress: number;
    status: UploadStatus;
    className?: string;
}

export default function MedicalUploadProgress({
    progress,
    status,
    className = '',
}: MedicalUploadProgressProps) {
    if (status === 'idle') return null;

    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
        <div
            className={`flex flex-col items-center justify-center p-6 bg-white rounded-xl shadow-sm border border-blue-100 ${className}`}
        >
            <div className="relative flex items-center justify-center w-24 h-24">
                {/* Rotating Dashed Outer Ring (Medical/Tech feel) */}
                {status === 'uploading' && (
                    <svg
                        className="absolute inset-0 w-full h-full animate-[spin_3s_linear_infinite]"
                        viewBox="0 0 100 100"
                    >
                        <circle
                            cx="50"
                            cy="50"
                            r={radius + 6}
                            className="text-blue-100 stroke-current"
                            strokeWidth="2"
                            fill="transparent"
                            strokeDasharray="4 8"
                        />
                    </svg>
                )}

                {/* Background Track */}
                <svg
                    className="absolute inset-0 w-full h-full transform -rotate-90"
                    viewBox="0 0 100 100"
                >
                    <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        className="text-slate-100 stroke-current"
                        strokeWidth="4"
                        fill="transparent"
                    />
                    {/* Progress Fill */}
                    <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        className={`stroke-current transition-all duration-300 ease-out ${
                            status === 'error'
                                ? 'text-red-500'
                                : status === 'success'
                                  ? 'text-emerald-500'
                                  : 'text-blue-600'
                        }`}
                        strokeWidth="4"
                        fill="transparent"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                    />
                </svg>

                {/* Center Icon (Heartbeat Pulse) */}
                <div className="absolute flex items-center justify-center w-full h-full">
                    {status === 'uploading' && (
                        <Activity className="w-8 h-8 text-blue-600 animate-pulse" />
                    )}
                    {status === 'success' && <Check className="w-8 h-8 text-emerald-500" />}
                    {status === 'error' && <AlertCircle className="w-8 h-8 text-red-500" />}
                </div>
            </div>

            {/* Status Text */}
            <div className="mt-4 text-sm font-medium text-center">
                {status === 'uploading' && (
                    <span className="text-blue-700">Przesyłanie... {Math.round(progress)}%</span>
                )}
                {status === 'success' && (
                    <span className="text-emerald-600">Przesłano pomyślnie</span>
                )}
                {status === 'error' && <span className="text-red-600">Błąd przesyłania</span>}
            </div>
        </div>
    );
}
