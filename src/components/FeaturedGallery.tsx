import { motion } from 'framer-motion';
import InteractiveGallery from './InteractiveGallery';

const FeaturedGallery = () => {
    return (
        <motion.div
            data-bp="featured-gallery"
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative group h-full flex flex-col"
            whileHover={{
                scale: 1.005,
                y: -4,
                transition: { duration: 0.4, ease: 'easeOut' },
            }}
            style={{ willChange: 'transform' }}
        >
            {/* Layer 1: Glow effect — matches Hero */}
            <div className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-500" style={{ background: 'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)', opacity: '0.2' }} />

            {/* Layer 2: Glass Panel Container — matches Hero */}
            <div className="relative rounded-[2rem] bg-white/40 dark:bg-black/20 backdrop-blur-xl shadow-2xl border border-white/40 dark:border-white/10 transition-all duration-500 overflow-hidden flex-1">

                {/* Inner Shimmer — matches Hero */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-50 pointer-events-none" />

                <InteractiveGallery className="w-full h-full relative z-10" />
            </div>
        </motion.div>
    );
};

export default FeaturedGallery;
