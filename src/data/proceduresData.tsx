import { Sparkles, Shield, HeartPulse, Stethoscope, Bone, Users } from 'lucide-react';
import { ReactNode } from 'react';

export interface ProcedureItem {
    key: string;
    nameKey: string;
    descKey: string;
    longDescriptionKey?: string;
    imageKey?: string;
}

export interface ProcedureSubcategory {
    key: string;
    nameKey: string;
    items: ProcedureItem[];
}

export interface ProcedureCategory {
    key: string;
    nameKey: string;
    icon: ReactNode;
    color: string;
    subcategories?: ProcedureSubcategory[];
    items?: ProcedureItem[];
}

export const proceduresData: ProcedureCategory[] = [
    {
        key: 'plasticSurgery',
        nameKey: 'proceduresDetailed.categories.plasticSurgery.name',
        icon: <Sparkles className="text-purple-500" size={28} />,
        color: 'purple',
        subcategories: [
            {
                key: 'face',
                nameKey: 'proceduresDetailed.categories.plasticSurgery.subcategories.face.name',
                items: [
                    {
                        key: 'facelift',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.facelift.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.facelift.desc',
                        longDescriptionKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.facelift.longDescription',
                        imageKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.facelift.image',
                    },
                    {
                        key: 'blepharoplasty',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.blepharoplasty.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.blepharoplasty.desc',
                    },
                    {
                        key: 'rhinoplasty',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.rhinoplasty.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.rhinoplasty.desc',
                    },
                    {
                        key: 'otoplasty',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.otoplasty.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.otoplasty.desc',
                    },
                    {
                        key: 'lipFilling',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.lipFilling.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.face.items.lipFilling.desc',
                    },
                ],
            },
            {
                key: 'breast',
                nameKey: 'proceduresDetailed.categories.plasticSurgery.subcategories.breast.name',
                items: [
                    {
                        key: 'augmentation',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.breast.items.augmentation.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.breast.items.augmentation.desc',
                    },
                    {
                        key: 'lift',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.breast.items.lift.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.breast.items.lift.desc',
                    },
                    {
                        key: 'reduction',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.breast.items.reduction.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.breast.items.reduction.desc',
                    },
                    {
                        key: 'gynecomastia',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.breast.items.gynecomastia.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.breast.items.gynecomastia.desc',
                    },
                ],
            },
            {
                key: 'body',
                nameKey: 'proceduresDetailed.categories.plasticSurgery.subcategories.body.name',
                items: [
                    {
                        key: 'liposuction',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.body.items.liposuction.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.body.items.liposuction.desc',
                    },
                    {
                        key: 'abdominoplasty',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.body.items.abdominoplasty.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.body.items.abdominoplasty.desc',
                    },
                    {
                        key: 'mommyMakeover',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.body.items.mommyMakeover.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.body.items.mommyMakeover.desc',
                    },
                    {
                        key: 'brazilianButtLift',
                        nameKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.body.items.brazilianButtLift.name',
                        descKey:
                            'proceduresDetailed.categories.plasticSurgery.subcategories.body.items.brazilianButtLift.desc',
                    },
                ],
            },
        ],
    },
    {
        key: 'generalSurgery',
        nameKey: 'proceduresDetailed.categories.generalSurgery.name',
        icon: <Shield className="text-blue-500" size={28} />,
        color: 'blue',
        items: [
            {
                key: 'hernia',
                nameKey: 'proceduresDetailed.categories.generalSurgery.items.hernia.name',
                descKey: 'proceduresDetailed.categories.generalSurgery.items.hernia.desc',
            },
            {
                key: 'gallbladder',
                nameKey: 'proceduresDetailed.categories.generalSurgery.items.gallbladder.name',
                descKey: 'proceduresDetailed.categories.generalSurgery.items.gallbladder.desc',
            },
            {
                key: 'appendix',
                nameKey: 'proceduresDetailed.categories.generalSurgery.items.appendix.name',
                descKey: 'proceduresDetailed.categories.generalSurgery.items.appendix.desc',
            },
            {
                key: 'thyroid',
                nameKey: 'proceduresDetailed.categories.generalSurgery.items.thyroid.name',
                descKey: 'proceduresDetailed.categories.generalSurgery.items.thyroid.desc',
            },
            {
                key: 'varicoseVeins',
                nameKey: 'proceduresDetailed.categories.generalSurgery.items.varicoseVeins.name',
                descKey: 'proceduresDetailed.categories.generalSurgery.items.varicoseVeins.desc',
            },
            {
                key: 'skinLesions',
                nameKey: 'proceduresDetailed.categories.generalSurgery.items.skinLesions.name',
                descKey: 'proceduresDetailed.categories.generalSurgery.items.skinLesions.desc',
            },
        ],
    },
    {
        key: 'aestheticMedicine',
        nameKey: 'proceduresDetailed.categories.aestheticMedicine.name',
        icon: <HeartPulse className="text-rose-500" size={28} />,
        color: 'rose',
        subcategories: [
            {
                key: 'injectables',
                nameKey:
                    'proceduresDetailed.categories.aestheticMedicine.subcategories.injectables.name',
                items: [
                    {
                        key: 'botox',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.injectables.items.botox.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.injectables.items.botox.desc',
                    },
                    {
                        key: 'fillers',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.injectables.items.fillers.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.injectables.items.fillers.desc',
                    },
                    {
                        key: 'threads',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.injectables.items.threads.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.injectables.items.threads.desc',
                    },
                    {
                        key: 'prp',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.injectables.items.prp.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.injectables.items.prp.desc',
                    },
                ],
            },
            {
                key: 'skinTreatments',
                nameKey:
                    'proceduresDetailed.categories.aestheticMedicine.subcategories.skinTreatments.name',
                items: [
                    {
                        key: 'laser',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.skinTreatments.items.laser.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.skinTreatments.items.laser.desc',
                    },
                    {
                        key: 'peeling',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.skinTreatments.items.peeling.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.skinTreatments.items.peeling.desc',
                    },
                    {
                        key: 'microneedling',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.skinTreatments.items.microneedling.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.skinTreatments.items.microneedling.desc',
                    },
                    {
                        key: 'hifu',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.skinTreatments.items.hifu.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.skinTreatments.items.hifu.desc',
                    },
                ],
            },
            {
                key: 'bodyContouring',
                nameKey:
                    'proceduresDetailed.categories.aestheticMedicine.subcategories.bodyContouring.name',
                items: [
                    {
                        key: 'cryolipolysis',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.bodyContouring.items.cryolipolysis.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.bodyContouring.items.cryolipolysis.desc',
                    },
                    {
                        key: 'radiofrequency',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.bodyContouring.items.radiofrequency.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.bodyContouring.items.radiofrequency.desc',
                    },
                    {
                        key: 'endermologie',
                        nameKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.bodyContouring.items.endermologie.name',
                        descKey:
                            'proceduresDetailed.categories.aestheticMedicine.subcategories.bodyContouring.items.endermologie.desc',
                    },
                ],
            },
        ],
    },
    {
        key: 'laryngology',
        nameKey: 'proceduresDetailed.categories.laryngology.name',
        icon: <Stethoscope className="text-emerald-500" size={28} />,
        color: 'emerald',
        items: [
            {
                key: 'septoplasty',
                nameKey: 'proceduresDetailed.categories.laryngology.items.septoplasty.name',
                descKey: 'proceduresDetailed.categories.laryngology.items.septoplasty.desc',
            },
            {
                key: 'tonsillectomy',
                nameKey: 'proceduresDetailed.categories.laryngology.items.tonsillectomy.name',
                descKey: 'proceduresDetailed.categories.laryngology.items.tonsillectomy.desc',
            },
            {
                key: 'sinusSurgery',
                nameKey: 'proceduresDetailed.categories.laryngology.items.sinusSurgery.name',
                descKey: 'proceduresDetailed.categories.laryngology.items.sinusSurgery.desc',
            },
            {
                key: 'snoring',
                nameKey: 'proceduresDetailed.categories.laryngology.items.snoring.name',
                descKey: 'proceduresDetailed.categories.laryngology.items.snoring.desc',
            },
            {
                key: 'hearing',
                nameKey: 'proceduresDetailed.categories.laryngology.items.hearing.name',
                descKey: 'proceduresDetailed.categories.laryngology.items.hearing.desc',
            },
        ],
    },
    {
        key: 'orthopedics',
        nameKey: 'proceduresDetailed.categories.orthopedics.name',
        icon: <Bone className="text-amber-500" size={28} />,
        color: 'amber',
        items: [
            {
                key: 'knee',
                nameKey: 'proceduresDetailed.categories.orthopedics.items.knee.name',
                descKey: 'proceduresDetailed.categories.orthopedics.items.knee.desc',
            },
            {
                key: 'shoulder',
                nameKey: 'proceduresDetailed.categories.orthopedics.items.shoulder.name',
                descKey: 'proceduresDetailed.categories.orthopedics.items.shoulder.desc',
            },
            {
                key: 'hand',
                nameKey: 'proceduresDetailed.categories.orthopedics.items.hand.name',
                descKey: 'proceduresDetailed.categories.orthopedics.items.hand.desc',
            },
            {
                key: 'spine',
                nameKey: 'proceduresDetailed.categories.orthopedics.items.spine.name',
                descKey: 'proceduresDetailed.categories.orthopedics.items.spine.desc',
            },
            {
                key: 'sports',
                nameKey: 'proceduresDetailed.categories.orthopedics.items.sports.name',
                descKey: 'proceduresDetailed.categories.orthopedics.items.sports.desc',
            },
        ],
    },
    {
        key: 'aestheticGynecology',
        nameKey: 'proceduresDetailed.categories.aestheticGynecology.name',
        icon: <Users className="text-pink-500" size={28} />,
        color: 'pink',
        items: [
            {
                key: 'labioplasty',
                nameKey: 'proceduresDetailed.categories.aestheticGynecology.items.labioplasty.name',
                descKey: 'proceduresDetailed.categories.aestheticGynecology.items.labioplasty.desc',
            },
            {
                key: 'vaginoplasty',
                nameKey:
                    'proceduresDetailed.categories.aestheticGynecology.items.vaginoplasty.name',
                descKey:
                    'proceduresDetailed.categories.aestheticGynecology.items.vaginoplasty.desc',
            },
            {
                key: 'gspot',
                nameKey: 'proceduresDetailed.categories.aestheticGynecology.items.gspot.name',
                descKey: 'proceduresDetailed.categories.aestheticGynecology.items.gspot.desc',
            },
            {
                key: 'mommy',
                nameKey: 'proceduresDetailed.categories.aestheticGynecology.items.mommy.name',
                descKey: 'proceduresDetailed.categories.aestheticGynecology.items.mommy.desc',
            },
            {
                key: 'laser',
                nameKey: 'proceduresDetailed.categories.aestheticGynecology.items.laser.name',
                descKey: 'proceduresDetailed.categories.aestheticGynecology.items.laser.desc',
            },
        ],
    },
];

/**
 * Get a procedure category by its key
 */
export const getProcedureCategory = (key: string): ProcedureCategory | undefined => {
    return proceduresData.find((category) => category.key === key);
};

/**
 * Get all procedure items from all categories
 */
export const getAllProcedureItems = (): ProcedureItem[] => {
    const items: ProcedureItem[] = [];

    proceduresData.forEach((category) => {
        if (category.items) {
            items.push(...category.items);
        }
        if (category.subcategories) {
            category.subcategories.forEach((subcategory) => {
                items.push(...subcategory.items);
            });
        }
    });

    return items;
};

/**
 * Search procedures by keyword
 */
export const searchProcedures = (keyword: string): ProcedureItem[] => {
    const lowerKeyword = keyword.toLowerCase();
    return getAllProcedureItems().filter((item) => item.key.toLowerCase().includes(lowerKeyword));
};

/**
 * Get procedure path for navigation
 */
export const getProcedurePath = (
    categoryKey: string,
    subcategoryKey?: string,
    itemKey?: string
): string => {
    let path = `/zabiegi#${categoryKey}`;
    if (subcategoryKey) path += `-${subcategoryKey}`;
    if (itemKey) path += `-${itemKey}`;
    return path;
};
