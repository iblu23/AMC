import type { ImgHTMLAttributes } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SmartImage } from '@/components/images/SmartImage';

vi.mock('next/image', () => ({
    default: ({
        alt,
        src,
        ...props
    }: ImgHTMLAttributes<HTMLImageElement> & Record<string, unknown>) => {
        const {
            fill: _fill,
            blurDataURL: _blurDataURL,
            placeholder: _placeholder,
            ...imgProps
        } = props;

        // eslint-disable-next-line @next/next/no-img-element
        return <img alt={alt} src={typeof src === 'string' ? src : ''} {...imgProps} />;
    },
}));

describe('SmartImage', () => {
    it('adds full-size wrapper classes for fill images', () => {
        const { container } = render(
            <div className="relative h-12 w-12">
                <SmartImage src="/images/logo/logo.webp" alt="Doctor portrait" fill sizes="48px" />
            </div>
        );

        const image = screen.getByAltText('Doctor portrait');
        const wrapper = image.parentElement;

        expect(wrapper).not.toBeNull();
        expect(wrapper?.className).toContain('relative');
        expect(wrapper?.className).toContain('overflow-hidden');
        expect(wrapper?.className).toContain('h-full');
        expect(wrapper?.className).toContain('w-full');
        expect(container.querySelector('.h-12.w-12 img')).toBe(image);
    });

    it('does not force full-size classes for non-fill images', () => {
        render(<SmartImage src="/images/logo/logo.webp" alt="Logo" width={120} height={80} />);

        const image = screen.getByAltText('Logo');

        expect(image.parentElement?.className ?? '').not.toContain('h-full');
        expect(image.parentElement?.className ?? '').not.toContain('w-full');
    });
});
