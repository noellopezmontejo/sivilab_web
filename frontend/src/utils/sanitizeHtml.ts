import DOMPurify from 'dompurify';

/**
 * Sanitizes HTML strings before rendering via dangerouslySetInnerHTML
 * to prevent stored/reflected XSS attacks.
 */
export function sanitizeHtml(dirty?: string | null): string {
  if (!dirty) return '';
  return DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur']
  });
}
