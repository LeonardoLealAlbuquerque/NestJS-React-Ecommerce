import React from "react";
import type { ILightboxContext } from "../interfaces/ILightBoxContext";

const LightboxContext = React.createContext<ILightboxContext>({
  isLbShowing: false,
  onChange: () => {}
});

export default LightboxContext;