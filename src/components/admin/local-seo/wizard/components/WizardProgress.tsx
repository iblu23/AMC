'use client';

import type { WizardStep } from '../types';
import { MapPin, User, Stethoscope, Link2, CheckCircle } from 'lucide-react';

interface StepInfo {
    id: WizardStep;
    label: string;
    icon: typeof MapPin;
}

interface WizardProgressProps {
    steps: StepInfo[];
    currentStep: WizardStep;
}

export function WizardProgress({ steps, currentStep }: WizardProgressProps) {
    const currentIndex = steps.findIndex((s) => s.id === currentStep);

    return (
        <div className="relative">
            {/* Progress Line */}
            <div className="absolute top-5 left-0 right-0 h-0.5 bg-[#E8E3E1]" />
            <div
                className="absolute top-5 left-0 h-0.5 bg-gradient-to-r from-[#775262] to-[#CEA378] transition-all duration-300"
                style={{ width: `${(currentIndex / (steps.length - 1)) * 100}%` }}
            />

            {/* Steps */}
            <div className="relative flex justify-between">
                {steps.map((step, index) => {
                    const isCompleted = index < currentIndex;
                    const isCurrent = index === currentIndex;
                    const isPending = index > currentIndex;

                    return (
                        <div key={step.id} className="flex flex-col items-center">
                            {/* Step Circle */}
                            <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                                    isCompleted
                                        ? 'bg-[#775262] border-[#775262]'
                                        : isCurrent
                                          ? 'bg-white border-[#775262]'
                                          : 'bg-white border-[#E8E3E1]'
                                }`}
                            >
                                {isCompleted ? (
                                    <CheckCircle className="w-5 h-5 text-white" />
                                ) : (
                                    <step.icon
                                        className={`w-5 h-5 ${
                                            isCurrent ? 'text-[#775262]' : 'text-[#8FA0B4]'
                                        }`}
                                    />
                                )}
                            </div>

                            {/* Step Label */}
                            <span
                                className={`mt-2 text-xs font-medium transition-colors ${
                                    isCompleted
                                        ? 'text-[#775262]'
                                        : isCurrent
                                          ? 'text-[#2D202C]'
                                          : 'text-[#8FA0B4]'
                                }`}
                            >
                                {step.label}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default WizardProgress;
