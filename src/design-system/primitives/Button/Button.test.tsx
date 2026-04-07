/**
 * @file src/design-system/primitives/Button/Button.test.tsx
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';

describe('Button — rendering', () => {
    it('renders label text', () => {
        render(<Button>Book consultation</Button>);
        expect(screen.getByRole('button', { name: 'Book consultation' })).toBeInTheDocument();
    });

    it('forwards ref', () => {
        const ref = React.createRef<HTMLButtonElement>();
        render(<Button ref={ref}>Click</Button>);
        expect(ref.current).toBeInstanceOf(HTMLButtonElement);
    });
});

describe('Button — disabled / loading', () => {
    it('sets disabled attribute when disabled prop is true', () => {
        render(<Button disabled>Submit</Button>);
        expect(screen.getByRole('button')).toBeDisabled();
    });

    it('sets aria-disabled and aria-busy when isLoading=true', () => {
        render(
            <Button isLoading loadingLabel="Sending…">
                Submit
            </Button>
        );
        const btn = screen.getByRole('button');
        expect(btn).toHaveAttribute('aria-busy', 'true');
        expect(btn).toHaveAttribute('aria-disabled', 'true');
        expect(screen.getByText('Sending…')).toBeInTheDocument(); // sr-only text
    });

    it('does not fire onClick when disabled', async () => {
        const handler = vi.fn();
        render(
            <Button disabled onClick={handler}>
                Click
            </Button>
        );
        await userEvent.click(screen.getByRole('button'));
        expect(handler).not.toHaveBeenCalled();
    });
});

describe('Button — accessibility', () => {
    it('primary button is a native button element', () => {
        render(<Button>Book</Button>);
        expect(screen.getByRole('button', { name: 'Book' })).toBeInTheDocument();
    });

    it('ghost button renders as a native button', () => {
        render(<Button variant="ghost">Cancel</Button>);
        expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    });

    it('icon-only button exposes its aria-label as accessible name', () => {
        render(
            <Button size="icon" aria-label="Close">
                <span aria-hidden="true">✕</span>
            </Button>
        );
        expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    });
});
