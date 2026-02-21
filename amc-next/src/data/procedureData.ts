export interface ProcedureItem {
    key: string;
    image?: string;
}

export interface ProcedureSubcategory {
    key: string;
    items: ProcedureItem[];
}

export interface ProcedureCategory {
    key: string;
    iconName: string;
    iconColor: string;
    subcategories?: ProcedureSubcategory[];
    items?: ProcedureItem[];
}

export const procedureCategories: ProcedureCategory[] = [
    {
        key: 'plasticSurgery',
        iconName: 'Sparkles',
        iconColor: 'text-purple-500',
        subcategories: [
            {
                key: 'face',
                items: [
                    { key: 'silhouette', image: '/images/procedures/face_v.png' },
                    { key: 'upperEyels', image: '/images/procedures/face_v.png' },
                    { key: 'lowerEyels', image: '/images/procedures/face_v.png' },
                    { key: 'nose', image: '/images/procedures/face_v.png' },
                    { key: 'lips', image: '/images/procedures/face_v.png' },
                    { key: 'ears', image: '/images/procedures/face_v.png' },
                    { key: 'facelift', image: '/images/procedures/facelifting.webp' },
                ],
            },
            {
                key: 'breasts',
                items: [
                    { key: 'lift', image: '/images/procedures/breasts_v.png' },
                    {
                        key: 'augmentation',
                        image: '/procedures/examination-female-breast-by-mammologist_151013-145.webp',
                    },
                ],
            },
            {
                key: 'body',
                items: [
                    { key: 'abdomen', image: '/images/procedures/body_v.png' },
                    { key: 'thighs', image: '/images/procedures/body_v.png' },
                    { key: 'arms', image: '/images/procedures/body_v.png' },
                ],
            },
        ],
    },
    {
        key: 'generalSurgery',
        iconName: 'Shield',
        iconColor: 'text-blue-500',
        items: [
            { key: 'inguinal', image: '/images/procedures/general.png' },
            { key: 'umbilical', image: '/images/procedures/general.png' },
        ],
    },
    {
        key: 'aestheticMedicine',
        iconName: 'HeartPulse',
        iconColor: 'text-rose-500',
        items: [
            { key: 'hyaluronic', image: '/images/procedures/aesthetic.png' },
            { key: 'cellular', image: '/images/procedures/aesthetic.png' },
        ],
    },
    {
        key: 'laryngology',
        iconName: 'Stethoscope',
        iconColor: 'text-teal-500',
        items: [
            { key: 'throatExam', image: '/images/procedures/laryngology.png' },
            { key: 'voiceTherapy', image: '/images/procedures/laryngology.png' },
        ],
    },
    {
        key: 'orthopedics',
        iconName: 'Bone',
        iconColor: 'text-amber-500',
        items: [
            { key: 'jointPain', image: '/images/procedures/orthopedics.png' },
            { key: 'sportsInjury', image: '/images/procedures/orthopedics.png' },
        ],
    },
    {
        key: 'aestheticGynecology',
        iconName: 'Users',
        iconColor: 'text-pink-500',
        items: [
            { key: 'rejuvenation', image: '/images/procedures/aesthetic.png' },
            { key: 'labiaplasty', image: '/images/procedures/aesthetic.png' },
        ],
    },
];
