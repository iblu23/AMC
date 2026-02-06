import { useEffect, useRef, useState, useCallback } from 'react';
import { useGallerySections } from '../hooks/useGallerySections';
import './InfiniteGridHero.css';

interface InfiniteGridHeroProps {
    density?: number;
    speed?: number;
    distance?: number;
}

export default function InfiniteGridHero({ 
    density = 3, 
    speed = 400, 
    distance = 0 
}: InfiniteGridHeroProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isPaused, setIsPaused] = useState(false);
    const [selectedElement, setSelectedElement] = useState<{ element: HTMLDivElement; parent: HTMLDivElement } | null>(null);
    const [currentDistance, setCurrentDistance] = useState(distance);
    const [images, setImages] = useState<string[]>([]);
    const [allGridElements, setAllGridElements] = useState<HTMLDivElement[]>([]);
    const [isReady, setIsReady] = useState(false);
    const intervalRef = useRef<number | null>(null);
    const loadedCountRef = useRef(0);

    const { sections } = useGallerySections();

    useEffect(() => {
        const fetchAllImages = async () => {
            try {
                const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
                const allImages: string[] = [];

                for (const section of sections) {
                    if (section.is_active && section.photo_count > 0) {
                        const res = await fetch(`${API_BASE_URL}/gallery-sections/${section.section_key}/photos`);
                        const data = await res.json();
                        if (data.success && data.data) {
                            const urls = data.data.map((photo: any) => 
                                photo.url.startsWith('/') ? photo.url : `/${photo.url}`
                            );
                            allImages.push(...urls);
                        }
                    }
                }

                if (allImages.length > 0) {
                    setImages(allImages);
                } else {
                    console.warn('No gallery images found, using fallback');
                    setImages([
                        '/images/Gallery/0fb9952b69426281e7a98.jpg',
                        '/images/Gallery/1920b85cf806417bdec25.jpg',
                        '/images/Gallery/1cefb993c068d640bfd95.jpg'
                    ]);
                }
            } catch (error) {
                console.error('Failed to fetch gallery images:', error);
            }
        };

        if (sections.length > 0) {
            fetchAllImages();
        }
    }, [sections]);

    const preloadImages = useCallback((srcArray: string[], callback: () => void) => {
        let loaded = 0;
        srcArray.forEach(src => {
            const img = new Image();
            img.onload = () => {
                loaded++;
                if (loaded === srcArray.length) callback();
            };
            img.onerror = () => {
                loaded++;
                if (loaded === srcArray.length) callback();
            };
            img.src = src;
        });
    }, []);

    const renderWalls = useCallback(() => {
        if (!containerRef.current || images.length === 0) return;

        const directions = ['top', 'right', 'bottom', 'left'];
        const newElements: HTMLDivElement[] = [];

        containerRef.current.style.setProperty('--grid-sz', density.toString());
        containerRef.current.style.setProperty('--rev-dis', currentDistance.toString());

        directions.forEach(dir => {
            const parent = containerRef.current?.querySelector(`.${dir}`) as HTMLDivElement;
            if (!parent) return;
            parent.innerHTML = '';
            const total = density * density;
            for (let i = 1; i <= total; i++) {
                const div = document.createElement('div');
                div.classList.add(`${dir.charAt(0)}${i}`);
                parent.appendChild(div);
                newElements.push(div);
            }
        });

        setAllGridElements(newElements);
        loadedCountRef.current = 0;
        setIsReady(true);
    }, [density, currentDistance, images.length]);

    const startImageInterval = useCallback(() => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        loadedCountRef.current = 0;

        intervalRef.current = window.setInterval(() => {
            if (isPaused) return;
            const unloadedElements = allGridElements.filter(el => !el.classList.contains('loaded'));
            if (unloadedElements.length === 0) {
                if (intervalRef.current) clearInterval(intervalRef.current);
                return;
            }

            const randomElement = unloadedElements[Math.floor(Math.random() * unloadedElements.length)];
            const randomImage = images[Math.floor(Math.random() * images.length)];
            randomElement.style.background = `url('${randomImage}')`;
            randomElement.style.backgroundSize = 'cover';
            randomElement.style.backgroundPosition = 'center';
            randomElement.classList.add('loaded');
            loadedCountRef.current++;

            randomElement.addEventListener('click', () => {
                randomElement.classList.add('selected');
                randomElement.parentElement?.classList.add('selectedPane');
                setSelectedElement({ element: randomElement, parent: randomElement.parentElement as HTMLDivElement });
                setIsPaused(true);
            });
        }, speed);
    }, [isPaused, allGridElements, images, speed]);

    const handleBack = useCallback(() => {
        if (selectedElement) {
            selectedElement.element.classList.remove('selected');
            selectedElement.parent.classList.remove('selectedPane');
            setSelectedElement(null);
        }
        setIsPaused(false);
    }, [selectedElement]);

    const handleToggleDistance = useCallback(() => {
        const newValue = currentDistance === 100 ? 0 : 100;
        const startTime = performance.now();
        const fromValue = currentDistance;
        const duration = 1000;

        const animate = (currentTime: number) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const newDistance = fromValue + (newValue - fromValue) * eased;
            setCurrentDistance(newDistance);
            if (containerRef.current) {
                containerRef.current.style.setProperty('--rev-dis', newDistance.toFixed(2));
            }
            if (progress < 1) requestAnimationFrame(animate);
        };

        requestAnimationFrame(animate);
    }, [currentDistance]);

    useEffect(() => {
        if (images.length > 0 && containerRef.current) {
            preloadImages(images, () => {
                renderWalls();
            });
        }
    }, [images, preloadImages, renderWalls]);

    useEffect(() => {
        if (allGridElements.length > 0 && !isPaused && isReady) {
            startImageInterval();
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [allGridElements, isPaused, startImageInterval, isReady]);

    return (
        <div 
            className="inf-grid-hero-container" 
            ref={containerRef}
            style={{
                '--grid-sz': density,
                '--rev-dis': currentDistance,
                '--theme-clr': '#fff'
            } as React.CSSProperties}
        >
            <div className="top"></div>
            <div className="left"></div>
            <div className="bottom"></div>
            <div className="right"></div>

            <div className="content">
            
                <div className="button" onClick={handleToggleDistance}>
                    {currentDistance === 0 ? 'Reveal Grid' : 'Hide Grid'}
                </div>
            </div>

            <div id="back-btn" onClick={handleBack}>
                Back
            </div>
        </div>
    );
}
