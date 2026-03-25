/**
 * Optimized icon barrel file for tree-shaking
 * Import only the icons used in the application to reduce bundle size
 * Modern bundlers (Vite, Webpack 5) will tree-shake unused icons automatically
 * when importing from this centralized file
 */

// Re-export only the icons actually used in the application
export {
    // Navigation & UI Icons
    Menu,
    X,
    ChevronLeft,
    ChevronRight,
    ArrowRight,
    ChevronDown,

    // Specialty Icons (Homepage Hero)
    Sparkles,
    Wand2,
    HeartPulse,
    Syringe,
    Ear,
    Bone,

    // Services Icons
    Shield,

    // Safety & Technology Icons
    ShieldCheck,
    MonitorPlay,
    Thermometer,
    UserCheck,
    Microscope,
    Building2,
    Wifi,
    BedDouble,
    Stethoscope,
    Droplets,

    // For Patients Icons
    ClipboardList,
    Bed,
    Coffee,

    // Contact & Social Icons
    Mail,
    Phone,
    MapPin,
    Clock,

    // Utility Icons
    Calendar,
    Download,
    ExternalLink,
    Search,
} from 'lucide-react';

// Brand icons (removed from lucide-react v1)
export { Facebook, Instagram, Twitter } from './BrandIcons';

// Custom 2D Medical Specialty Icons
export { PlasticSurgeryIcon } from './PlasticSurgeryIcon';
export { GeneralSurgeryIcon } from './GeneralSurgeryIcon';
export { AestheticMedicineIcon } from './AestheticMedicineIcon';
export { OrthopedicsIcon } from './OrthopedicsIcon';
export { AestheticGynecologyIcon } from './AestheticGynecologyIcon';
export { LaryngologyIcon } from './LaryngologyIcon';
