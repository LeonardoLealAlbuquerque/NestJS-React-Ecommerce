import Nav from "../Nav/Nav";
import "./header.module.css";

function Header() {
  return (
      <header className={`container header`}>
        <Nav />
      </header>
  );
}

export default Header;
