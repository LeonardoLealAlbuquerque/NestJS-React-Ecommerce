import { NavLink } from "react-router-dom";

import { MENU } from "../../helpers/data";

import s from "./Nav.module.css";

type MenuListProps = {
  mob?: boolean;
  onNavigate?: () => void;
};

export default function MenuList({ mob, onNavigate }: MenuListProps) {
  return (
    <ul className={`noList ${mob ? s.mob : ""}`}>
      {MENU.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            className={({ isActive }) => (isActive ? s.navLinkActive : undefined)}
            onClick={onNavigate}
          >
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
