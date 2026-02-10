import Pricing from '../components/Pricing';
import PageIntroBackground from '../components/PageIntroBackground';

const PriceList = () => {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <PageIntroBackground />
            <Pricing />
        </div>
    );
};

export default PriceList;
