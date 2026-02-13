import Pricing from '../components/Pricing';
import PageIntroBackground from '../components/PageIntroBackground';
import { SEO } from '../components/SEO';
import { buildLocalBusinessSchema } from '../lib/medicalSchema';

const PriceList = () => {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <SEO
                title="Price List – Plastic Surgery & Aesthetic Procedures"
                description="Transparent pricing for all plastic surgery and aesthetic medicine procedures at Art Medical Center AMC. Rhinoplasty, breast augmentation, facelift, and more."
                canonical="/cennik"
                keywords={[
                    'plastic surgery prices',
                    'rhinoplasty cost',
                    'breast augmentation price',
                    'cennik chirurgia plastyczna',
                    'ceny zabiegów medycyna estetyczna',
                ]}
                structuredData={[buildLocalBusinessSchema()]}
            />
            <PageIntroBackground />
            <Pricing />
        </div>
    );
};

export default PriceList;
