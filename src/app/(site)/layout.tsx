import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { PromotionBar } from '@/components/site/PromotionBar';
import { Analytics } from '@/components/site/Analytics';
import { JsonLd } from '@/components/site/JsonLd';
import { ThemeColors } from '@/components/cms/ThemeColors';
import { loadPromotions } from '@/lib/home';
import { schoolSchema, websiteSchema } from '@/lib/schema';
import { analyticsIds, siteUrl } from '@/lib/seo';
import { loadLayout } from '@/lib/site';
import { themeColorFields, themeText } from '@/lib/theme';
import { resolveTenant } from '@/lib/tenant';

/**
 * Shell of every public page. The (site) folder is a route group: it is not part of the URL.
 * Loads the school's settings, Theme settings and menu in one request (getLayout), plus the
 * promotions, once for the header, footer and colours.
 * Also renders the school's structured data (School + WebSite, src/lib/schema.ts) and its
 * analytics (src/components/site/Analytics.tsx) on every page.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const ctx = await resolveTenant();
  const [{ settings, theme, navigation }, promotions, base, analytics] = await Promise.all([loadLayout(ctx), loadPromotions(ctx), siteUrl(), analyticsIds()]);
  const colors = Object.fromEntries(themeColorFields().map((id) => [id, theme[id]]));

  return (
    <>
      <JsonLd data={[schoolSchema(settings, base), websiteSchema(settings, base)]} />
      <Analytics {...analytics} />
      <ThemeColors colors={colors} />
      <PromotionBar promotion={promotions[0]} dismissLabel={themeText(theme, 'promotion_dismiss_label')} />
      <Navbar settings={settings} theme={theme} />
      <div className="flex-1">{children}</div>
      <Footer settings={settings} theme={theme} quickLinks={navigation} />
    </>
  );
}
