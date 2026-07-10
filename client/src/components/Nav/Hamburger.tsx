import { useState } from "react";
import PanelNavMenu from "./PanelNavMenu";

import s from "./Nav.module.css";
import MenuIcon from "../../icons/menuIcon";

export default function Hamburger() {
  const [showPanel, setShowPanel] = useState(false);

  const clickHandler = () => {
    setShowPanel(!showPanel);
  };

  return !showPanel ? (
    <div
      className={`${s.mobMenu}`}
      onClick={clickHandler}
    >
      <MenuIcon />
    </div>
  ) : (
    <PanelNavMenu onClick={clickHandler} />
  );
}
