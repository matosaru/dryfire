import './AppShell.css';
import type { ReactNode } from 'react';
import { BrandHeader } from '../BrandHeader/index.ts';
import { InfoFooter } from '../InfoFooter/index.ts';
import { BottomNavigation, type Destination } from '../BottomNavigation/index.ts';
import type {AppLocale} from '../BottomNavigation/BottomNavigation.tsx';
export type ShellDestination = Destination | 'about' | 'contact' | 'settings';
export type AppShellProps = {
  view?: string;
  labels?:{header?:Partial<Record<'home'|'about'|'contact'|'settings'|'information'|'beta',string>>;navigation?:Partial<Record<Destination,string>>;navigationLabel?:string;languageLabel?:string;languageOptions?:Record<'en'|'de'|'nl',string>;footer?:{privacy:string;copyright:string}};
  links?:Record<Destination|'about'|'contact'|'settings',string>;
  locale?:AppLocale;
  languageLinks?:Record<AppLocale,string>;
  onLocaleChange?:(locale:AppLocale)=>void;
  status?: string;
  navigationDisabled?: boolean;
  onNavigate?: (view: ShellDestination) => void;
  footerNotice?: ReactNode;
  safety?: ReactNode;
  context?: ReactNode;
  children?: ReactNode;
};

/** No router, stores or effects. One view/callback source keeps every chrome
 * control coherent; opaque content slots keep page/form ownership explicit. */
export function AppShell({ view, status, navigationDisabled, onNavigate, footerNotice, safety, context, children, links,labels,locale,languageLinks,onLocaleChange }: AppShellProps) {
  return <div className="app-shell">
    <BrandHeader links={links} brandHeading="p" view={view} status={status} labels={labels?.header} onNavigate={onNavigate} />
    {safety}
    <main id="pageContent" className="page-content">{context}{children}</main>
    <InfoFooter notice={footerNotice} messages={labels?.footer} />
    <BottomNavigation hrefs={links} view={view} disabled={navigationDisabled} onNavigate={onNavigate} labels={labels?.navigation} navigationLabel={labels?.navigationLabel} locale={locale} languageLabel={labels?.languageLabel} languageOptions={labels?.languageOptions} languageLinks={languageLinks} onLocaleChange={onLocaleChange} />
  </div>;
}
