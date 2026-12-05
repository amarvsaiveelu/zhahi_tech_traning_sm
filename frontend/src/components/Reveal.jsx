import React, { useRef, useState, useEffect } from 'react';

/**
 * Reveal Component
 * Smooth, hardware-accelerated scroll reveal animation.
 * Triggers dynamically when each section enters the viewport upon scrolling.
 */
export const Reveal = ({
    as: Component = 'div',
    children,
    direction = 'up', // 'up' | 'down' | 'left' | 'right' | 'scale' | 'none'
    delay = 0,
    duration = 650,
    distance = 36,
    className = '',
    style = {},
    rootMargin = '0px 0px -40px 0px',
    ...props
}) => {
    const ref = useRef(null);
    const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const [visible, setVisible] = useState(prefersReducedMotion);

    useEffect(() => {
        if (visible || prefersReducedMotion) return;

        // If IntersectionObserver is not supported, reveal immediately
        if (typeof IntersectionObserver === 'undefined') {
            setVisible(true);
            return;
        }

        const checkInView = () => {
            if (!ref.current) return false;
            const rect = ref.current.getBoundingClientRect();
            const windowHeight = window.innerHeight || document.documentElement.clientHeight;
            // Check if element is currently inside the viewport (with 40px buffer)
            if (rect.top < windowHeight - 40 && rect.bottom > 0) {
                setVisible(true);
                return true;
            }
            return false;
        };

        // Immediate check on mount for elements already in viewport (like Hero)
        const frameId = requestAnimationFrame(() => {
            checkInView();
        });

        let observer = null;
        try {
            observer = new IntersectionObserver(
                ([entry]) => {
                    if (entry.isIntersecting) {
                        setVisible(true);
                        if (ref.current) {
                            observer?.unobserve(ref.current);
                        }
                    }
                },
                {
                    threshold: 0.1,
                    rootMargin: rootMargin
                }
            );

            if (ref.current) {
                observer.observe(ref.current);
            }
        } catch {
            // Fallback if IntersectionObserver creation fails
            setVisible(true);
        }

        // Secondary scroll listener to guarantee trigger on fast scrolling
        const onScroll = () => {
            if (checkInView() && observer && ref.current) {
                observer.unobserve(ref.current);
            }
        };
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
            cancelAnimationFrame(frameId);
            if (observer) observer.disconnect();
            window.removeEventListener('scroll', onScroll);
        };
    }, [visible, prefersReducedMotion, rootMargin]);

    const getTransform = () => {
        if (visible || prefersReducedMotion) return 'translate3d(0, 0, 0) scale(1)';
        switch (direction) {
            case 'left':
                return `translate3d(-${distance}px, 0, 0) scale(1)`;
            case 'right':
                return `translate3d(${distance}px, 0, 0) scale(1)`;
            case 'down':
                return `translate3d(0, -${distance}px, 0) scale(1)`;
            case 'scale':
                return `translate3d(0, ${Math.round(distance * 0.6)}px, 0) scale(0.92)`;
            case 'none':
                return 'translate3d(0, 0, 0) scale(1)';
            case 'up':
            default:
                return `translate3d(0, ${distance}px, 0) scale(1)`;
        }
    };

    return (
        <Component
            ref={ref}
            className={className}
            style={{
                ...style,
                opacity: visible ? 1 : 0,
                transform: getTransform(),
                transition: prefersReducedMotion
                    ? 'none'
                    : `opacity ${duration}ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms, transform ${duration}ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
                willChange: visible ? 'auto' : 'opacity, transform'
            }}
            {...props}
        >
            {children}
        </Component>
    );
};

export default Reveal;
