export type AppPage = 'landing' | 'designs' | 'studio';
export type DesignFilter = 'all' | 'featured' | 'saved' | '3bhk' | '4bhk' | '5bhk' | 'villas';

export interface ParsedRoute {
  page: AppPage;
  designId: string | null;
  filter?: DesignFilter;
  canonicalPath?: string;
}

export function parseRoute(pathname: string): ParsedRoute {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  const parts = clean.split('/').filter(Boolean).map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });

  if (parts.length === 0 || parts[0].toLowerCase() === 'home') {
    return { page: 'landing', designId: null, canonicalPath: '/' };
  }

  const head = parts[0].toLowerCase();

  if (head === 'featured') {
    return { page: 'designs', designId: null, filter: 'featured', canonicalPath: '/featured' };
  }

  if (head === 'designs' || head === 'design') {
    const designId = parts[1] || null;
    return {
      page: 'designs',
      designId,
      canonicalPath: designId ? `/designs/${encodeURIComponent(designId)}` : '/designs',
    };
  }

  if (head === 'studio' || head === 'sudio') {
    const designId = parts[1] || null;
    return {
      page: 'studio',
      designId,
      canonicalPath: designId ? `/studio/${encodeURIComponent(designId)}` : '/studio',
    };
  }

  return { page: 'landing', designId: null, canonicalPath: '/' };
}
