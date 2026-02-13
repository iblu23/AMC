import DetailedProcedures from '../components/DetailedProcedures';
import Pricing from '../components/Pricing';
import PageIntroBackground from '../components/PageIntroBackground';
import { SEO } from '../components/SEO';
import { PROCEDURES } from '../lib/seoConfig';
import { buildMedicalProcedureSchema, buildFAQSchema } from '../lib/medicalSchema';

const Procedures = () => {
    // Build structured data for all procedures
    const procedureSchemas = PROCEDURES.map((proc) => buildMedicalProcedureSchema(proc));

    // Aggregate all FAQs across procedures
    const allFaqs = PROCEDURES.filter((p) => p.faqs && p.faqs.length > 0).flatMap((p) => p.faqs!);

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <SEO
                title="Plastic Surgery & Aesthetic Procedures"
                description="Explore our full range of plastic surgery and aesthetic medicine procedures at Art Medical Center AMC. Rhinoplasty, breast augmentation, facelift, and more."
                canonical="/zabiegi"
                keywords={[
                    'plastic surgery procedures',
                    'rhinoplasty',
                    'breast augmentation',
                    'facelift',
                    'liposuction',
                    'aesthetic medicine',
                    'zabiegi chirurgia plastyczna',
                ]}
                structuredData={[
                    ...procedureSchemas,
                    ...(allFaqs.length > 0 ? [buildFAQSchema(allFaqs)] : []),
                ]}
                medical={{
                    contentType: 'MedicalProcedureDirectory',
                    reviewedBy: 'dr n. med. Artur Śliwiński',
                }}
            />
            <PageIntroBackground />
            <DetailedProcedures />
            <Pricing />
        </div>
    );
};

export default Procedures;
