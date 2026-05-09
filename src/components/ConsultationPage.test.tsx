import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConsultationPage from './ConsultationPage';

const { getAvailableDoctors, trackVisitEvent } = vi.hoisted(() => ({
    getAvailableDoctors: vi.fn(),
    trackVisitEvent: vi.fn(),
}));

vi.mock('../services/adminApi', () => ({
    adminApi: {
        getAvailableDoctors,
    },
}));

vi.mock('@/lib/visitTracking', () => ({
    trackVisitEvent,
}));

vi.mock('@/lib/client-logger', () => ({
    logger: {
        error: vi.fn(),
    },
}));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (
            key: string,
            fallbackOrOptions?: string | Record<string, unknown>,
            maybeOptions?: Record<string, unknown>
        ) => {
            const fallback = typeof fallbackOrOptions === 'string' ? fallbackOrOptions : undefined;
            const options =
                typeof fallbackOrOptions === 'object' && fallbackOrOptions !== null
                    ? fallbackOrOptions
                    : maybeOptions;

            if (key === 'consultation.specialist.selectDoctorAria' && options?.doctor) {
                return `Wybierz ${String(options.doctor)}`;
            }

            return fallback || key;
        },
    }),
}));

vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: { children?: React.ReactNode; [key: string]: unknown }) => (
            <div {...props}>{children}</div>
        ),
    },
}));

vi.mock('next/image', () => ({
    default: ({ alt, ...props }: { alt: string } & Record<string, unknown>) => (
        <img alt={alt} {...props} />
    ),
}));

vi.mock('../components/PageIntroBackground', () => ({
    default: function MockPageIntroBackground() {
        return <div data-testid="page-intro-background" />;
    },
}));

vi.mock('./SectionIntroPanel', () => ({
    default: function MockSectionIntroPanel({ title }: { title: React.ReactNode }) {
        return <div>{title}</div>;
    },
}));

vi.mock('@/components/loading', () => ({
    LoadingBar: ({ label }: { label?: string }) => <div>{label ?? 'loading'}</div>,
}));

describe('ConsultationPage', () => {
    const openSpy = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        getAvailableDoctors.mockResolvedValue({
            data: [
                {
                    id: 1,
                    name: 'dr n. med. Artur Śliwiński',
                    title: 'Chirurg plastyczny',
                    specialization: 'Chirurgia plastyczna',
                    image_url: null,
                },
                {
                    id: 2,
                    name: 'lek. Anna Kowalska',
                    title: 'Lekarz',
                    specialization: 'Medycyna estetyczna',
                    image_url: null,
                },
            ],
        });

        openSpy.mockReturnValue({
            opener: null,
            focus: vi.fn(),
        });

        vi.stubGlobal('open', openSpy);
        vi.stubGlobal('window', window);
        window.open = openSpy as typeof window.open;
    });

    it('shows the reception message and blocks external redirect for Artur Śliwiński', async () => {
        const user = userEvent.setup();

        render(<ConsultationPage />);

        const arturButton = await screen.findByLabelText('Wybierz dr n. med. Artur Śliwiński');
        await user.click(arturButton);

        expect(
            screen.getAllByText(
                'Konsultacje z dr n. med. Arturem Śliwińskim są możliwe do rezerwacji poprzez recepcję Art Medical Center'
            )[0]
        ).toBeInTheDocument();

        const continueButton = screen.getByRole('button', {
            name: 'Rezerwacja przez recepcję AMC',
        });

        expect(continueButton).toBeDisabled();

        await user.click(continueButton);

        expect(openSpy).not.toHaveBeenCalled();
        expect(trackVisitEvent).not.toHaveBeenCalled();
    });

    it('preserves normal redirect flow for other doctors', async () => {
        const user = userEvent.setup();

        render(<ConsultationPage />);

        const otherDoctorButton = await screen.findByLabelText('Wybierz lek. Anna Kowalska');
        await user.click(otherDoctorButton);

        const continueButton = screen.getByRole('button', {
            name: 'Kontynuuj do kalendarza rezerwacji',
        });

        await waitFor(() => {
            expect(continueButton).toBeEnabled();
        });

        await user.click(continueButton);

        expect(trackVisitEvent).toHaveBeenCalledWith({
            eventType: 'consultation_external_redirect',
            isConversion: true,
        });
        expect(openSpy).toHaveBeenCalledWith(
            'https://www.znanylekarz.pl/placowki/amc-art-medical-center',
            '_blank',
            'noopener,noreferrer'
        );
    });
});
