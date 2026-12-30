import React, { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useMotionTemplate, useReducedMotion } from 'motion/react';

/**
 * AmbientDustCanvas
 * Subtle, depth-layered flying dust particles drifting across the hero canvas
 * with smooth cursor-reactive displacement and parallax. Zero React re-renders per frame.
 */
export const AmbientDustCanvas = ({ containerRef, particleCount = 58 }) => {
    const canvasRef = useRef(null);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef?.current;
        if (!canvas || !container) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let width = 0;
        let height = 0;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);
        let animationFrameId = null;

        const pointer = { x: -9999, y: -9999, active: false };
        const smoothedOffset = { x: 0, y: 0 };

        const createParticle = (initial = false) => {
            const isGold = Math.random() < 0.34;
            const depth = 0.35 + Math.random() * 0.95; // 0.35 (far) to 1.3 (near)
            return {
                x: Math.random() * Math.max(width, 1),
                y: initial ? Math.random() * Math.max(height, 1) : height + Math.random() * 24,
                radius: (0.7 + Math.random() * 1.9) * depth,
                vx: (Math.random() - 0.5) * 0.22 * depth,
                vy: -(0.14 + Math.random() * 0.32) * depth,
                driftSeed: Math.random() * Math.PI * 2,
                driftSpeed: 0.004 + Math.random() * 0.008,
                baseAlpha: isGold ? 0.22 + Math.random() * 0.36 : 0.14 + Math.random() * 0.26,
                twinkleSeed: Math.random() * Math.PI * 2,
                twinkleSpeed: 0.012 + Math.random() * 0.02,
                color: isGold ? '251, 191, 36' : '186, 214, 250',
                depth,
            };
        };

        let particles = [];

        const resize = () => {
            const rect = container.getBoundingClientRect();
            width = rect.width;
            height = rect.height;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.max(1, Math.floor(width * dpr));
            canvas.height = Math.max(1, Math.floor(height * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const targetCount = width < 640 ? Math.floor(particleCount * 0.55) : particleCount;
            if (particles.length === 0) {
                particles = Array.from({ length: targetCount }, () => createParticle(true));
            } else if (particles.length < targetCount) {
                while (particles.length < targetCount) particles.push(createParticle(true));
            } else if (particles.length > targetCount) {
                particles = particles.slice(0, targetCount);
            }
        };

        resize();

        const onPointerMove = (e) => {
            const rect = container.getBoundingClientRect();
            pointer.x = e.clientX - rect.left;
            pointer.y = e.clientY - rect.top;
            pointer.active = true;
        };

        const onPointerLeave = () => {
            pointer.active = false;
        };

        container.addEventListener('pointermove', onPointerMove, { passive: true });
        container.addEventListener('pointerleave', onPointerLeave, { passive: true });

        let resizeObserver = null;
        if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(resize);
            resizeObserver.observe(container);
        } else {
            window.addEventListener('resize', resize, { passive: true });
        }

        let frame = 0;

        const drawStatic = () => {
            ctx.clearRect(0, 0, width, height);
            for (const p of particles) {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${p.color}, ${p.baseAlpha * 0.8})`;
                ctx.fill();
            }
        };

        const tick = () => {
            frame += 1;
            ctx.clearRect(0, 0, width, height);

            const targetPx = pointer.active && width > 0 ? (pointer.x / width - 0.5) * 18 : 0;
            const targetPy = pointer.active && height > 0 ? (pointer.y / height - 0.5) * 14 : 0;
            smoothedOffset.x += (targetPx - smoothedOffset.x) * 0.04;
            smoothedOffset.y += (targetPy - smoothedOffset.y) * 0.04;

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];

                // Natural drifting motion
                p.x += p.vx + Math.sin(frame * p.driftSpeed + p.driftSeed) * 0.14;
                p.y += p.vy;

                // Subtle cursor repulsion breeze around the mouse
                if (pointer.active) {
                    const dx = p.x - pointer.x;
                    const dy = p.y - pointer.y;
                    const distSq = dx * dx + dy * dy;
                    const influenceRadius = 130;
                    if (distSq < influenceRadius * influenceRadius && distSq > 1) {
                        const dist = Math.sqrt(distSq);
                        const force = (1 - dist / influenceRadius) * 0.9 * p.depth;
                        p.x += (dx / dist) * force;
                        p.y += (dy / dist) * force;
                    }
                }

                // Wrap around cleanly
                if (p.y < -20 || p.x < -30 || p.x > width + 30) {
                    particles[i] = createParticle(false);
                    continue;
                }

                const drawX = p.x + smoothedOffset.x * (p.depth - 0.65);
                const drawY = p.y + smoothedOffset.y * (p.depth - 0.65);
                const twinkle = 0.68 + 0.32 * Math.sin(frame * p.twinkleSpeed + p.twinkleSeed);
                const alpha = Math.min(0.85, p.baseAlpha * twinkle);

                // Soft outer halo for near dust motes
                if (p.radius > 1.55) {
                    ctx.beginPath();
                    ctx.arc(drawX, drawY, p.radius * 2.4, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(${p.color}, ${alpha * 0.22})`;
                    ctx.fill();
                }

                // Core dust speck
                ctx.beginPath();
                ctx.arc(drawX, drawY, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${p.color}, ${alpha})`;
                ctx.fill();

                // Delicate connecting glint when very close to cursor
                if (pointer.active) {
                    const cdx = drawX - pointer.x;
                    const cdy = drawY - pointer.y;
                    const cDist = Math.hypot(cdx, cdy);
                    if (cDist < 105) {
                        ctx.beginPath();
                        ctx.moveTo(drawX, drawY);
                        ctx.lineTo(pointer.x, pointer.y);
                        ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - cDist / 105) * 0.14})`;
                        ctx.lineWidth = 0.6;
                        ctx.stroke();
                    }
                }
            }

            animationFrameId = requestAnimationFrame(tick);
        };

        if (shouldReduceMotion) {
            drawStatic();
        } else {
            animationFrameId = requestAnimationFrame(tick);
        }

        return () => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            container.removeEventListener('pointermove', onPointerMove);
            container.removeEventListener('pointerleave', onPointerLeave);
            if (resizeObserver) {
                resizeObserver.disconnect();
            } else {
                window.removeEventListener('resize', resize);
            }
        };
    }, [containerRef, particleCount, shouldReduceMotion]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none z-[2]"
        />
    );
};

