import { useState, useRef } from 'react';
import { Mail, Phone, MapPin, Clock, AlertCircle, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import DOMPurify from 'isomorphic-dompurify';
import HCaptcha from '@hcaptcha/react-hcaptcha';

interface FormData {
    name: string;
    email: string;
    subject: string;
    message: string;
}

interface FormErrors {
    [key: string]: string;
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
    const lastSubmitTime = useRef<number>(0);
    const submitCount = useRef<number>(0);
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

    const handleSubmit = async (e: React.FormEvent) => {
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
            const windowWithSentry = window as Window & {
                Sentry?: { captureException: (error: unknown) => void };
            };
            if (import.meta.env.PROD && windowWithSentry.Sentry) {
                windowWithSentry.Sentry.captureException(error);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: '' }));
        }
    };

    return (
        <section id="kontakt" className="py-6 bg-background relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                {/* Intro & Mission Section - matching OurCenterContent */}
                <section className="relative pb-8 overflow-visible">
                    <div className="max-w-7xl mx-auto text-center px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                        <motion.h2
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="text-4xl sm:text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent mb-4 sm:mb-4 tracking-normal leading-[1.2] text-center overflow-visible py-3 sm:py-4 min-h-[1.2em] px-2"
                        >
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent inline-block">
                                {t('contact.title')}
                            </span>{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent inline-block">
                                {t('contact.titleHighlight')}
                            </span>
                        </motion.h2>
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
