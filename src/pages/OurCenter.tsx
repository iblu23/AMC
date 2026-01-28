import OurCenterContent from '../components/OurCenterContent';
import Services from '../components/Services';
import News from '../components/News';

const OurCenter = () => {
    return (
        <div className="pt-32 pb-24 space-y-12 bg-slate-50 dark:bg-slate-950">
            <OurCenterContent />
            <Services />
            <News />
        </div>
    );
};

export default OurCenter;
