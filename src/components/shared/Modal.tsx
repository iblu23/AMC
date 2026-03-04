import { useEffect, useCallback, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
    closeOnBackdrop?: boolean;
    closeOnEsc?: boolean;
    showCloseButton?: boolean;
    className?: string;
    contentClassName?: string;
    disableAnimation?: boolean;
}

const Modal = ({
    isOpen,
    onClose,
    title,
    children,
    size = 'lg',
    closeOnBackdrop = true,
    closeOnEsc = true,
    showCloseButton = true,
    className = '',
    contentClassName = '',
    disableAnimation = false,
}: ModalProps) => {
    const { t } = useTranslation();

    // Handle ESC key press
    const handleEscape = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'Escape' && closeOnEsc) {
                onClose();
            }
        },
        [closeOnEsc, onClose]
    );

    // Handle backdrop click
    const handleBackdropClick = useCallback(
        (e: React.MouseEvent) => {
            if (e.target === e.currentTarget && closeOnBackdrop) {
                onClose();
            }
        },
        [closeOnBackdrop, onClose]
    );

    // Lock body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            const originalOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';

            document.addEventListener('keydown', handleEscape);

            return () => {
                document.body.style.overflow = originalOverflow;
                document.removeEventListener('keydown', handleEscape);
            };
        }
        return undefined;
    }, [isOpen, handleEscape]);

    // Get size classes
    const getSizeClasses = () => {
        switch (size) {
            case 'sm':
                return 'max-w-md';
            case 'md':
                return 'max-w-2xl';
            case 'lg':
                return 'max-w-4xl';
            case 'xl':
                return 'max-w-6xl';
            case 'full':
                return 'max-w-[95vw] h-[90vh]';
            default:
                return 'max-w-4xl';
        }
    };

    const modalContent = (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
                    initial={disableAnimation ? undefined : { opacity: 0 }}
                    animate={disableAnimation ? undefined : { opacity: 1 }}
                    exit={disableAnimation ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.3 }}
                >
                    {/* Backdrop */}
                    <motion.div
                        className="absolute inset-0 bg-black/60 backdrop-blur-md"
                        onClick={handleBackdropClick}
                        initial={disableAnimation ? undefined : { opacity: 0 }}
                        animate={disableAnimation ? undefined : { opacity: 1 }}
                        exit={disableAnimation ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        aria-hidden="true"
                    />

                    {/* Modal Content */}
                    <motion.div
                        className={`relative w-full ${getSizeClasses()} ${className}`}
                        initial={disableAnimation ? undefined : { scale: 0.9, opacity: 0, y: 20 }}
                        animate={disableAnimation ? undefined : { scale: 1, opacity: 1, y: 0 }}
                        exit={disableAnimation ? undefined : { scale: 0.9, opacity: 0, y: 20 }}
                        transition={{
                            type: 'spring',
                            damping: 25,
                            stiffness: 300,
                        }}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={title ? 'modal-title' : undefined}
                    >
                        {/* Glass panel with layers */}
                        <div className="relative group">
                            {/* Glow effect */}
                            <div
                                className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                                style={{
                                    background:
                                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                    opacity: 'var(--glow-opacity, 0.35)',
                                }}
                            />

                            {/* Main panel */}
                            <div className="relative overflow-hidden rounded-[1.5rem] bg-gradient-medical shadow-2xl border border-primary/10">
                                <div className="relative z-10">
                                    {/* Interior Glass Panel */}
                                    <div className="rounded-[1.5rem] border border-white/40 dark:border-white/10 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl shadow-xl">
                                        {/* Header */}
                                        {(title || showCloseButton) && (
                                            <div className="flex items-center justify-between p-6 border-b border-transparent">
                                                {title && (
                                                    <h2
                                                        id="modal-title"
                                                        className="text-2xl font-bold text-gradient"
                                                    >
                                                        {title}
                                                    </h2>
                                                )}

                                                {showCloseButton && (
                                                    <motion.button
                                                        onClick={onClose}
                                                        className="ml-auto p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors duration-300"
                                                        whileHover={{ scale: 1.1, rotate: 90 }}
                                                        whileTap={{ scale: 0.9 }}
                                                        aria-label={t('buttons.close')}
                                                    >
                                                        <X className="w-6 h-6 text-slate-700 dark:text-slate-300" />
                                                    </motion.button>
                                                )}
                                            </div>
                                        )}

                                        {/* Content */}
                                        <div
                                            className={`p-6 ${size === 'full' ? 'overflow-y-auto max-h-[calc(90vh-8rem)]' : ''} ${contentClassName}`}
                                        >
                                            {children}
                                        </div>

                                        {/* Shimmer effect */}
                                        <motion.div
                                            className="absolute inset-0 pointer-events-none rounded-[1.5rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.1) 50%, transparent 60%)',
                                            }}
                                            initial={{ x: '-100%' }}
                                            animate={{ x: '200%' }}
                                            transition={{
                                                duration: 2,
                                                delay: 0.5,
                                                ease: 'easeInOut',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );

    // Create portal for modal
    if (typeof document !== 'undefined') {
        return createPortal(modalContent, document.body);
    }

    return null;
};

// Export a simple modal variant for quick use
export const SimpleModal = ({
    isOpen,
    onClose,
    title,
    children,
}: {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: ReactNode;
}) => {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title} size="md" showCloseButton={true}>
            {children}
        </Modal>
    );
};

// Export a confirmation modal variant
export const ConfirmModal = ({
    isOpen,
    onClose,
    onConfirm,
    title = 'Confirm Action',
    message = 'Are you sure you want to proceed?',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    confirmButtonClass = 'bg-primary hover:bg-primary/90',
}: {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title?: string;
    message?: string;
    confirmText?: string;
    cancelText?: string;
    confirmButtonClass?: string;
}) => {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm" showCloseButton={false}>
            <div className="space-y-6">
                <p className="text-slate-700 dark:text-slate-300">{message}</p>

                <div className="flex gap-3 justify-end">
                    <motion.button
                        onClick={onClose}
                        className="px-6 py-3 rounded-full border border-primary/20 text-slate-700 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-white/10 transition-colors duration-300"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        {cancelText}
                    </motion.button>

                    <motion.button
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                        className={`px-6 py-3 rounded-full text-white transition-colors duration-300 ${confirmButtonClass}`}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        {confirmText}
                    </motion.button>
                </div>
            </div>
        </Modal>
    );
};

export default Modal;
