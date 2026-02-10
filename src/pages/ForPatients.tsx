import ForPatientsSection from '../components/ForPatients';
import PageIntroBackground from '../components/PageIntroBackground';

const ForPatients = () => {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <PageIntroBackground />
            <ForPatientsSection />
        </div>
    );
};

export default ForPatients;
