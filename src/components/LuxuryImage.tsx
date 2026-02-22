/* eslint-disable @next/next/no-img-element */
import { forwardRef } from 'react';
import { useLuxuryPhotoFilter } from '@/hooks/useVisualStyles';

interface LuxuryImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
    disableFilter?: boolean;
}

/**
 * LuxuryImage - Image component with automatic luxury photo filter
 * Applies the configured brightness, saturation, sepia, and contrast filters
 *
 * Usage:
 * <LuxuryImage src="/path/to/image.jpg" alt="Description" />
 * <LuxuryImage src="/path/to/image.jpg" alt="Description" disableFilter />
 */
const LuxuryImage = forwardRef<HTMLImageElement, LuxuryImageProps>(
    ({ disableFilter = false, style, className, ...props }, ref) => {
        const { filterStyle, enabled } = useLuxuryPhotoFilter();

        const combinedStyle = {
            ...style,
            ...(enabled && !disableFilter ? filterStyle : {}),
        };

        return <img ref={ref} className={className} style={combinedStyle} {...props} />;
    }
);

LuxuryImage.displayName = 'LuxuryImage';

export default LuxuryImage;

/**
 * Canvas-based luxury filter for more advanced processing
 * This can be used for server-side rendering or when CSS filters aren't sufficient
 */
export function applyLuxuryFilterToCanvas(
    canvas: HTMLCanvasElement,
    config: {
        brightness: number;
        saturation: number;
        sepia: number;
        contrast: number;
    }
) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
        let r = data[i];
        let g = data[i + 1];
        let b = data[i + 2];

        // Apply brightness
        r *= config.brightness;
        g *= config.brightness;
        b *= config.brightness;

        // Apply contrast
        const factor =
            (259 * (config.contrast * 255 + 255)) / (255 * (259 - config.contrast * 255));
        r = factor * (r - 128) + 128;
        g = factor * (g - 128) + 128;
        b = factor * (b - 128) + 128;

        // Apply saturation
        const gray = 0.2989 * r + 0.587 * g + 0.114 * b;
        r = gray + config.saturation * (r - gray);
        g = gray + config.saturation * (g - gray);
        b = gray + config.saturation * (b - gray);

        // Apply sepia
        const tr = 0.393 * r + 0.769 * g + 0.189 * b;
        const tg = 0.349 * r + 0.686 * g + 0.168 * b;
        const tb = 0.272 * r + 0.534 * g + 0.131 * b;
        r = r + config.sepia * (tr - r);
        g = g + config.sepia * (tg - g);
        b = b + config.sepia * (tb - b);

        // Clamp values
        data[i] = Math.max(0, Math.min(255, r));
        data[i + 1] = Math.max(0, Math.min(255, g));
        data[i + 2] = Math.max(0, Math.min(255, b));
    }

    ctx.putImageData(imageData, 0, 0);
}
