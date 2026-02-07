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
                scale: 1.02,
                y: -5,
                transition: { duration: 0.3, ease: 'easeOut' },
            }}
        >
            <div className="absolute -inset-1 rounded-[2.5rem] blur-lg group-hover:blur-xl transition-all duration-300" style={{ background: 'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)', opacity: 'var(--glow-opacity, 0.35)' }} />

            <div className="absolute -inset-[2px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[2.5rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

            <div className="relative overflow-hidden rounded-[2.5rem] surface-elevated shadow-xl group-hover:shadow-2xl transition-all duration-300 flex-1">
                <div className="absolute inset-0 bg-gradient-to-tl from-primary/5 via-transparent to-accent/5 pointer-events-none" />
                <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

                <InteractiveGallery className="w-full h-full" />
            </div>
        </motion.div>
    );
};

export default FeaturedGallery;
