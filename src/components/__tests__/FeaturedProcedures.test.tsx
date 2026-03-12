import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FeaturedProcedures from '../FeaturedProcedures';

const getFeaturedProceduresMock = vi.fn();

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, options?: { defaultValue?: string; count?: number }) => {
            const translations: Record<string, string> = {
                'home.recommended.tag': 'Polecane',
                'home.recommended.title.regular': 'Polecane',
                'home.recommended.title.highlight': 'zabiegi',
                'home.recommended.subtitle': 'Poznaj najczęściej wybierane procedury.',
                'home.recommended.defaultDescription': 'Opis zabiegu niedostępny.',
                'home.recommended.previous': 'Poprzednie polecane zabiegi',
                'home.recommended.next': 'Następne polecane zabiegi',
                'home.recommended.carouselRegion': 'Karuzela polecanych zabiegów',
                'buttons.seeMore': 'Zobacz więcej',
                'buttons.retry': 'Spróbuj ponownie',
                'errors.loadFailed': 'Nie udało się załadować zabiegów.',
            };

            if (key === 'home.recommended.count' && typeof options?.count === 'number') {
                return `${options.count} polecanych zabiegów`;
            }

            return translations[key] || options?.defaultValue || key;
        },
        i18n: {
            language: 'pl',
            resolvedLanguage: 'pl',
        },
    }),
}));

vi.mock('framer-motion', () => ({
    motion: {
        div: ({
            children,
            initial: _initial,
            animate: _animate,
            exit: _exit,
            whileInView: _whileInView,
            whileHover: _whileHover,
            whileTap: _whileTap,
            viewport: _viewport,
            transition: _transition,
            ...props
        }: {
            children?: React.ReactNode;
            [key: string]: unknown;
        }) => <div {...props}>{children}</div>,
        button: ({
            children,
            initial: _initial,
            animate: _animate,
            exit: _exit,
            whileInView: _whileInView,
            whileHover: _whileHover,
            whileTap: _whileTap,
            viewport: _viewport,
            transition: _transition,
            ...props
        }: {
            children?: React.ReactNode;
            [key: string]: unknown;
        }) => <button {...props}>{children}</button>,
    },
    useReducedMotion: () => false,
}));

vi.mock('../OptimizedImage', () => ({
    OptimizedImage: ({
        alt,
        priority: _priority,
        ...props
    }: {
        alt: string;
        [key: string]: unknown;
    }) => <div aria-label={alt} data-testid="optimized-image" role="img" {...props} />,
}));

vi.mock('../TransitionLink', () => ({
    TransitionLink: ({
        children,
        to,
        ...props
    }: {
        children?: React.ReactNode;
        to: string;
        [key: string]: unknown;
    }) => (
        <a href={to} {...props}>
            {children}
        </a>
    ),
}));

vi.mock('../../services/adminApi', () => ({
    adminApi: {
        getFeaturedProcedures: (...args: unknown[]) => getFeaturedProceduresMock(...args),
    },
}));

vi.mock('../../utils/fetchWithRetry', () => ({
    fetchWithRetry: (callback: () => Promise<unknown>) => callback(),
}));

const procedures = Array.from({ length: 5 }, (_, index) => ({
    id: index + 1,
    name: `Procedure ${index + 1}`,
    slug: `procedure-${index + 1}`,
    description: `Description ${index + 1}`,
    price: 1000,
    duration_minutes: 60,
    is_active: true,
    created_at: '2026-03-08T00:00:00.000Z',
    updated_at: '2026-03-08T00:00:00.000Z',
}));

const setCarouselMetrics = (carousel: HTMLElement) => {
    Object.defineProperty(carousel, 'clientWidth', {
        configurable: true,
        value: 1200,
    });

    Object.defineProperty(carousel, 'scrollLeft', {
        configurable: true,
        writable: true,
        value: 0,
    });

    const cards = carousel.querySelectorAll<HTMLElement>('[data-featured-procedure-card="true"]');
    cards.forEach((card, index) => {
        Object.defineProperty(card, 'offsetLeft', {
            configurable: true,
            value: index * 360,
        });
    });

    const scrollTo = vi.fn(({ left }: { left: number }) => {
        carousel.scrollLeft = left;
        fireEvent.scroll(carousel);
    });

    Object.defineProperty(carousel, 'scrollTo', {
        configurable: true,
        value: scrollTo,
    });

    return scrollTo;
};

describe('FeaturedProcedures', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getFeaturedProceduresMock.mockResolvedValue({ data: procedures });
        Object.defineProperty(window, 'innerWidth', {
            configurable: true,
            writable: true,
            value: 1280,
        });
    });

    it('renders all featured procedures returned by the API without applying a fixed limit', async () => {
        render(<FeaturedProcedures />);

        await waitFor(() => {
            expect(screen.getByText('Procedure 5')).toBeInTheDocument();
        });

        expect(getFeaturedProceduresMock).toHaveBeenCalledWith(undefined, 'pl');

        const links = screen.getAllByRole('link', { name: /Procedure/i });
        expect(links).toHaveLength(5);
        expect(links[0]).toHaveAttribute('href', '/pl/procedures/procedure-1');
        expect(screen.getByText('5 polecanych zabiegów')).toBeInTheDocument();
    });

    it('scrolls the carousel with navigation buttons and updates button states', async () => {
        const user = userEvent.setup();
        render(<FeaturedProcedures />);

        const carousel = await screen.findByRole('region', {
            name: 'Karuzela polecanych zabiegów',
        });

        const scrollTo = setCarouselMetrics(carousel);

        const previousButton = screen.getAllByRole('button', {
            name: 'Poprzednie polecane zabiegi',
        })[0];
        const nextButton = screen.getAllByRole('button', {
            name: 'Następne polecane zabiegi',
        })[0];

        await waitFor(() => {
            expect(previousButton).toBeDisabled();
            expect(nextButton).toBeEnabled();
        });

        fireEvent(window, new Event('resize'));

        await user.click(nextButton);

        expect(scrollTo).toHaveBeenCalledWith({ left: 720, behavior: 'smooth' });

        await waitFor(() => {
            expect(previousButton).toBeEnabled();
            expect(nextButton).toBeDisabled();
        });

        await user.click(previousButton);

        expect(scrollTo).toHaveBeenLastCalledWith({ left: 0, behavior: 'smooth' });

        await waitFor(() => {
            expect(previousButton).toBeDisabled();
            expect(nextButton).toBeEnabled();
        });

        const carouselContent = within(carousel);
        expect(carouselContent.getAllByText(/Description/)).toHaveLength(5);
    });

    it('filters invalid and inactive featured procedures before rendering cards', async () => {
        getFeaturedProceduresMock.mockResolvedValue({
            data: [
                procedures[0],
                {
                    ...procedures[1],
                    slug: '',
                },
                {
                    ...procedures[2],
                    is_active: false,
                },
                {
                    ...procedures[3],
                    name: '',
                },
            ],
        });

        render(<FeaturedProcedures />);

        await waitFor(() => {
            expect(screen.getByText('Procedure 1')).toBeInTheDocument();
        });

        const links = screen.getAllByRole('link', { name: /Procedure/i });
        expect(links).toHaveLength(1);
        expect(links[0]).toHaveAttribute('href', '/pl/procedures/procedure-1');
        expect(screen.getByText('1 polecanych zabiegów')).toBeInTheDocument();
        expect(screen.queryByText('Procedure 2')).not.toBeInTheDocument();
        expect(screen.queryByText('Procedure 3')).not.toBeInTheDocument();
        expect(screen.queryByText('Procedure 4')).not.toBeInTheDocument();
    });
});
