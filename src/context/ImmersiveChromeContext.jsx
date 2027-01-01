import { createContext, useContext, useState } from 'react';
const ImmersiveChromeContext = createContext({ chromeVisible:true,setChromeVisible:()=>{},chromeMode:'full',setChromeMode:()=>{} });
export function ImmersiveChromeProvider({children}){
 const [chromeVisible,setChromeVisible]=useState(true);
 const [chromeMode,setChromeMode]=useState('full');
 return <ImmersiveChromeContext.Provider value={{chromeVisible,setChromeVisible,chromeMode,setChromeMode}}>{children}</ImmersiveChromeContext.Provider>;
}
export function useImmersiveChrome(){return useContext(ImmersiveChromeContext);}
