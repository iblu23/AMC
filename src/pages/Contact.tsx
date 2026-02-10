import Contact from '../components/Contact';
import PageIntroBackground from '../components/PageIntroBackground';

const ContactPage = () => {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <PageIntroBackground />
            <Contact />
        </div>
    );
};

export default ContactPage;
