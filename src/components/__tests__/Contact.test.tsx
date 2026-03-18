import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ContactForm from '../ContactForm';
import ContactInfo from '../ContactInfo';

// Mock i18next
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, options?: { defaultValue?: string; count?: number }) => {
            const translations: Record<string, string> = {
                'contact.title': "Let's be in",
                'contact.titleHighlight': 'Touch',
                'contact.info.title': 'Contact Information',
                'contact.info.labels.address': 'Address',
                'contact.info.labels.phone': 'Phone',
                'contact.info.labels.mobile': 'Mobile',
                'contact.info.labels.email': 'Email',
                'contact.info.labels.hours': 'Opening Hours',
                'contact.info.hours.weekdays': 'Mon - Fri: 09:00 - 20:00',
                'contact.info.hours.saturday': 'Saturdays: 10:00 - 15:00',
                'contact.form.name': 'Name and Surname',
                'contact.form.email': 'Email',
                'contact.form.subject': 'Subject',
                'contact.form.message': 'Message',
                'contact.form.submit': 'Send Message',
                'contact.form.submitting': 'Sending...',
                'contact.form.successMessage':
                    'Thank you! Your message has been sent successfully.',
                'contact.form.errorMessage': 'Sorry, there was an error sending your message.',
                'contact.form.errors.nameRequired': 'Name is required',
                'contact.form.errors.nameTooShort': 'Name must be at least 2 characters',
                'contact.form.errors.emailRequired': 'Email is required',
                'contact.form.errors.emailInvalid': 'Please enter a valid email address',
                'contact.form.errors.subjectRequired': 'Subject is required',
                'contact.form.errors.messageRequired': 'Message is required',
                'contact.form.errors.messageTooShort': 'Message must be at least 10 characters',
                'contact.form.errors.captchaRequired': 'Please complete the CAPTCHA',
                'footer.address': 'Test Address',
                'footer.phone': '+48 123 456 789',
                'footer.phone2': '+48 797 702 401',
                'footer.email': 'test@example.com',
            };
            return translations[key] || options?.defaultValue || key;
        },
    }),
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: { children?: React.ReactNode; [key: string]: unknown }) => (
            <div {...props}>{children}</div>
        ),
        h1: ({ children, ...props }: { children?: React.ReactNode; [key: string]: unknown }) => (
            <h1 {...props}>{children}</h1>
        ),
        h2: ({ children, ...props }: { children?: React.ReactNode; [key: string]: unknown }) => (
            <h2 {...props}>{children}</h2>
        ),
    },
    AnimatePresence: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

// Mock HCaptcha
vi.mock('@hcaptcha/react-hcaptcha', () => ({
    default: vi.fn(({ onVerify }: { onVerify: (token: string) => void }) => (
        <button data-testid="hcaptcha" onClick={() => onVerify('test-captcha-token')}>
            HCaptcha
        </button>
    )),
}));

// Mock dompurify
vi.mock('dompurify', () => ({
    default: {
        sanitize: (input: string) => input,
    },
}));

const renderContactForm = () => render(<ContactForm />);

const renderContactInfo = () => render(<ContactInfo />);

