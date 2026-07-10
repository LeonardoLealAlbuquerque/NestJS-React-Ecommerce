import { useState, type ReactNode } from "react";
import LightboxContext from "./lightbox-context";
import type { ILightboxContext } from "../interfaces/ILightBoxContext";

export default function LightboxProvider({children}:{children: ReactNode}) {
  const [state, setState] = useState<boolean>(false);

  const lightboxContext:ILightboxContext = {
    isLbShowing: state,
    onChange: bool => setState(bool),
  };

  return (
    <LightboxContext.Provider value={lightboxContext}>
      {children}
    </LightboxContext.Provider>
  );
}
