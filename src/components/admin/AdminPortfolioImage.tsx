import React, { useState, useEffect } from 'react';
import { auth } from '../../lib/firebase';

interface AdminPortfolioImageProps {
  src: string;
  alt: string;
  className?: string;
  onErrorFallback?: () => void;
}

const isPortfolioImageProxyUrl = (url: string): boolean => {
  if (!url) return false;
  return url.startsWith('/api/portfolio/image') || url.includes('/api/portfolio/image?');
};

const isPrivateFirebaseStorageUrl = (url: string): boolean => {
  if (!url) return false;
  return (
    url.startsWith('https://firebasestorage.googleapis.com/') &&
    !url.includes('token=')
  );
};

const requiresAuthenticatedFetch = (url: string): boolean =>
  isPortfolioImageProxyUrl(url) || isPrivateFirebaseStorageUrl(url);

/**
 * Renders portfolio images inside the admin UI.
 * Fetches `/api/portfolio/image` (and legacy private Firebase Storage URLs)
 * with the authenticated admin's Firebase ID Token so admins can preview private/deleted images.
 */
export const AdminPortfolioImage: React.FC<AdminPortfolioImageProps> = ({
  src,
  alt,
  className,
  onErrorFallback,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    requiresAuthenticatedFetch(src) ? '' : src
  );
  const [hasError, setHasError] = useState<boolean>(false);

  useEffect(() => {
    setHasError(false);

    if (!src) {
      setResolvedSrc('');
      return;
    }

    if (!requiresAuthenticatedFetch(src)) {
      setResolvedSrc(src);
      return;
    }

    let cancelled = false;
    let objectUrl = '';

    const loadAuthenticatedImage = async () => {
      try {
        const token = await auth?.currentUser?.getIdToken();
        if (!token) {
          throw new Error('Missing admin auth token');
        }

        const isProxy = isPortfolioImageProxyUrl(src);
        const res = await fetch(src, {
          credentials: isProxy ? 'same-origin' : 'omit',
          headers: {
            Authorization: isProxy ? `Bearer ${token}` : `Firebase ${token}`,
          },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const blob = await res.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) {
          setResolvedSrc(objectUrl);
        }
      } catch {
        if (!cancelled) {
          setHasError(true);
          onErrorFallback?.();
        }
      }
    };

    loadAuthenticatedImage();

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src]);

  if (hasError || !resolvedSrc) {
    return null;
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      onError={() => {
        setHasError(true);
        onErrorFallback?.();
      }}
    />
  );
};
