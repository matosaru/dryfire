import {createContext,createElement,useContext,useSyncExternalStore,type ReactNode} from 'react';
import {currentCatalog,currentLocale,subscribeLocale,translateWithLocale,type AppLocale,type Catalog,type MessageParameters} from './runtime.ts';

const LocalizationContext=createContext<{locale:AppLocale;catalog:Catalog}|null>(null);

export function useLocaleMessages(namespace:string){
 // The catalog can finish loading while the locale remains "en". Subscribe to
 // its identity so roots mounted during startup rerender when copy arrives.
 const loadedCatalog=useSyncExternalStore(subscribeLocale,currentCatalog,currentCatalog);
 const supplied=useContext(LocalizationContext);
 const selected=supplied?.locale??currentLocale();
 return {locale:selected,t:(key:string,parameters:MessageParameters={})=>translateWithLocale(supplied?.catalog??loadedCatalog,selected,namespace,key,parameters)};
}

export function LocalizationProvider({value,children}:{value:{locale:AppLocale;catalog:Catalog};children:ReactNode}){
 return createElement(LocalizationContext.Provider,{value},children);
}