describe('Contact Component', () => {
    beforeEach(() => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({ success: true }),
            })
        );
    });

    it('renders contact form with all fields', () => {
        renderContactForm();

        expect(screen.getByPlaceholderText('Name and Surname')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Subject')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Message')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Send Message/i })).toBeInTheDocument();
    });

    it('renders contact information section', () => {
        renderContactInfo();

        expect(screen.getByText('Contact Information')).toBeInTheDocument();
        expect(screen.getByText('Test Address')).toBeInTheDocument();
        expect(screen.getByText('+48 123 456 789')).toBeInTheDocument();
        expect(screen.getByText('test@example.com')).toBeInTheDocument();
    });

    it('shows validation error when name is empty', async () => {
        const user = userEvent.setup();
        renderContactForm();

        const submitButton = screen.getByRole('button', { name: /Send Message/i });
        await user.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText('Name is required')).toBeInTheDocument();
        });
    });

    it('shows validation error when name is too short', async () => {
        const user = userEvent.setup();
        renderContactForm();

        const nameInput = screen.getByPlaceholderText('Name and Surname');
        await user.type(nameInput, 'A');

        const submitButton = screen.getByRole('button', { name: /Send Message/i });
        await user.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText('Name must be at least 2 characters')).toBeInTheDocument();
        });
    });

    it('shows validation error for invalid email', async () => {
        const user = userEvent.setup();
        renderContactForm();

        const emailInput = screen.getByPlaceholderText('Email');
        await user.type(emailInput, 'invalid-email');

        const submitButton = screen.getByRole('button', { name: /Send Message/i });
        await user.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument();
        });
    });

    it('shows validation error when message is too short', async () => {
        const user = userEvent.setup();
        renderContactForm();

        const messageInput = screen.getByPlaceholderText('Message');
        await user.type(messageInput, 'Short');

        const submitButton = screen.getByRole('button', { name: /Send Message/i });
        await user.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText('Message must be at least 10 characters')).toBeInTheDocument();
        });
    });

    it('clears error when user starts typing', async () => {
        const user = userEvent.setup();
        renderContactForm();

        const nameInput = screen.getByPlaceholderText('Name and Surname');
        const submitButton = screen.getByRole('button', { name: /Send Message/i });

        await user.click(submitButton);
        await waitFor(() => {
            expect(screen.getByText('Name is required')).toBeInTheDocument();
        });

        await user.type(nameInput, 'John Doe');
        await waitFor(() => {
            expect(screen.queryByText('Name is required')).not.toBeInTheDocument();
        });
    });

    it('submits form with valid data after captcha', async () => {
        const user = userEvent.setup();

        renderContactForm();

        await user.type(screen.getByPlaceholderText('Name and Surname'), 'John Doe');
        await user.type(screen.getByPlaceholderText('Email'), 'john@example.com');
        await user.type(screen.getByPlaceholderText('Subject'), 'Test Subject');
        await user.type(
            screen.getByPlaceholderText('Message'),
            'This is a test message with enough characters'
        );

        // Complete captcha
        await user.click(screen.getByTestId('hcaptcha'));

        const submitButton = screen.getByRole('button', { name: /Send Message/i });
        await user.click(submitButton);

        await waitFor(() => {
            expect(
                screen.getByText(/Thank you! Your message has been sent successfully/)
            ).toBeInTheDocument();
        });

        expect(global.fetch).toHaveBeenCalledWith(
            '/api/contact',
            expect.objectContaining({
                method: 'POST',
            })
        );
    });

    it('shows error message when submission fails', async () => {
        const user = userEvent.setup();
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: false,
                json: async () => ({ success: false, error: 'Submission failed' }),
            })
        );

        renderContactForm();

        await user.type(screen.getByPlaceholderText('Name and Surname'), 'John Doe');
        await user.type(screen.getByPlaceholderText('Email'), 'john@example.com');
        await user.type(screen.getByPlaceholderText('Subject'), 'Test Subject');
        await user.type(
            screen.getByPlaceholderText('Message'),
            'This is a test message with enough characters'
        );

        // Complete captcha
        await user.click(screen.getByTestId('hcaptcha'));

        const submitButton = screen.getByRole('button', { name: /Send Message/i });
        await user.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText(/Submission failed/)).toBeInTheDocument();
        });
    });

    it('shows duplicate submission guidance from backend response code', async () => {
        const user = userEvent.setup();
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: false,
                json: async () => ({
                    success: false,
                    code: 'duplicate_submission',
                    error: 'Duplicate submission',
                }),
            })
        );

        renderContactForm();

        await user.type(screen.getByPlaceholderText('Name and Surname'), 'John Doe');
        await user.type(screen.getByPlaceholderText('Email'), 'john@example.com');
        await user.type(screen.getByPlaceholderText('Subject'), 'Test Subject');
        await user.type(
            screen.getByPlaceholderText('Message'),
            'This is a test message with enough characters'
        );
        await user.click(screen.getByTestId('hcaptcha'));
        await user.click(screen.getByRole('button', { name: /Send Message/i }));

        await waitFor(() => {
            expect(
                screen.getByText(/This message was already submitted recently/i)
            ).toBeInTheDocument();
        });
    });

    it('disables submit button while submitting', async () => {
        const user = userEvent.setup();
        vi.stubGlobal(
            'fetch',
            vi.fn().mockImplementation(() => new Promise((resolve) => setTimeout(resolve, 1000)))
        );

        renderContactForm();

        await user.type(screen.getByPlaceholderText('Name and Surname'), 'John Doe');
        await user.type(screen.getByPlaceholderText('Email'), 'john@example.com');
        await user.type(screen.getByPlaceholderText('Subject'), 'Test Subject');
        await user.type(
            screen.getByPlaceholderText('Message'),
            'This is a test message with enough characters'
        );

        // Complete captcha
        await user.click(screen.getByTestId('hcaptcha'));

        const submitButton = screen.getByRole('button', { name: /Send Message/i });
        await user.click(submitButton);

        await waitFor(() => {
            expect(submitButton).toBeDisabled();
        });
    });

    it('clears form after successful submission', async () => {
        const user = userEvent.setup();

        renderContactForm();

        const nameInput = screen.getByPlaceholderText('Name and Surname') as HTMLInputElement;
        const emailInput = screen.getByPlaceholderText('Email') as HTMLInputElement;
        const subjectInput = screen.getByPlaceholderText('Subject') as HTMLInputElement;
        const messageInput = screen.getByPlaceholderText('Message') as HTMLTextAreaElement;

        await user.type(nameInput, 'John Doe');
        await user.type(emailInput, 'john@example.com');
        await user.type(subjectInput, 'Test Subject');
        await user.type(messageInput, 'This is a test message with enough characters');

        // Complete captcha
        await user.click(screen.getByTestId('hcaptcha'));

        const submitButton = screen.getByRole('button', { name: /Send Message/i });
        await user.click(submitButton);

        await waitFor(() => {
            expect(nameInput.value).toBe('');
            expect(emailInput.value).toBe('');
            expect(subjectInput.value).toBe('');
            expect(messageInput.value).toBe('');
        });
    });
});
