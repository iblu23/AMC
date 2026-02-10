import DetailedProcedures from '../components/DetailedProcedures';
import Pricing from '../components/Pricing';
import PageIntroBackground from '../components/PageIntroBackground';

const Procedures = () => {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <PageIntroBackground />
            <DetailedProcedures />
            <Pricing />
        </div>
    );
};

export default Procedures;
