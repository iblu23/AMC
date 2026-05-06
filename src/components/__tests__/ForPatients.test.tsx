import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ForPatients from '../ForPatients';

vi.mock('framer-motion', () => ({
    motion: (() => {
        const motionFactory = (tag: 'div' | 'button' | 'p') => {
            const MockMotionComponent = ({
                children,
                initial: _initial,
                animate: _animate,
                exit: _exit,
                whileHover: _whileHover,
                whileTap: _whileTap,
                whileInView: _whileInView,
                viewport: _viewport,
                transition: _transition,
                variants: _variants,
                custom: _custom,
                layout: _layout,
                layoutId: _layoutId,
                ...props
            }: {
                children?: React.ReactNode;
                [key: string]: unknown;
            }) => {
                const Component = tag;
                return <Component {...props}>{children}</Component>;
            };

            MockMotionComponent.displayName = `MockMotion(${tag})`;

            return MockMotionComponent;
        };

        return {
            div: motionFactory('div'),
            button: motionFactory('button'),
            p: motionFactory('p'),
        };
    })(),
    AnimatePresence: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    LayoutGroup: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    useReducedMotion: () => false,
}));

vi.mock('../SectionIntroPanel', () => ({
    default: function MockSectionIntroPanel({ title }: { title: React.ReactNode }) {
        return <div>{title}</div>;
    },
}));

vi.mock('../motion/SharedElement', () => ({
    SharedElement: function MockSharedElement({ children }: { children?: React.ReactNode }) {
        return <>{children}</>;
    },
}));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string) => {
            const translations: Record<string, string> = {
                'patients.title': 'Dla',
                'patients.titleHighlight': 'Pacjentow',
                'patients.items.prep.title': 'Przygotowanie do zabiegu',
                'patients.items.prep.desc': 'Informacje o przygotowaniu przed zabiegiem.',
                'patients.items.recovery.title': 'Rekonwalescencja',
                'patients.items.recovery.desc': 'Wskazowki dotyczace powrotu do codziennosci.',
                'patients.items.stay.title': 'Pobyt w klinice',
                'patients.items.stay.desc': 'Najwazniejsze informacje organizacyjne.',
                'patients.noContentYet': 'Detailed information coming soon.',
                'buttons.learnMore': 'Learn More',
                'buttons.close': 'Close',
            };

            return translations[key] || fallback || key;
        },
        i18n: {
            language: 'pl',
            resolvedLanguage: 'pl',
        },
    }),
}));

describe('ForPatients', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('patient-content unavailable')));
    });

    it('renders fallback patient cards as dialog buttons', async () => {
        render(<ForPatients />);

        await screen.findByText('Przygotowanie do zabiegu');

        const cardButtons = screen
            .getAllByRole('button')
            .filter((button) => button.getAttribute('aria-haspopup') === 'dialog');

        expect(cardButtons).toHaveLength(3);
        expect(cardButtons[0]).toHaveTextContent('Przygotowanie do zabiegu');
        expect(cardButtons[0]).toHaveTextContent('Learn More');
    });

    it('opens the modal, focuses the close button, and restores focus when closed', async () => {
        const user = userEvent.setup();

        render(<ForPatients />);

        const firstCard = await waitFor(() =>
            screen
                .getAllByRole('button')
                .find((button) => button.getAttribute('aria-haspopup') === 'dialog')
        );

        expect(firstCard).toBeTruthy();

        await user.click(firstCard!);

        const dialog = await screen.findByRole('dialog', { name: 'Przygotowanie do zabiegu' });
        const closeButton = within(dialog).getByRole('button', { name: 'Close' });

        await waitFor(() => {
            expect(closeButton).toHaveFocus();
        });

        await user.click(closeButton);

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
            expect(firstCard).toHaveFocus();
        });
    });

    it('closes the modal when Escape is pressed', async () => {
        const user = userEvent.setup();

        render(<ForPatients />);

        const firstCard = await waitFor(() =>
            screen
                .getAllByRole('button')
                .find((button) => button.getAttribute('aria-haspopup') === 'dialog')
        );

        await user.click(firstCard!);
        await screen.findByRole('dialog');

        fireEvent.keyDown(document, { key: 'Escape' });

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
    });
});
