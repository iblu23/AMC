import { Sparkles, Shield, HeartPulse, Stethoscope, Bone, Users, LucideIcon } from 'lucide-react';

interface ProcedureIconProps {
    iconName: string;
    iconColor: string;
}

const iconMap: Record<string, LucideIcon> = {
    Sparkles,
    Shield,
    HeartPulse,
    Stethoscope,
    Bone,
    Users,
};

const ProcedureIcon = ({ iconName, iconColor }: ProcedureIconProps) => {
    const IconComponent = iconMap[iconName];
    
    if (!IconComponent) {
        return null;
    }

    return <IconComponent className={iconColor} size={28} />;
};

export default ProcedureIcon;
