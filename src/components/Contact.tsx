import { useState, useRef, ChangeEvent, FormEvent } from 'react';
import { Mail, Phone, MapPin, Clock, AlertCircle, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import DOMPurify from 'isomorphic-dompurify';
import HCaptcha from '@hcaptcha/react-hcaptcha';
import '../types/global.d';

interface FormData {
    name: string;
    email: string;
    subject: string;
    message: string;
}

interface FormErrors {
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
    submit?: string;
}

const Contact = () => {
    const { t } = useTranslation();
    const [formData, setFormData] = useState<FormData>({
        name: '',
        email: '',
        subject: '',
        message: '',
    });
    const [errors, setErrors] = useState<FormErrors>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [captchaToken, setCaptchaToken] = useState<string | null>(null);
    const lastSubmitTime = useRef(0);
    const submitCount = useRef(0);
    const captchaRef = useRef<HCaptcha>(null);

    const validateForm = (): boolean => {
        const newErrors: FormErrors = {};

        // Name validation
        if (!formData.name.trim()) {
            newErrors.name = t('contact.form.errors.nameRequired');
        } else if (formData.name.trim().length < 2) {
            newErrors.name = t('contact.form.errors.nameTooShort');
        }

        // Email validation - RFC 5322 compliant
        const emailRegex =
            /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
        if (!formData.email.trim()) {
            newErrors.email = t('contact.form.errors.emailRequired');
        } else if (!emailRegex.test(formData.email)) {
            newErrors.email = t('contact.form.errors.emailInvalid');
        }

        // Subject validation
        if (!formData.subject.trim()) {
            newErrors.subject = t('contact.form.errors.subjectRequired');
        }

        // Message validation
        if (!formData.message.trim()) {
            newErrors.message = t('contact.form.errors.messageRequired');
        } else if (formData.message.trim().length < 10) {
            newErrors.message = t('contact.form.errors.messageTooShort');
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!validateForm()) return;

        // Check CAPTCHA token
        if (!captchaToken) {
            setErrors({
                submit: t('contact.form.errors.captchaRequired') || 'Please complete the CAPTCHA',
            });
            return;
        }

        // Rate limiting: max 3 submissions per 60 seconds
        const now = Date.now();
        if (now - lastSubmitTime.current < 60000) {
            submitCount.current++;
            if (submitCount.current > 3) {
                setErrors({
                    submit:
                        t('contact.form.errors.rateLimitExceeded') ||
                        'Too many requests. Please wait.',
                });
                return;
            }
        } else {
            submitCount.current = 1;
        }
        lastSubmitTime.current = now;

        setIsSubmitting(true);
        setSubmitStatus('idle');

        try {
            // Sanitize inputs with strict configuration
            const sanitizedData = {
                name: DOMPurify.sanitize(formData.name.trim(), { ALLOWED_TAGS: [] }),
                email: DOMPurify.sanitize(formData.email.trim().toLowerCase(), {
                    ALLOWED_TAGS: [],
                }),
                subject: DOMPurify.sanitize(formData.subject.trim(), { ALLOWED_TAGS: [] }),
                message: DOMPurify.sanitize(formData.message.trim(), { ALLOWED_TAGS: [] }),
                captchaToken,
            };

            // Additional length validation
            if (
                sanitizedData.name.length > 100 ||
                sanitizedData.email.length > 254 ||
                sanitizedData.subject.length > 200 ||
                sanitizedData.message.length > 2000
            ) {
                throw new Error('Input too long');
            }

            // API call with timeout and CSRF token
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify(sanitizedData),
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            if (!response.ok) throw new Error('Submission failed');

            setSubmitStatus('success');
            setFormData({ name: '', email: '', subject: '', message: '' });
            setErrors({});
            setCaptchaToken(null);
            captchaRef.current?.resetCaptcha();
        } catch (error) {
            if (import.meta.env.DEV) {
                console.error('Form submission error:', error);
            }
            setSubmitStatus('error');

            // Report to error tracking in production
            if (import.meta.env.PROD && window.Sentry) {
                window.Sentry.captureException(error);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        // Clear error when user starts typing
        if (errors[name as keyof FormErrors]) {
            setErrors((prev) => ({ ...prev, [name]: '' }));
        }
    };

    return (
        <section id="kontakt" className="py-6 bg-background relative">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible">
                    {/* Background Decorations - Copied from Hero */}
                    <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
                        <div
                            className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#d7c1e4]/20 blur-[120px] rounded-full animate-pulse"
                            style={{ animationDelay: '2s' }}
                        />
                    </div>

                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        <motion.div
                            className="relative group w-full"
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            whileHover={{
                                scale: 1.01,
                                y: -2,
                                transition: { duration: 0.3, ease: 'easeOut' },
                            }}
                        >
                            {/* Layer 1: Glow effect */}
                            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Layer 3: Main panel */}
                            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                    {/* Layer 4: Interior Glass Panel */}
                                    <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                        <div className="relative z-10 space-y-3">
                                            {/* Top decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent, #6e6185, #b395ca, #6e6185, transparent)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                whileInView={{ width: 80, opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.2 }}
                                            />

                                            <motion.h1 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-center group-hover:scale-[1.02] transition-transform duration-300">
                                                <span className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                    {t('contact.title')}{' '}
                                                    {t('contact.titleHighlight')}
                                                </span>
                                            </motion.h1>

                                            {/* Bottom decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent, #b395ca, #6e6185, #b395ca, transparent)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                whileInView={{ width: 80, opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.3 }}
                                            />
                                        </div>

                                        {/* Shimmer effect inside panel */}
                                        <motion.div
                                            className="absolute inset-0 pointer-events-none"
                                            style={{
                                                background:
                                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                                            }}
                                            initial={{ x: '-100%' }}
                                            whileInView={{ x: '200%' }}
                                            viewport={{ once: true }}
                                            transition={{
                                                duration: 1.5,
                                                delay: 0.5,
                                                ease: 'easeInOut',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
                    <div className="bg-card/80 dark:bg-card/60 p-12 rounded-3xl shadow-xl border border-primary/10">
                        <h3 className="text-2xl font-normal text-primary mb-8">
                            {t('contact.info.title')}
                        </h3>
                        <div className="space-y-8">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                    <MapPin className="text-rose-500" size={32} />
                                </div>
                                <div>
                                    <p className="font-normal text-primary">
                                        {t('contact.info.labels.address')}
                                    </p>
                                    <p className="text-[#5a4565]">{t('footer.address')}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                    <Phone className="text-blue-500" size={32} />
                                </div>
                                <div>
                                    <p className="font-normal text-primary">
                                        {t('contact.info.labels.phone')}
                                    </p>
                                    <p className="text-[#5a4565]">{t('footer.phone')}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                    <Mail className="text-purple-500" size={32} />
                                </div>
                                <div>
                                    <p className="font-normal text-primary">
                                        {t('contact.info.labels.email')}
                                    </p>
                                    <p className="text-[#5a4565]">{t('footer.email')}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                    <Clock className="text-amber-500" size={32} />
                                </div>
                                <div>
                                    <p className="font-normal text-primary">
                                        {t('contact.info.labels.hours')}
                                    </p>
                                    <p className="text-[#5a4565]">
                                        {t('contact.info.hours.weekdays')}
                                    </p>
                                    <p className="text-[#5a4565]">
                                        {t('contact.info.hours.saturday')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-card/80 dark:bg-card/60 p-6 sm:p-12 rounded-3xl shadow-xl border border-primary/10">
                        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                                <div>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder={t('contact.form.name')}
                                        className={`w-full px-4 sm:px-6 py-3 sm:py-4 rounded-2xl bg-card border ${
                                            errors.name
                                                ? 'border-red-500 focus:border-red-500'
                                                : 'border-primary/10 focus:border-primary'
                                        } outline-none transition-colors text-base touch-manipulation`}
                                        aria-invalid={!!errors.name}
                                        aria-describedby={errors.name ? 'name-error' : undefined}
                                        autoComplete="name"
                                        required
                                    />
                                    {errors.name && (
                                        <p
                                            id="name-error"
                                            className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center gap-1"
                                            role="alert"
                                        >
                                            <AlertCircle size={14} />
                                            {errors.name}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder={t('contact.form.email')}
                                        inputMode="email"
                                        className={`w-full px-4 sm:px-6 py-3 sm:py-4 rounded-2xl bg-card border ${
                                            errors.email
                                                ? 'border-red-500 focus:border-red-500'
                                                : 'border-primary/10 focus:border-primary'
                                        } outline-none transition-colors text-base touch-manipulation`}
                                        aria-invalid={!!errors.email}
                                        aria-describedby={errors.email ? 'email-error' : undefined}
                                        autoComplete="email"
                                        required
                                    />
                                    {errors.email && (
                                        <p
                                            id="email-error"
                                            className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center gap-1"
                                            role="alert"
                                        >
                                            <AlertCircle size={14} />
                                            {errors.email}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="subject"
                                    value={formData.subject}
                                    onChange={handleChange}
                                    placeholder={t('contact.form.subject')}
                                    className={`w-full px-4 sm:px-6 py-3 sm:py-4 rounded-2xl bg-card border ${
                                        errors.subject
                                            ? 'border-red-500 focus:border-red-500'
                                            : 'border-primary/10 focus:border-primary'
                                    } outline-none transition-colors text-base touch-manipulation`}
                                    aria-invalid={!!errors.subject}
                                    aria-describedby={errors.subject ? 'subject-error' : undefined}
                                    required
                                />
                                {errors.subject && (
                                    <p
                                        id="subject-error"
                                        className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center gap-1"
                                        role="alert"
                                    >
                                        <AlertCircle size={14} />
                                        {errors.subject}
                                    </p>
                                )}
                            </div>
                            <div>
                                <textarea
                                    name="message"
                                    value={formData.message}
                                    onChange={handleChange}
                                    placeholder={t('contact.form.message')}
                                    rows={5}
                                    className={`w-full px-4 sm:px-6 py-3 sm:py-4 rounded-2xl bg-card border ${
                                        errors.message
                                            ? 'border-red-500 focus:border-red-500'
                                            : 'border-primary/10 focus:border-primary'
                                    } outline-none transition-colors resize-none text-base touch-manipulation`}
                                    aria-invalid={!!errors.message}
                                    aria-describedby={errors.message ? 'message-error' : undefined}
                                    required
                                />
                                {errors.message && (
                                    <p
                                        id="message-error"
                                        className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center gap-1"
                                        role="alert"
                                    >
                                        <AlertCircle size={14} />
                                        {errors.message}
                                    </p>
                                )}
                            </div>

                            {/* hCaptcha */}
                            <div className="flex justify-center">
                                <HCaptcha
                                    ref={captchaRef}
                                    sitekey={
                                        import.meta.env.VITE_HCAPTCHA_SITE_KEY ||
                                        '10000000-ffff-ffff-ffff-000000000001'
                                    }
                                    onVerify={(token) => {
                                        setCaptchaToken(token);
                                        if (errors.submit) {
                                            setErrors((prev) => ({ ...prev, submit: '' }));
                                        }
                                    }}
                                    onExpire={() => setCaptchaToken(null)}
                                    onError={() => setCaptchaToken(null)}
                                />
                            </div>
                            {errors.submit && (
                                <p
                                    className="text-sm text-red-600 dark:text-red-400 flex items-center gap-1 justify-center"
                                    role="alert"
                                >
                                    <AlertCircle size={14} />
                                    {errors.submit}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full bg-primary text-primary-foreground font-normal py-3 sm:py-4 rounded-2xl shadow-lg shadow-primary/20 hover:shadow-xl transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 touch-manipulation min-h-[48px]"
                            >
                                {isSubmitting
                                    ? t('contact.form.submitting')
                                    : t('contact.form.submit')}
                            </button>

                            {/* Status Messages */}
                            {submitStatus === 'success' && (
                                <div
                                    className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl text-green-800 dark:text-green-200 flex items-center gap-3"
                                    role="alert"
                                >
                                    <CheckCircle size={20} />
                                    <span>{t('contact.form.successMessage')}</span>
                                </div>
                            )}
                            {submitStatus === 'error' && (
                                <div
                                    className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-800 dark:text-red-200 flex items-center gap-3"
                                    role="alert"
                                >
                                    <AlertCircle size={20} />
                                    <span>{t('contact.form.errorMessage')}</span>
                                </div>
                            )}
                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Contact;
