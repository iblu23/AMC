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

export interface FormErrors {
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
    submit?: string;
}

export interface ValidationRule {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    pattern?: RegExp;
    custom?: (value: string) => boolean;
}

export interface ValidationRules {
    [field: string]: ValidationRule;
}

// RFC 5322 compliant email regex
const EMAIL_REGEX =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

// Phone number regex (international format)
const PHONE_REGEX = /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/;

// URL regex
const URL_REGEX = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;

/**
 * Default validation rules for contact form
 */
export const defaultContactFormRules: ValidationRules = {
    name: {
        required: true,
        minLength: 2,
        maxLength: 100,
    },
    email: {
        required: true,
        pattern: EMAIL_REGEX,
        maxLength: 254,
    },
    subject: {
        required: true,
        minLength: 3,
        maxLength: 200,
    },
    message: {
        required: true,
        minLength: 10,
        maxLength: 2000,
    },
};

/**
 * Validate a single field
 */
export const validateField = (
    value: string,
    rules: ValidationRule,
    fieldName: string,
    t: (key: string) => string
): string | undefined => {
    const trimmedValue = value.trim();

    // Check required
    if (rules.required && !trimmedValue) {
        return t(`contact.form.errors.${fieldName}Required`);
    }

    // Check min length
    if (rules.minLength && trimmedValue.length < rules.minLength) {
        return t(`contact.form.errors.${fieldName}TooShort`);
    }

    // Check max length
    if (rules.maxLength && trimmedValue.length > rules.maxLength) {
        return t(`contact.form.errors.${fieldName}TooLong`);
    }

    // Check pattern
    if (rules.pattern && !rules.pattern.test(trimmedValue)) {
        return t(`contact.form.errors.${fieldName}Invalid`);
    }

    // Check custom validation
    if (rules.custom && !rules.custom(trimmedValue)) {
        return t(`contact.form.errors.${fieldName}Invalid`);
    }

    return undefined;
};

/**
 * Validate entire form
 */
export const validateForm = (
    formData: FormData,
    rules: ValidationRules,
    t: (key: string) => string
): FormErrors => {
    const errors: FormErrors = {};

    Object.keys(formData).forEach((fieldName) => {
        const fieldRules = rules[fieldName];
        if (fieldRules) {
            const error = validateField(
                formData[fieldName as keyof FormData],
                fieldRules,
                fieldName,
                t
            );
            if (error) {
                errors[fieldName as keyof FormErrors] = error;
            }
        }
    });

    return errors;
};

/**
 * Sanitize form data
 */
export const sanitizeFormData = async (data: FormData): Promise<FormData> => {
    const purify = await getDOMPurify();
    if (!purify) return data;
    return {
        name: purify.sanitize(data.name),
        email: purify.sanitize(data.email),
        subject: purify.sanitize(data.subject),
        message: purify.sanitize(data.message),
    };
};

/**
 * Check if form data exceeds maximum lengths after sanitization
 */
export const checkFormDataLength = (formData: FormData): boolean => {
    return (
        formData.name.length <= 100 &&
        formData.email.length <= 254 &&
        formData.subject.length <= 200 &&
        formData.message.length <= 2000
    );
};

/**
 * Email validation helper
 */
export const isValidEmail = (email: string): boolean => {
    return EMAIL_REGEX.test(email.trim());
};

/**
 * Phone validation helper
 */
export const isValidPhone = (phone: string): boolean => {
    return PHONE_REGEX.test(phone.trim());
};

/**
 * URL validation helper
 */
export const isValidUrl = (url: string): boolean => {
    return URL_REGEX.test(url.trim());
};

/**
 * Rate limiting helper
 */
export class RateLimiter {
    private attempts: number = 0;
    private lastAttemptTime: number = 0;
    private readonly maxAttempts: number;
    private readonly windowMs: number;

    constructor(maxAttempts: number = 3, windowMs: number = 60000) {
        this.maxAttempts = maxAttempts;
        this.windowMs = windowMs;
    }

    canAttempt(): boolean {
        const now = Date.now();

        // Reset if window has passed
        if (now - this.lastAttemptTime > this.windowMs) {
            this.attempts = 0;
        }

        // Check if under limit
        if (this.attempts >= this.maxAttempts) {
            return false;
        }

        return true;
    }

    recordAttempt(): void {
        const now = Date.now();

        // Reset if window has passed
        if (now - this.lastAttemptTime > this.windowMs) {
            this.attempts = 1;
        } else {
            this.attempts++;
        }

        this.lastAttemptTime = now;
    }

    getRemainingTime(): number {
        if (this.attempts < this.maxAttempts) {
            return 0;
        }
        const timePassed = Date.now() - this.lastAttemptTime;
        const remaining = this.windowMs - timePassed;
        return remaining > 0 ? remaining : 0;
    }

    reset(): void {
        this.attempts = 0;
        this.lastAttemptTime = 0;
    }
}

/**
 * Create a debounced validation function
 */
export const createDebouncedValidator = (
    validator: (value: string) => string | undefined,
    delay: number = 300
) => {
    let timeoutId: NodeJS.Timeout | null = null;

    return (value: string): Promise<string | undefined> => {
        return new Promise((resolve) => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }

            timeoutId = setTimeout(() => {
                resolve(validator(value));
            }, delay);
        });
    };
};

/**
 * Check for common spam patterns
 */
export const isSpamContent = (content: string): boolean => {
    const spamPatterns = [
        /\b(?:viagra|cialis|casino|poker|loan|credit|winner|prize|congratulations)\b/i,
        /\b(?:click here|buy now|order now|limited time|act now)\b/i,
        /(?:http|https):\/\/[^\s]+/gi, // Multiple URLs
        /\b[A-Z]{5,}\b/g, // Excessive caps
        /(.)\1{4,}/g, // Repeated characters
    ];

    const urlCount = (content.match(/(?:http|https):\/\/[^\s]+/gi) || []).length;

    // Check for excessive URLs
    if (urlCount > 3) {
        return true;
    }

    // Check for spam patterns
    return spamPatterns.some((pattern) => pattern.test(content));
};

/**
 * Normalize phone number
 */
export const normalizePhoneNumber = (phone: string): string => {
    // Remove all non-numeric characters except +
    return phone.replace(/[^\d+]/g, '');
};

/**
 * Format error messages with field names
 */
export const formatErrorMessage = (
    fieldName: string,
    errorType: 'required' | 'invalid' | 'tooShort' | 'tooLong',
    t: (key: string, params?: Record<string, any>) => string,
    params?: { [key: string]: any }
): string => {
    const key = `contact.form.errors.${fieldName}${errorType.charAt(0).toUpperCase() + errorType.slice(1)}`;
    return t(key, params);
};

/**
 * Validate file upload
 */
export const validateFileUpload = (
    file: File,
    options: {
        maxSize?: number; // in bytes
        allowedTypes?: string[];
    } = {}
): { valid: boolean; error?: string } => {
    const {
        maxSize = 5 * 1024 * 1024,
        allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
    } = options;

    if (file.size > maxSize) {
        return {
            valid: false,
            error: `File size must be less than ${Math.round(maxSize / (1024 * 1024))}MB`,
        };
    }

    if (!allowedTypes.includes(file.type)) {
        return {
            valid: false,
            error: 'File type not allowed',
        };
    }

    return { valid: true };
};
