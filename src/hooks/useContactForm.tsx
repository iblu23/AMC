import { useState, useRef, ChangeEvent, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import HCaptcha from '@hcaptcha/react-hcaptcha';
import { FormData, FormErrors, validateFormData, sanitizeFormData } from '../utils/formValidation';
import { trackVisitEvent } from '@/lib/visitTracking';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export const useContactForm = () => {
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
        const newErrors = validateFormData(formData, t);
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
            const sanitizedData = await sanitizeFormData(formData, captchaToken);

            // API call with timeout and CSRF token
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

            const response = await fetch(`${API_BASE_URL}/contact`, {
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
            trackVisitEvent({
                eventType: 'contact_submit_success',
                isConversion: true,
            });
        } catch (error) {
            if (process.env.NODE_ENV === 'development') {
                console.error('Form submission error:', error);
            }
            setSubmitStatus('error');

            // Report to error tracking in production
            if (process.env.NODE_ENV === 'production' && window.Sentry) {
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

    return {
        formData,
        errors,
        isSubmitting,
        submitStatus,
        captchaToken,
        captchaRef,
        handleSubmit,
        handleChange,
        setCaptchaToken,
        setErrors,
    };
};
