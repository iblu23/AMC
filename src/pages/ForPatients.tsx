import ForPatientsSection from '../components/ForPatients';
import PageIntroBackground from '../components/PageIntroBackground';
import { SEO } from '../components/SEO';

const ForPatients = () => {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <SEO
                title="Patient Information – Prepare for Your Visit"
                description="Everything you need to know before your visit to Art Medical Center AMC. Pre-operative instructions, post-operative care, recovery guidelines, and patient resources."
                canonical="/dla-pacjentow"
                keywords={[
                    'patient information',
                    'pre-operative instructions',
                    'post-op care',
                    'informacje dla pacjentów',
                    'przygotowanie do zabiegu',
                ]}
                medical={{
                    contentType: 'PatientInformation',
                    reviewedBy: 'dr n. med. Artur Śliwiński',
                }}
            />
            <PageIntroBackground />
            <ForPatientsSection />
        </div>
    );
};

export default ForPatients;
