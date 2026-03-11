'use client';

import { GlassPanel } from '@/components/shared/GlassPanel';
import { motion } from 'framer-motion';

export default function AntiGravityTestPage() {
    return (
        <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-8 space-y-12">
            <motion.h1
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-white text-4xl font-semibold tracking-widest uppercase"
            >
                AntiGravity Rule Validation
            </motion.h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-6xl w-full">
                <GlassPanel>
                    <div className="p-8 text-center space-y-4">
                        <p className="text-primary/80 text-xs tracking-widest uppercase">
                            Validation Unit A
                        </p>
                        <h2 className="text-2xl text-white font-medium">Standard Glass</h2>
                        <p className="text-white/60">
                            Verifying Layer 0-5 compliance for Google AntiGravity System.
                        </p>
                        <div className="h-24 w-24 bg-primary/20 rounded-full mx-auto blur-xl animate-pulse" />
                    </div>
                </GlassPanel>

                <GlassPanel showDecorations={true}>
                    <div className="p-8 text-center space-y-4">
                        <p className="text-primary/80 text-xs tracking-widest uppercase">
                            Validation Unit B
                        </p>
                        <h2 className="text-2xl text-white font-medium">Decorated Glass</h2>
                        <p className="text-white/60">
                            Testing responsive behavior and sub-agent visual capture.
                        </p>
                        <button className="px-6 py-2 rounded-full border border-primary/30 text-primary hover:bg-primary/10 transition-colors">
                            Interactive Test
                        </button>
                    </div>
                </GlassPanel>
            </div>
        </div>
    );
}
