import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import ProcedureFaqAccordion from '../ProcedureFaqAccordion';

const items = [
    {
        question: 'How should I prepare for consultation?',
        answer: 'Preparation starts with a consultation, a focused review of your goals, relevant medical background, timing, and recovery expectations. The clinician explains what information may be useful, outlines next steps, and confirms whether the proposed treatment pathway suits your individual situation before any decision is made.',
        keywords: ['consultation', 'preparation'],
        intent: 'informational' as const,
        difficultyScore: 30,
        internalLinks: ['/contact', '/team'],
        urlSlug: 'prepare-for-consultation',
    },
    {
        question: 'What does recovery usually involve?',
        answer: 'Recovery guidance varies by procedure, but patients are usually advised on practical aftercare, activity adjustments, follow-up timing, and signs that require medical contact. Your clinician provides recommendations tailored to your situation and reviews what is typical for the treatment under consideration during consultation and planning.',
        keywords: ['recovery'],
        intent: 'informational' as const,
        difficultyScore: 36,
        internalLinks: ['/contact'],
        urlSlug: 'recovery-usually-involve',
    },
    {
        question: 'When should I book a consultation?',
        answer: 'It is usually best to arrange a consultation once you are ready to discuss goals, timing, and practical constraints in detail. This gives the clinic an opportunity to review your situation, explain expected preparation and recovery considerations, and clarify whether additional information is needed before planning the next step.',
        keywords: ['consultation', 'booking'],
        intent: 'transactional' as const,
        difficultyScore: 40,
        internalLinks: ['/contact'],
        urlSlug: 'when-book-consultation',
    },
];

describe('ProcedureFaqAccordion', () => {
    it('renders accessible accordion controls and JSON-LD', () => {
        const { container } = render(
            <ProcedureFaqAccordion
                items={items}
                locale="en"
                targetPagePath="/en/procedures/breast-augmentation"
            />
        );

        expect(
            screen.getByRole('button', { name: 'How should I prepare for consultation?' })
        ).toHaveAttribute('aria-expanded', 'true');
        expect(container.querySelector('script[type="application/ld+json"]')).toBeInTheDocument();
    });

    it('supports arrow key navigation between accordion triggers', async () => {
        const user = userEvent.setup();
        render(
            <ProcedureFaqAccordion
                items={items}
                locale="en"
                targetPagePath="/en/procedures/breast-augmentation"
            />
        );

        const firstButton = screen.getByRole('button', {
            name: 'How should I prepare for consultation?',
        });
        firstButton.focus();

        await user.keyboard('{ArrowDown}');

        expect(
            screen.getByRole('button', { name: 'What does recovery usually involve?' })
        ).toHaveFocus();
    });
});
