import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PollWidget } from '../NewsContentRenderer';

describe('NewsContentRenderer poll widget', () => {
    it('supports keyboard selection and reveals results after submit', async () => {
        const user = userEvent.setup();

        render(
            <PollWidget
                question="Która opcja najbardziej Ci odpowiada?"
                options={['Opcja A', 'Opcja B', 'Opcja C']}
            />
        );

        const radios = await screen.findAllByRole('radio');
        expect(radios).toHaveLength(3);

        radios[0].focus();
        await user.keyboard('{ArrowDown}');

        await waitFor(() => {
            expect(radios[1]).toHaveAttribute('aria-checked', 'true');
        });

        const submitButton = screen.getByRole('button', { name: /Zatwierdź wybraną odpowiedź/i });
        expect(submitButton).toBeEnabled();

        await user.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText(/głosów/i)).toBeInTheDocument();
        });

        expect(submitButton).toBeDisabled();
        expect(submitButton).toHaveTextContent('Dziękujemy');

        const percentages = screen.getAllByText(/\d+%/i);
        expect(percentages.length).toBeGreaterThanOrEqual(3);
    });
});
