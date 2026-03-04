/**
 * Staff data for Art Medical Center
 * Contains information about doctors and medical professionals
 */

export interface Certification {
    name: string;
    year?: number;
    institution?: string;
}

export interface StaffMember {
    id: string;
    name: string;
    title: string;
    specialty: string;
    specialties?: string[];
    bio: string;
    image: string;
    qualifications: string[];
    certifications?: Certification[];
    experience: number; // years of experience
    languages?: string[];
    availableDays?: string[];
    email?: string;
    phone?: string;
}

export const staffData: StaffMember[] = [
    {
        id: 'dr-kowalski',
        name: 'Dr. Jan Kowalski',
        title: 'Chief Plastic Surgeon',
        specialty: 'Plastic Surgery',
        specialties: ['Facial Rejuvenation', 'Body Contouring', 'Breast Surgery'],
        bio: 'Leading plastic surgeon with over 20 years of experience in aesthetic and reconstructive surgery. Specializes in advanced facial rejuvenation techniques and body contouring procedures.',
        image: '/staff/dr-kowalski.jpg',
        qualifications: [
            'MD from Medical University of Warsaw',
            'Board Certified Plastic Surgeon',
            'Fellow of the European Academy of Facial Plastic Surgery',
            'Member of Polish Society of Plastic Surgery',
        ],
        certifications: [
            { name: 'European Board of Plastic Surgery', year: 2005 },
            {
                name: 'Advanced Rhinoplasty Certification',
                year: 2010,
                institution: 'Vienna Medical Academy',
            },
        ],
        experience: 20,
        languages: ['Polish', 'English', 'German'],
        availableDays: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
        email: 'dr.kowalski@artmedicalcenter.com',
    },
    {
        id: 'dr-nowak',
        name: 'Dr. Anna Nowak',
        title: 'Aesthetic Medicine Specialist',
        specialty: 'Aesthetic Medicine',
        specialties: ['Injectable Treatments', 'Laser Therapy', 'Skin Rejuvenation'],
        bio: 'Renowned aesthetic medicine specialist focusing on non-invasive facial and body treatments. Expert in advanced injection techniques and laser therapies.',
        image: '/staff/dr-nowak.jpg',
        qualifications: [
            'MD from Pomeranian Medical University',
            'Certified Aesthetic Medicine Practitioner',
            'Diploma in Cosmetic Dermatology',
            'Member of Polish Society of Aesthetic Medicine',
        ],
        certifications: [
            { name: 'Advanced Botox and Fillers', year: 2015, institution: 'Allergan Academy' },
            { name: 'Laser Medicine Certification', year: 2018 },
        ],
        experience: 15,
        languages: ['Polish', 'English', 'Russian'],
        availableDays: ['Tuesday', 'Wednesday', 'Thursday', 'Saturday'],
        email: 'dr.nowak@artmedicalcenter.com',
    },
    {
        id: 'dr-wisniewski',
        name: 'Dr. Piotr Wiśniewski',
        title: 'General Surgeon',
        specialty: 'General Surgery',
        specialties: ['Minimally Invasive Surgery', 'Hernia Repair', 'Gallbladder Surgery'],
        bio: 'Experienced general surgeon specializing in minimally invasive laparoscopic procedures. Focus on patient comfort and rapid recovery techniques.',
        image: '/staff/dr-wisniewski.jpg',
        qualifications: [
            'MD from Jagiellonian University Medical College',
            'Board Certified General Surgeon',
            'Fellowship in Laparoscopic Surgery',
            'Member of European Society of Endoscopic Surgery',
        ],
        experience: 18,
        languages: ['Polish', 'English'],
        availableDays: ['Monday', 'Wednesday', 'Friday'],
        email: 'dr.wisniewski@artmedicalcenter.com',
    },
    {
        id: 'dr-lewandowska',
        name: 'Dr. Maria Lewandowska',
        title: 'Aesthetic Gynecologist',
        specialty: 'Aesthetic Gynecology',
        specialties: ['Intimate Surgery', 'Laser Treatments', 'Hormonal Therapy'],
        bio: "Pioneer in aesthetic gynecology with expertise in intimate rejuvenation procedures and hormonal wellness. Committed to women's health and confidence.",
        image: '/staff/dr-lewandowska.jpg',
        qualifications: [
            'MD from Medical University of Gdańsk',
            'Specialization in Gynecology and Obstetrics',
            'Certification in Aesthetic Gynecology',
            'Member of International Society of Aesthetic Gynecology',
        ],
        certifications: [
            { name: 'Intimate Laser Therapy', year: 2017 },
            { name: 'Advanced Labiaplasty Techniques', year: 2019 },
        ],
        experience: 12,
        languages: ['Polish', 'English', 'French'],
        availableDays: ['Monday', 'Tuesday', 'Thursday'],
        email: 'dr.lewandowska@artmedicalcenter.com',
    },
    {
        id: 'dr-kaminski',
        name: 'Dr. Tomasz Kamiński',
        title: 'ENT Specialist',
        specialty: 'Laryngology',
        specialties: ['Rhinoplasty', 'Sinus Surgery', 'Sleep Apnea Treatment'],
        bio: 'Expert ENT surgeon with special focus on functional and aesthetic nasal surgery. Combines medical expertise with aesthetic sensibility.',
        image: '/staff/dr-kaminski.jpg',
        qualifications: [
            'MD from Medical University of Silesia',
            'Board Certified ENT Specialist',
            'Fellowship in Facial Plastic Surgery',
            'Member of Polish Society of Otolaryngology',
        ],
        experience: 14,
        languages: ['Polish', 'English', 'German'],
        availableDays: ['Tuesday', 'Thursday', 'Friday'],
        email: 'dr.kaminski@artmedicalcenter.com',
    },
    {
        id: 'dr-wojcik',
        name: 'Dr. Andrzej Wójcik',
        title: 'Orthopedic Surgeon',
        specialty: 'Orthopedics',
        specialties: ['Sports Medicine', 'Joint Replacement', 'Arthroscopy'],
        bio: 'Leading orthopedic surgeon specializing in sports injuries and minimally invasive joint procedures. Former team doctor for professional athletes.',
        image: '/staff/dr-wojcik.jpg',
        qualifications: [
            'MD from Medical University of Lublin',
            'Board Certified Orthopedic Surgeon',
            'Sports Medicine Fellowship',
            'Member of International Society of Arthroscopy',
        ],
        certifications: [
            { name: 'Advanced Arthroscopy', year: 2014 },
            { name: 'Sports Medicine Diploma', year: 2016, institution: 'FIFA Medical Centre' },
        ],
        experience: 16,
        languages: ['Polish', 'English'],
        availableDays: ['Monday', 'Wednesday', 'Thursday', 'Friday'],
        email: 'dr.wojcik@artmedicalcenter.com',
    },
];

