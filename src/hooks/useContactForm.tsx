import { logger } from '@/lib/client-logger';
import { useState, useRef, ChangeEvent, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import HCaptcha from '@hcaptcha/react-hcaptcha';
import { FormData, FormErrors, validateFormData, sanitizeFormData } from '../utils/formValidation';
import { trackVisitEvent } from '@/lib/visitTracking';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

type ContactApiResponse = {
    success: boolean;
    error?: string;
    code?: string;
};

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

    const mapSubmissionError = (code?: string, fallback?: string) => {
        switch (code) {
            case 'rate_limited':
                return (
                    t('contact.form.errors.rateLimitExceeded', {
                        defaultValue: 'Too many requests. Please wait before sending again.',
                    }) || fallback
                );
            case 'duplicate_submission':
                return t('contact.form.errors.duplicateSubmission', {
                    defaultValue:
                        'This message was already submitted recently. Please wait a few minutes before trying again.',
                });
            case 'service_unavailable':
                return t('contact.form.errors.serviceUnavailable', {
                    defaultValue:
                        'The contact service is temporarily unavailable. Please try again later.',
                });
            case 'captcha_invalid':
            case 'captcha_expired':
                return t('contact.form.errors.captchaFailed', {
                    defaultValue: 'Captcha verification failed. Please complete the captcha again.',
                });
            case 'captcha_missing':
                return t('contact.form.errors.captchaRequired', {
                    defaultValue: 'Please complete the CAPTCHA',
                });
            case 'captcha_not_configured':
            case 'captcha_service_error':
            case 'captcha_timeout':
                return t('contact.form.errors.captchaServiceError', {
                    defaultValue:
                        'Captcha verification is temporarily unavailable. Please try again later.',
                });
            case 'invalid_input':
                return t('contact.form.errorMessage');
            default:
                return fallback || t('contact.form.errorMessage');
        }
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
        setErrors((prev) => ({ ...prev, submit: '' }));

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

            let payload: ContactApiResponse | null = null;
            try {
                payload = (await response.json()) as ContactApiResponse;
            } catch {
                payload = null;
            }

            if (!response.ok || !payload?.success) {
                const message = mapSubmissionError(payload?.code, payload?.error);
                setErrors((prev) => ({ ...prev, submit: message }));
                setSubmitStatus('error');
                // Reset captcha on failure — each token is single-use
                setCaptchaToken(null);
                captchaRef.current?.resetCaptcha();
                return;
            }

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
            const isAbortError = error instanceof Error && error.name === 'AbortError';
            if (process.env.NODE_ENV === 'development') {
                logger.error('Form submission error:', { error: error });
            }
            setErrors((prev) => ({
                ...prev,
                submit: isAbortError
                    ? t('contact.form.errors.timeout', {
                          defaultValue:
                              'The request timed out. Please check your connection and try again.',
                      })
                    : t('contact.form.errorMessage'),
            }));
            setSubmitStatus('error');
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
