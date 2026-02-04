import { AlertCircle, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import HCaptcha from '@hcaptcha/react-hcaptcha';
import { useContactForm } from '../hooks/useContactForm';

const ContactForm = () => {
    const { t } = useTranslation();
    const {
        formData,
        errors,
        isSubmitting,
        submitStatus,
        captchaRef,
        handleSubmit,
        handleChange,
        setCaptchaToken,
        setErrors,
    } = useContactForm();

    return (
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
    );
};

export default ContactForm;