/**
 * Get staff member by ID
 */
export const getStaffMemberById = (id: string): StaffMember | undefined => {
    return staffData.find((member) => member.id === id);
};

/**
 * Get staff members by specialty
 */
export const getStaffBySpecialty = (specialty: string): StaffMember[] => {
    return staffData.filter(
        (member) => member.specialty === specialty || member.specialties?.includes(specialty)
    );
};

/**
 * Get available staff for a specific day
 */
export const getAvailableStaff = (day: string): StaffMember[] => {
    return staffData.filter((member) => member.availableDays?.includes(day));
};

/**
 * Get staff members who speak a specific language
 */
export const getStaffByLanguage = (language: string): StaffMember[] => {
    return staffData.filter((member) => member.languages?.includes(language));
};

/**
 * Search staff by name or specialty
 */
export const searchStaff = (query: string): StaffMember[] => {
    const lowerQuery = query.toLowerCase();
    return staffData.filter(
        (member) =>
            member.name.toLowerCase().includes(lowerQuery) ||
            member.specialty.toLowerCase().includes(lowerQuery) ||
            member.specialties?.some((s) => s.toLowerCase().includes(lowerQuery)) ||
            member.title.toLowerCase().includes(lowerQuery)
    );
};

/**
 * Get senior staff (15+ years of experience)
 */
export const getSeniorStaff = (): StaffMember[] => {
    return staffData.filter((member) => member.experience >= 15);
};

/**
 * Sort staff by experience
 */
export const sortStaffByExperience = (ascending: boolean = false): StaffMember[] => {
    return [...staffData].sort((a, b) =>
        ascending ? a.experience - b.experience : b.experience - a.experience
    );
};
