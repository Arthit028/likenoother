'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

const photos = [
  '/products/pivot-detail-01.jpg',
  '/products/pivot-detail-02.jpg',
  '/products/pivot-detail-03.jpg',
  '/products/pivot-detail-04.jpg',
  '/products/pivot-detail-05.jpg',
];

export function PhotoCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const timer = window.setInterval(() => setIndex(current => (current + 1) % photos.length), 4000);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion]);

  const move = (direction: number) => setIndex(current => (current + direction + photos.length) % photos.length);

  return <div className="photo-carousel">
    {photos.map((src, photoIndex) => <Image key={src} src={src} alt="Pivot modular lamp components" fill sizes="(max-width: 1050px) 100vw, 60vw" className={photoIndex === index ? 'is-active' : ''} priority={photoIndex === 0} />)}
    <div className="photo-carousel-controls" aria-label="Change product photos">
      <button type="button" onClick={() => move(-1)} aria-label="Previous photo">‹</button>
      <button type="button" onClick={() => move(1)} aria-label="Next photo">›</button>
      <button className="carousel-toggle" type="button" onClick={() => setPaused(current => !current)} disabled={reducedMotion} aria-pressed={paused || reducedMotion} aria-label={reducedMotion ? 'Carousel paused for reduced motion' : paused ? 'Play carousel' : 'Pause carousel'}>{reducedMotion ? 'Paused' : paused ? 'Play' : 'Pause'}</button>
    </div>
  </div>;
}
