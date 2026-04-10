'use client';

import { useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { User } from 'lucide-react';
import { color, shadow, transition, doctorCard, typography, radius } from './tokens';
import type { PricingDoctor } from '@/services/api';

/* ── Props ────────────────────────────────────────────────────────── */

interface DoctorSelectionCardProps {
    doctors: PricingDoctor[];
    selectedDoctorId: number | null;
    onSelect: (doctorId: number | null) => void;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
}

/* ── Avatar sub-component ─────────────────────────────────────────── */

function DoctorAvatarCard({
    doctor,
    isSelected,
    onSelect,
    size,
}: {
    doctor: PricingDoctor;
    isSelected: boolean;
    onSelect: () => void;
    size: number;
}) {
    const displayName = doctor.name;
    const specialization = doctor.specialization ?? doctor.title ?? '';

    return (
        <motion.button
            type="button"
            onClick={onSelect}
            whileHover={{ y: -2, scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            transition={transition.spring}
            className="group/doc flex flex-col items-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.30)] rounded-2xl p-2 sm:p-2.5 min-w-0 cursor-pointer"
            style={{
                borderRadius: radius.md,
                background: isSelected ? color.activeCardBg : 'transparent',
                border: isSelected
                    ? `2px solid ${color.activeCardBorder}`
                    : '2px solid transparent',
                transition: transition.normal,
            }}
            role="option"
            aria-selected={isSelected}
            aria-label={`${displayName}${specialization ? `, ${specialization}` : ''}`}
        >
            {/* Avatar circle */}
            <div
                className="relative rounded-full overflow-hidden shrink-0 transition-shadow"
                style={{
                    width: size,
                    height: size,
                    boxShadow: isSelected ? shadow.avatarActive : shadow.avatar,
                    transition: transition.normal,
                }}
            >
                {doctor.image_url ? (
                    <Image
                        src={doctor.image_url}
                        alt={displayName}
                        width={size}
                        height={size}
                        className="object-cover w-full h-full"
                    />
                ) : (
                    <div
                        className="flex items-center justify-center w-full h-full"
                        style={{
                            background: 'linear-gradient(135deg,#f5ede4 0%,#efe4da 100%)',
                        }}
                    >
                        <User
                            className="text-[#775262]"
                            style={{
                                width: size * 0.42,
                                height: size * 0.42,
                            }}
                        />
                    </div>
                )}

                {/* Active ring overlay */}
                {isSelected && (
                    <motion.div
                        layoutId="doctor-active-ring"
                        className="absolute inset-0 rounded-full pointer-events-none"
                        style={{
                            border: '2.5px solid rgba(119,82,98,0.55)',
                            boxShadow: '0 0 0 1px rgba(119,82,98,0.20)',
                        }}
                        transition={transition.spring}
                    />
                )}
            </div>

            {/* Name */}
            <span
                className="block text-center truncate max-w-[80px] sm:max-w-[96px]"
                style={{
                    ...typography.doctorName,
                    fontFamily: typography.fontFamily.body,
                    color: isSelected ? color.plumDarker : color.plumDark,
                }}
                title={displayName}
            >
                {displayName}
            </span>

            {/* Specialization */}
            {specialization && (
                <span
                    className="block text-center truncate max-w-[80px] sm:max-w-[96px]"
                    style={{
                        ...typography.doctorSpec,
                        fontFamily: typography.fontFamily.body,
                        color: color.plumLight,
                    }}
                    title={specialization}
                >
                    {specialization}
                </span>
            )}
        </motion.button>
    );
}

/* ── All Doctors reset button ─────────────────────────────────────── */

function AllDoctorsCard({
    isSelected,
    onSelect,
    size,
    label,
}: {
    isSelected: boolean;
    onSelect: () => void;
    size: number;
    label: string;
}) {
    return (
        <motion.button
            type="button"
            onClick={onSelect}
            whileHover={{ y: -2, scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            transition={transition.spring}
            className="group/doc flex flex-col items-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.30)] rounded-2xl p-2 sm:p-2.5 min-w-0 cursor-pointer"
            style={{
                borderRadius: radius.md,
                background: isSelected ? color.activeCardBg : 'transparent',
                border: isSelected
                    ? `2px solid ${color.activeCardBorder}`
                    : '2px solid transparent',
                transition: transition.normal,
            }}
            role="option"
            aria-selected={isSelected}
            aria-label={label}
        >
            <div
                className="rounded-full flex items-center justify-center shrink-0"
                style={{
                    width: size,
                    height: size,
                    background: 'linear-gradient(135deg,#f0e8df 0%,#ebe0d5 100%)',
                    boxShadow: isSelected ? shadow.avatarActive : shadow.avatar,
                    transition: transition.normal,
                }}
            >
                <User
                    className="text-[#775262]"
                    style={{ width: size * 0.42, height: size * 0.42 }}
                />
            </div>
            <span
                className="block text-center truncate max-w-[80px] sm:max-w-[96px]"
                style={{
                    ...typography.doctorName,
                    fontFamily: typography.fontFamily.body,
                    color: isSelected ? color.plumDarker : color.plumDark,
                }}
            >
                {label}
            </span>
        </motion.button>
    );
}

/* ── Main component ──────────────────────────────────────────────── */

export default function DoctorSelectionCards({
    doctors,
    selectedDoctorId,
    onSelect,
    t,
}: DoctorSelectionCardProps) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const needsScroll = doctors.length > doctorCard.scrollThreshold;

    /* Scroll selected card into view */
    useEffect(() => {
        if (!scrollRef.current || selectedDoctorId === null) return;
        const el = scrollRef.current.querySelector(`[data-doctor-id="${selectedDoctorId}"]`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
    }, [selectedDoctorId]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            const allIds = [null, ...doctors.map((d) => d.id)];
            const currentIdx = allIds.indexOf(selectedDoctorId);
            let nextIdx = currentIdx;

            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                nextIdx = (currentIdx + 1) % allIds.length;
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                nextIdx = (currentIdx - 1 + allIds.length) % allIds.length;
            }

            if (nextIdx !== currentIdx) {
                onSelect(allIds[nextIdx]);
            }
        },
        [doctors, selectedDoctorId, onSelect]
    );

    /* Responsive avatar size */
    const avatarSize =
        typeof window !== 'undefined' && window.innerWidth >= 1024
            ? doctorCard.avatarSize.lg
            : typeof window !== 'undefined' && window.innerWidth >= 640
              ? doctorCard.avatarSize.sm
              : doctorCard.avatarSize.default;

    return (
        <div
            role="listbox"
            aria-label={t('pricing.selectPhysician', 'Select physician')}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            className="outline-none"
        >
            <div
                ref={scrollRef}
                className={`flex gap-1 sm:gap-2 ${needsScroll ? 'overflow-x-auto amc-scroll pb-2 snap-x snap-mandatory' : 'flex-wrap justify-center'}`}
                style={{ scrollbarGutter: needsScroll ? 'stable' : undefined }}
            >
                {/* "All Doctors" option */}
                <AllDoctorsCard
                    isSelected={selectedDoctorId === null}
                    onSelect={() => onSelect(null)}
                    size={avatarSize}
                    label={t('pricing.allDoctors', 'All doctors')}
                />

                {/* Individual doctors */}
                {doctors.map((doctor) => (
                    <div
                        key={doctor.id}
                        data-doctor-id={doctor.id}
                        className="snap-center shrink-0"
                    >
                        <DoctorAvatarCard
                            doctor={doctor}
                            isSelected={doctor.id === selectedDoctorId}
                            onSelect={() => onSelect(doctor.id)}
                            size={avatarSize}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}
