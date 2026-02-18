'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import Image from 'next/image';

interface StaffMember {
    id: number;
    name: string;
    title: string;
    specialization: string | null;
    bio: string | null;
    image_url: string | null;
    email: string | null;
    phone: string | null;
}

export default function StaffPage() {
    const t = useTranslations();
    const [staff, setStaff] = useState<StaffMember[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/api/staff')
            .then((res) => res.json())
            .then((data) => {
                if (data.success) setStaff(data.data);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.team')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold mb-4">
                        {t('home.team.label')}
                    </h1>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="animate-pulse rounded-2xl bg-muted/30 h-96" />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {staff.map((member) => (
                            <div
                                key={member.id}
                                className="panel-glass-hover rounded-2xl overflow-hidden border border-border/30"
                            >
                                {member.image_url && (
                                    <div className="relative h-64 w-full">
                                        <Image
                                            src={member.image_url}
                                            alt={member.name}
                                            fill
                                            className="object-cover"
                                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                        />
                                    </div>
                                )}
                                <div className="p-6">
                                    <h3 className="text-xl font-semibold mb-1">{member.name}</h3>
                                    <p className="text-primary font-medium mb-2">{member.title}</p>
                                    {member.specialization && (
                                        <p className="text-sm text-muted-foreground">
                                            {member.specialization}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </main>
    );
}
