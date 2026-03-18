import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CurrencySelector } from '../CurrencySelector';

// Mock dependencies
vi.mock('@/services/api', () => ({
    apiService: {
        getCurrencyPreference: vi.fn().mockResolvedValue({ success: true, data: undefined }),
        updateCurrencyPreference: vi.fn().mockResolvedValue({ success: true }),
    },
}));

vi.mock('@/lib/client-logger', () => ({
    logger: {
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => {
            const translations: Record<string, string> = {
                'pricing.searchCurrency': 'Search currency...',
                'pricing.noCurrencies': 'No currencies found',
            };
            return translations[key] || key;
        },
    }),
}));

describe('CurrencySelector', () => {
    const mockOnChange = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
    });

    it('renders with default PLN currency', () => {
        render(<CurrencySelector value="PLN" onChange={mockOnChange} />);

        expect(screen.getByText('PLN')).toBeInTheDocument();
    });

    it('displays all currency options when opened', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} />);

        const button = screen.getByRole('button', { name: /select currency/i });
        await user.click(button);

        expect(screen.getByText('Polish Złoty')).toBeInTheDocument();
        expect(screen.getByText('Euro')).toBeInTheDocument();
        expect(screen.getByText('US Dollar')).toBeInTheDocument();
    });

    it('filters currencies based on search query', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} searchable />);

        const button = screen.getByRole('button', { name: /select currency/i });
        await user.click(button);

        const searchInput = screen.getByPlaceholderText('Search currency...');
        await user.type(searchInput, 'dollar');

        expect(screen.getByText('US Dollar')).toBeInTheDocument();
        expect(screen.queryByText('Euro')).not.toBeInTheDocument();
    });

    it('calls onChange when currency is selected', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} />);

        const button = screen.getByRole('button', { name: /select currency/i });
        await user.click(button);

        const euroOption = screen.getByText('Euro');
        await user.click(euroOption);

        expect(mockOnChange).toHaveBeenCalledWith('EUR');
    });

    it('persists selection to localStorage', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} />);

        const button = screen.getByRole('button', { name: /select currency/i });
        await user.click(button);

        const usdOption = screen.getByText('US Dollar');
        await user.click(usdOption);

        expect(localStorage.getItem('amc-preferred-currency')).toBe('USD');
    });

    it('shows loading indicator when loading prop is true', () => {
        render(<CurrencySelector value="PLN" onChange={mockOnChange} loading />);

        const loader = document.querySelector('.animate-spin');
        expect(loader).toBeInTheDocument();
    });

    it('disables interaction when disabled prop is true', () => {
        render(<CurrencySelector value="PLN" onChange={mockOnChange} disabled />);

        const button = screen.getByRole('button', { name: /select currency/i });
        expect(button).toBeDisabled();
    });

    it('closes dropdown on Escape key', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} />);

        const button = screen.getByRole('button', { name: /select currency/i });
        await user.click(button);

        expect(screen.getByText('Polish Złoty')).toBeInTheDocument();

        await user.keyboard('{Escape}');

        expect(screen.queryByText('Polish Złoty')).not.toBeInTheDocument();
    });

    it('shows region information for each currency', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} />);

        const button = screen.getByRole('button', { name: /select currency/i });
        await user.click(button);

        expect(screen.getByText('Poland')).toBeInTheDocument();
        expect(screen.getByText('Eurozone')).toBeInTheDocument();
        expect(screen.getByText('United States')).toBeInTheDocument();
    });

    it('displays currency symbol in button', () => {
        render(<CurrencySelector value="EUR" onChange={mockOnChange} />);

        // Should show EUR with (€) symbol
        expect(screen.getByText(/\(€\)/)).toBeInTheDocument();
    });
});
