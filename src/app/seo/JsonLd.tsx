import type { StructuredData } from './structuredData';

type JsonLdProps = {
  data: StructuredData;
};

/**
 * Structured data for search engines, in the initial HTML. `<` is escaped so
 * that no stored string can close the script element.
 */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
