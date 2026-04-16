import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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

vi.mock('@/hooks/useExchangeRates', () => ({
    useExchangeRates: () => ({
        rates: {
            rates: [
                { code: 'PLN', currency: 'Polish Złoty', mid: 1, multiplier: 1 },
                { code: 'EUR', currency: 'Euro', mid: 4.35, multiplier: 0.2299 },
                { code: 'USD', currency: 'US Dollar', mid: 4.05, multiplier: 0.2469 },
            ],
        },
        isLoading: false,
        isError: false,
        error: null,
        isFetching: false,
        isRetrying: false,
        refresh: vi.fn(),
        isStale: false,
    }),
    getCurrencyOption: (rate: {
        code: string;
        currency: string;
        mid: number;
        multiplier: number;
    }) => {
        const symbolMap: Record<string, string> = { PLN: 'zł', EUR: '€', USD: '$' };
        const regionMap: Record<string, string> = {
            PLN: 'Poland',
            EUR: 'Eurozone',
            USD: 'United States',
        };
        const flagMap: Record<string, string> = { PLN: '🇵🇱', EUR: '🇪🇺', USD: '🇺🇸' };

        return {
            code: rate.code,
            label: rate.currency,
            symbol: symbolMap[rate.code] ?? rate.code,
            region: regionMap[rate.code] ?? 'Unknown',
            flag: flagMap[rate.code] ?? '🏳️',
        };
    },
}));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => {
            const translations: Record<string, string> = {
                'pricing.searchCurrency': 'Search currency...',
                'pricing.noCurrencies': 'No currencies found',
                'pricing.currencyAriaLabel': 'Display currency',
                'pricing.quickSelect': 'Quick select',
                'pricing.currenciesAvailable': 'currencies',
                'pricing.ratesFrom': 'Rates: NBP',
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

        const button = screen.getByRole('button', { name: /display currency/i });
        await user.click(button);

        expect(screen.getByText('Polish Złoty')).toBeInTheDocument();
        expect(screen.getByText('Euro')).toBeInTheDocument();
        expect(screen.getByText('US Dollar')).toBeInTheDocument();
    });

    it('filters currencies based on search query', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} searchable />);

        const button = screen.getByRole('button', { name: /display currency/i });
        await user.click(button);

        const searchInput = screen.getByPlaceholderText('Search currency...');
        await user.type(searchInput, 'dollar');

        expect(screen.getByText('US Dollar')).toBeInTheDocument();
        expect(screen.queryByText('Euro')).not.toBeInTheDocument();
    });

    it('calls onChange when currency is selected', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} />);

        const button = screen.getByRole('button', { name: /display currency/i });
        await user.click(button);

        const euroOption = screen.getByText('Euro');
        await user.click(euroOption);

        expect(mockOnChange).toHaveBeenCalledWith('EUR');
    });

    it('persists selection to localStorage', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} />);

        const button = screen.getByRole('button', { name: /display currency/i });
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

        const button = screen.getByRole('button', { name: /display currency/i });
        expect(button).toBeDisabled();
    });

    it('closes dropdown on Escape key', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} />);

        const button = screen.getByRole('button', { name: /display currency/i });
        await user.click(button);

        expect(button).toHaveAttribute('aria-expanded', 'true');

        const searchInput = screen.getByPlaceholderText('Search currency...');
        fireEvent.keyDown(searchInput, { key: 'Escape' });

        expect(button).toHaveAttribute('aria-expanded', 'false');
    });

    it('shows localized currency labels for each currency', async () => {
        const user = userEvent.setup();
        render(<CurrencySelector value="PLN" onChange={mockOnChange} />);

        const button = screen.getByRole('button', { name: /display currency/i });
        await user.click(button);

        expect(screen.getByText('Polish Złoty')).toBeInTheDocument();
        expect(screen.getByText('Euro')).toBeInTheDocument();
        expect(screen.getByText('US Dollar')).toBeInTheDocument();
    });

    it('displays currency symbol in button', () => {
        render(<CurrencySelector value="EUR" onChange={mockOnChange} />);

        // Should show EUR with (€) symbol
        expect(screen.getByText(/\(€\)/)).toBeInTheDocument();
    });
});
