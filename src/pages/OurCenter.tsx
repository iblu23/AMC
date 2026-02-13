import OurCenterContent from '../components/OurCenterContent';
import Services from '../components/Services';
import Testimonials from '../components/Testimonials';
import News from '../components/News';
import PageIntroBackground from '../components/PageIntroBackground';
import { SEO } from '../components/SEO';
import { buildMedicalClinicSchema, buildOrganizationSchema } from '../lib/medicalSchema';

const OurCenter = () => {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <SEO
                title="About Art Medical Center – Our Clinic & Mission"
                description="Learn about Art Medical Center AMC in Szczecin, a leading plastic surgery and aesthetic medicine clinic founded by Dr. Artur Śliwiński. Modern facilities, expert team."
                canonical="/nasze-centrum"
                keywords={[
                    'Art Medical Center',
                    'plastic surgery clinic Szczecin',
                    'about AMC',
                    'klinika chirurgii plastycznej',
                ]}
                structuredData={[buildMedicalClinicSchema(), buildOrganizationSchema()]}
                medical={{
                    contentType: 'MedicalClinicPage',
                }}
            />
            <PageIntroBackground />
            <div className="mb-10">
                <OurCenterContent />
            </div>
            <Services />
            <Testimonials />
            <News />
        </div>
    );
};

export default OurCenter;