/**
 * CursorSpotlightGlow
 * Motion spring-tracked ambient spotlight that gently illuminates the hero surface
 * following the user's cursor with zero React re-renders.
 */
export const CursorSpotlightGlow = ({ containerRef }) => {
    const mouseX = useMotionValue(-400);
    const mouseY = useMotionValue(-400);
    const opacity = useMotionValue(0);
    const shouldReduceMotion = useReducedMotion();

    const springX = useSpring(mouseX, { stiffness: 120, damping: 24, mass: 0.4 });
    const springY = useSpring(mouseY, { stiffness: 120, damping: 24, mass: 0.4 });
    const smoothOpacity = useSpring(opacity, { stiffness: 160, damping: 30 });

    const background = useMotionTemplate`radial-gradient(520px circle at ${springX}px ${springY}px, rgba(245, 158, 11, 0.13), rgba(56, 189, 248, 0.06) 40%, transparent 72%)`;

    useEffect(() => {
        const container = containerRef?.current;
        if (!container || shouldReduceMotion) return;

        const onMove = (e) => {
            const rect = container.getBoundingClientRect();
            mouseX.set(e.clientX - rect.left);
            mouseY.set(e.clientY - rect.top);
            opacity.set(1);
        };

        const onLeave = () => opacity.set(0);

        container.addEventListener('pointermove', onMove, { passive: true });
        container.addEventListener('pointerleave', onLeave, { passive: true });

        return () => {
            container.removeEventListener('pointermove', onMove);
            container.removeEventListener('pointerleave', onLeave);
        };
    }, [containerRef, mouseX, mouseY, opacity, shouldReduceMotion]);

    if (shouldReduceMotion) return null;

    return (
        <motion.div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none z-[1]"
            style={{ background, opacity: smoothOpacity }}
        />
    );
};

/**
 * ParallaxTiltCard
 * Subtle, weighted spring-physics perspective container for the hero prospectus panel.
 */
export const ParallaxTiltCard = ({ children, className = '' }) => {
    const ref = useRef(null);
    const shouldReduceMotion = useReducedMotion();

    const rotateX = useMotionValue(0);
    const rotateY = useMotionValue(0);
    const sheenX = useMotionValue(50);
    const sheenY = useMotionValue(50);

    const smoothRotateX = useSpring(rotateX, { stiffness: 180, damping: 24 });
    const smoothRotateY = useSpring(rotateY, { stiffness: 180, damping: 24 });
    const sheenBg = useMotionTemplate`radial-gradient(360px circle at ${sheenX}% ${sheenY}%, rgba(251, 191, 36, 0.10), transparent 60%)`;

    const handleMouseMove = (e) => {
        if (shouldReduceMotion || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        rotateX.set((0.5 - py) * 5.5);
        rotateY.set((px - 0.5) * 6.5);
        sheenX.set(px * 100);
        sheenY.set(py * 100);
    };

    const handleMouseLeave = () => {
        rotateX.set(0);
        rotateY.set(0);
        sheenX.set(50);
        sheenY.set(50);
    };

    return (
        <div style={{ perspective: '1100px' }} className={className}>
            <motion.div
                ref={ref}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                style={
                    shouldReduceMotion
                        ? undefined
                        : {
                              rotateX: smoothRotateX,
                              rotateY: smoothRotateY,
                              transformStyle: 'preserve-3d',
                          }
                }
                className="relative"
            >
                {children}
                {!shouldReduceMotion && (
                    <motion.div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-xl"
                        style={{ background: sheenBg }}
                    />
                )}
            </motion.div>
        </div>
    );
};
