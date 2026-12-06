import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SEOHeadProps {
  title: string;
  description: string;
  path?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | null;
}

export function SEOHead({
  title,
  description,
  path,
  ogImage,
  ogType = 'website',
  noindex = false,
  jsonLd = null,
}: SEOHeadProps) {
  const location = useLocation();
  const currentPath = path || location.pathname;
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    document.title = title;
    const canonicalUrl = `https://amatec.ao${currentPath === '/' ? '' : currentPath}`;

    const setOrCreateMeta = (attrName: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attrName}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setOrCreateMeta('name', 'description', description);
    setOrCreateMeta('property', 'og:title', title);
    setOrCreateMeta('property', 'og:description', description);
    setOrCreateMeta('property', 'og:url', canonicalUrl);
    setOrCreateMeta('property', 'og:type', ogType);

    if (ogImage) {
      const fullImg = ogImage.startsWith('https://')
        ? ogImage
        : ogImage.startsWith('/')
          ? `https://amatec.ao${ogImage}`
          : '';
      if (fullImg) {
        setOrCreateMeta('property', 'og:image', fullImg);
        setOrCreateMeta('name', 'twitter:image', fullImg);
      }
    }

    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (noindex) {
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.setAttribute('name', 'robots');
        document.head.appendChild(robotsMeta);
      }
      robotsMeta.setAttribute('content', 'noindex, nofollow');
    } else if (robotsMeta) {
      robotsMeta.remove();
    }

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    const existingScript = document.querySelector('script[data-seo-jsonld="dynamic"]');
    if (existingScript) {
      existingScript.remove();
    }
    if (serializedJsonLd) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo-jsonld', 'dynamic');
      script.textContent = serializedJsonLd;
      document.head.appendChild(script);
    }

    return () => {
      const activeScript = document.querySelector('script[data-seo-jsonld="dynamic"]');
      if (activeScript) activeScript.remove();
    };
  }, [title, description, currentPath, ogImage, ogType, noindex, serializedJsonLd]);

  return null;
}
