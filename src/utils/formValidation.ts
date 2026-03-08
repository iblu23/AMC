let DOMPurify: any = null;

const getDOMPurify = async () => {
    if (typeof window === 'undefined') return null;
    if (!DOMPurify) {
        const domPurifyModule = await import('dompurify');
        DOMPurify = domPurifyModule.default;
    }
    return DOMPurify;
};

export interface FormData {
    name: string;
    email: string;
    subject: string;
    message: string;
}

export interface ContactFormSubmissionPayload extends FormData {
    captchaToken: string;
}

export interface FormErrors {
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
    submit?: string;
}

export const validateEmail = (email: string): boolean => {
    // RFC 5322 compliant email validation
    const emailRegex =
        /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    return emailRegex.test(email);
};

export const validateFormData = (formData: FormData, t: (key: string) => string): FormErrors => {
    const newErrors: FormErrors = {};

    // Name validation
    if (!formData.name.trim()) {
        newErrors.name = t('contact.form.errors.nameRequired');
    } else if (formData.name.trim().length < 2) {
        newErrors.name = t('contact.form.errors.nameTooShort');
    }

    // Email validation
    if (!formData.email.trim()) {
        newErrors.email = t('contact.form.errors.emailRequired');
    } else if (!validateEmail(formData.email)) {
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

    return newErrors;
};

export const sanitizeFormData = async (
    data: FormData,
    captchaToken: string
): Promise<ContactFormSubmissionPayload> => {
    const purify = await getDOMPurify();
    const sanitizedData = purify
        ? {
              name: purify.sanitize(data.name.trim(), { ALLOWED_TAGS: [] }),
              email: purify.sanitize(data.email.trim().toLowerCase(), {
                  ALLOWED_TAGS: [],
              }),
              subject: purify.sanitize(data.subject.trim(), { ALLOWED_TAGS: [] }),
              message: purify.sanitize(data.message.trim(), { ALLOWED_TAGS: [] }),
              captchaToken,
          }
        : {
              name: data.name.trim(),
              email: data.email.trim().toLowerCase(),
              subject: data.subject.trim(),
              message: data.message.trim(),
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

    return sanitizedData;
};
