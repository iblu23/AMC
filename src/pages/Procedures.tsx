import DetailedProcedures from '../components/DetailedProcedures';
import Pricing from '../components/Pricing';

const Procedures = () => {
    return (
        <div className="pt-32 pb-24 space-y-24 bg-background min-h-screen">
            <DetailedProcedures />
            <Pricing />
        </div>
    );
};

export default Procedures;
