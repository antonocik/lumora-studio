import { useEffect, useState } from 'react';
import { findStockImage } from '../lib/images';

interface StockImageProps {
  query: string;
  seed: number;
  alt?: string;
}

export default function StockImage({ query, seed, alt = '' }: StockImageProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSrc(null);
    setLoaded(false);
    findStockImage(query, seed).then((pick) => {
      if (!cancelled && pick) setSrc(pick.url);
    });
    return () => {
      cancelled = true;
    };
  }, [query, seed]);

  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={loaded ? 'is-loaded' : ''}
      onLoad={() => setLoaded(true)}
      onError={() => setSrc(null)}
    />
  );
}
