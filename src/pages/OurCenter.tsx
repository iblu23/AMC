import OurCenterContent from '../components/OurCenterContent';
import Services from '../components/Services';
import News from '../components/News';

const OurCenter = () => {
    return (
        <div className="pt-8 pb-6 space-y-3 bg-background min-h-screen">
            <OurCenterContent />
            <Services />
            <News />
        </div>
    );
};

export default OurCenter;
