import './BottomNavigation.css';
export type Destination = 'home' | 'learn' | 'drills' | 'history';
export type AppLocale = 'en'|'de'|'nl';
export type BottomNavigationProps = { view?: string; disabled?: boolean; onNavigate?: (view: Destination) => void; hrefs?:Record<Destination,string>;labels?:Partial<Record<Destination,string>>;navigationLabel?:string;locale?:AppLocale;languageLabel?:string;languageOptions?:Record<AppLocale,string>;languageLinks?:Record<AppLocale,string>;onLocaleChange?:(locale:AppLocale)=>void };
const items = [
  { view: 'home', title: 'Home', shape: <path d="m3 11 9-8 9 8v10h-6v-7H9v7H3z" /> },
  { view: 'learn', title: 'Learn', shape: <path d="M3 10v4m4-7v10m5-13v16m5-13v10m4-7v4" /> },
  { view: 'drills', title: 'Drills', shape: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 1v4m0 14v4M1 12h4m14 0h4" /></> },
  { view: 'history', title: 'History', shape: <path d="M4 14h3v7H4zm7-6h3v13h-3zm7-5h3v18h-3z" /> },
] satisfies { view: Destination; title: string; shape: React.ReactNode }[];

function NavigationItem({item,selected,label,href,onNavigate,disabled}:{item:typeof items[number];selected:string;label:string;href?:string;onNavigate?:BottomNavigationProps['onNavigate'];disabled:boolean}) {
  const content=<><span className="nav-glyph"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{item.shape}</svg></span>{label}</>;
  return href
    ? <a className={`tab${item.view===selected?' active':''}`} href={href} aria-current={item.view===selected?'page':undefined}>{content}</a>
    : <button className={`tab${item.view===selected?' active':''}`} data-view={item.view} aria-current={item.view===selected?'page':undefined} type="button" disabled={disabled} onClick={()=>onNavigate?.(item.view)}>{content}</button>;
}

export function BottomNavigationContent({ view = 'home', disabled = false, onNavigate, hrefs,labels,locale,languageLabel='Language',languageOptions={en:'English',de:'Deutsch',nl:'Nederlands'},languageLinks,onLocaleChange }: BottomNavigationProps) {
  const selected = ['session', 'practice', 'practiceGuide'].includes(view) ? 'drills' : view;
  return <>
    {items.map(item=><NavigationItem key={item.view} item={item} selected={selected} label={labels?.[item.view]??item.title} href={hrefs?.[item.view]} onNavigate={onNavigate} disabled={disabled}/>) }
    {locale&&languageLinks?<details className="tab tab-language tab-language-menu" data-locale={locale}>
      <summary aria-label={`${languageLabel}: ${languageOptions[locale]}`}>
        <span className="nav-glyph"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg></span>
        <span className="language-code" aria-hidden="true">{locale.toUpperCase()}</span>
      </summary>
      <div className="language-menu" role="group" aria-label={languageLabel}>
        {(['en','de','nl'] as const).map(language=><a key={language} href={languageLinks[language]} lang={language} aria-current={language===locale?'page':undefined}>{languageOptions[language]}</a>)}
      </div>
    </details>:locale&&<label className="tab tab-language" data-locale={locale}>
      <span className="nav-glyph"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg></span>
      <span className="language-code" aria-hidden="true">{locale.toUpperCase()}</span>
      <select id="languageSwitcher" className="language-select" aria-label={languageLabel} value={locale} disabled={disabled} onChange={event=>onLocaleChange?.(event.currentTarget.value as AppLocale)}>
        <option value="en">{languageOptions.en}</option><option value="de">{languageOptions.de}</option><option value="nl">{languageOptions.nl}</option>
      </select>
    </label>}
  </>;
}

export function BottomNavigation(props: BottomNavigationProps) {
  return <nav className={`tabs${props.locale?' tabs-with-language':''}`} aria-label={props.navigationLabel??'Main navigation'}><BottomNavigationContent {...props} /></nav>;
}
