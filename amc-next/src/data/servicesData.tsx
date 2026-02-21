import { Shield, Sparkles, HeartPulse, Ear, Bone, Users } from 'lucide-react';

export interface ServiceItem {
    icon: React.ReactElement;
    key: string;
    color: string;
}

export const servicesData: ServiceItem[] = [
    {
        icon: <Sparkles className="text-primary" size={32} />,
        key: 'plasticSurgery',
        color: 'plum',
    },
    {
        icon: <Shield className="text-blue-500" size={32} />,
        key: 'generalSurgery',
        color: 'amethyst',
    },
    {
        icon: <HeartPulse className="text-rose-500" size={32} />,
        key: 'aestheticMedicine',
        color: 'lavender',
    },
    {
        icon: <Ear className="text-emerald-500" size={32} />,
        key: 'laryngology',
        color: 'emerald',
    },
    {
        icon: <Bone className="text-amber-500" size={32} />,
        key: 'orthopedics',
        color: 'amber',
    },
    {
        icon: <Users className="text-pink-500" size={32} />,
        key: 'aestheticGynecology',
        color: 'pink',
    },
];

export const getServiceByIndex = (index: number): ServiceItem | undefined => {
    return servicesData[index % servicesData.length];
};

export const getServiceByKey = (key: string): ServiceItem | undefined => {
    return servicesData.find((service) => service.key === key);
};
