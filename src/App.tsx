import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import LandingHeader from './components/LandingHeader';
import Footer from './components/Footer';
import Home from './pages/Home';
import OurCenter from './pages/OurCenter';
import StaffPage from './pages/Staff';
import Procedures from './pages/Procedures';
import ForPatients from './pages/ForPatients';
import PriceList from './pages/PriceList';
import Gallery from './pages/Gallery';
import Contact from './pages/Contact';

import NewsPage from './pages/NewsPage';

// Scroll to top on route change
function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
}

import { useTranslation } from 'react-i18next';

// Language wrapper to handle route-based localization
const LangRoute = ({ lang, children }: { lang: string, children: React.ReactNode }) => {
    const { i18n } = useTranslation();
    useEffect(() => {
        if (i18n.language !== lang) {
            i18n.changeLanguage(lang);
        }
    }, [lang, i18n]);
    return <>{children}</>;
};

function App() {
    return (
        <Router>
            <ScrollToTop />
            <div className="min-h-screen bg-background text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300">
                <LandingHeader />
                <main>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/nasze-centrum" element={<OurCenter />} />
                        <Route path="/zespol" element={<StaffPage />} />

                        {/* Localized routes for Procedures */}
                        <Route path="/zabiegi" element={<LangRoute lang="pl"><Procedures /></LangRoute>} />
                        <Route path="/procedures" element={<LangRoute lang="en"><Procedures /></LangRoute>} />
                        <Route path="/eingriffe" element={<LangRoute lang="de"><Procedures /></LangRoute>} />

                        <Route path="/dla-pacjentow" element={<ForPatients />} />
                        <Route path="/cennik" element={<PriceList />} />
                        <Route path="/aktualnosci" element={<NewsPage />} />
                        <Route path="/galeria" element={<Gallery />} />
                        <Route path="/kontakt" element={<Contact />} />
                        <Route path="*" element={<Home />} />
                    </Routes>
                </main>
                <Footer />
            </div>
        </Router>
    );
}

export default App;
