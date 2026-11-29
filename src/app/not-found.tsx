import Link from 'next/link';
import { SITE_NAME } from './seo/site';
import { SiteShell } from './ui/SiteShell';

export default function NotFound() {
  return (
    <SiteShell brandName={SITE_NAME}>
      <section className="ui-page ui-page--not-found" aria-labelledby="page-title">
        <div className="ui-measure">
          <h1 id="page-title" className="ui-label">404</h1>
          <div className="ui-page__body">
            <p className="ui-page__lede">This page could not be found.</p>
            <Link className="ui-link ui-page__return" href="/">Return to home</Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
