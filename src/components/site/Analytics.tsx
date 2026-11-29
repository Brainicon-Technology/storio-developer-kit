'use client';

import { useEffect } from 'react';
import { isCmsPreview } from '@/lib/storio-editor/site';

/**
 * The school's analytics, from its settings (dashboard: Settings > SEO / analytics):
 *
 *   settings.google_analytics_id    "G-XXXXXXX"    Google Analytics 4
 *   settings.google_tag_manager_id  "GTM-XXXXXX"   Google Tag Manager
 *   settings.meta_pixel_id          "1234567890"   Meta (Facebook) Pixel  (live API, not typed in SDK 1.1.0)
 *
 * Loaded only on a real school's site: never in Standalone Preview (the server passes no ids) and
 * never inside the Storio editor preview (checked here, in the browser), so editing doesn't count
 * as visits. Each id is checked against its format first: it's put into a script, so a malformed
 * value is ignored rather than run.
 *
 * Page views on client-side navigation: GA4's enhanced measurement and GTM's history trigger
 * count them; Meta Pixel counts history changes too.
 */

const FORMAT = {
  ga: /^G-[A-Z0-9]{4,20}$/,
  gtm: /^GTM-[A-Z0-9]{4,12}$/,
  pixel: /^\d{6,20}$/,
};

export interface AnalyticsIds {
  ga?: string;
  gtm?: string;
  pixel?: string;
}

/** Only ids in their expected format. */
export function validAnalyticsIds(ids: AnalyticsIds): AnalyticsIds {
  return {
    ga: ids.ga && FORMAT.ga.test(ids.ga) ? ids.ga : undefined,
    gtm: ids.gtm && FORMAT.gtm.test(ids.gtm) ? ids.gtm : undefined,
    pixel: ids.pixel && FORMAT.pixel.test(ids.pixel) ? ids.pixel : undefined,
  };
}

function addScript(id: string, src?: string, code?: string) {
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  if (src) script.src = src;
  if (code) script.text = code;
  document.head.appendChild(script);
}

export function Analytics(props: AnalyticsIds) {
  const { ga, gtm, pixel } = validAnalyticsIds(props);

  useEffect(() => {
    if (isCmsPreview()) return; // the Storio editor's preview: no tracking
    if (ga) {
      addScript('storio-ga-lib', `https://www.googletagmanager.com/gtag/js?id=${ga}`);
      addScript('storio-ga', undefined, `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`);
    }
    if (gtm) {
      addScript('storio-gtm', undefined, `window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});`);
      addScript('storio-gtm-lib', `https://www.googletagmanager.com/gtm.js?id=${gtm}`);
    }
    if (pixel) {
      addScript(
        'storio-pixel',
        undefined,
        `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`,
      );
    }
  }, [ga, gtm, pixel]);

  return null;
}
