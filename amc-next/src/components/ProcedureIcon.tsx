interface ProcedureIconProps {
    iconName: string;
    iconColor: string;
}

const iconImageMap: Record<string, string> = {
    'cosmetic-surgery': '/icons/cosmetic surgery.png',
    'general-surgery': '/icons/general surgery.png',
    'aesthetic-medicine': '/icons/aesthetic medicine.png',
    laryngology: '/icons/laryngology.png',
    orthopedics: '/icons/orthopedics.png',
    'aesthetic-gynecology': '/icons/aesthetic gynecology.png',
};

const ProcedureIcon = ({ iconName, iconColor }: ProcedureIconProps) => {
    const iconImage = iconImageMap[iconName];

    if (!iconImage) {
        return null;
    }

    return (
        <img
            src={iconImage}
            alt=""
            className={`w-7 h-7 object-contain ${iconColor === 'text-white' ? 'brightness-0 invert' : ''}`}
            width={28}
            height={28}
            loading="lazy"
            decoding="async"
        />
    );
};

export default ProcedureIcon;
