import { useEffect, useState } from 'react';
import { fetchMediaAssetDataUrl } from '../lib/siteRepository';

function isSafeImageSrc(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('https://') || (url.startsWith('/') && !url.startsWith('//'));
}

export function useResolvedImage(assetId?: string, imageUrl?: string): string | null {
  const [src, setSrc] = useState<string | null>(() => {
    if (isSafeImageSrc(imageUrl)) return imageUrl || null;
    return null;
  });

  useEffect(() => {
    let cancelled = false;
    if (assetId) {
      fetchMediaAssetDataUrl(assetId).then((dataUrl) => {
        if (cancelled) return;
        if (dataUrl) setSrc(dataUrl);
        else if (isSafeImageSrc(imageUrl)) setSrc(imageUrl || null);
        else setSrc(null);
      });
    } else if (isSafeImageSrc(imageUrl)) {
      setSrc(imageUrl || null);
    } else {
      setSrc(null);
    }
    return () => {
      cancelled = true;
    };
  }, [assetId, imageUrl]);

  return src;
}
