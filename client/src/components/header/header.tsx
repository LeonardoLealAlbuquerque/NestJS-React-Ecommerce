import Nav from "../Nav/Nav";
import s from "./header.module.css";

function Header() {
  return (
    <header className={s.header}>
      <p className={s.announcement}>
        Pagamento no checkout · Estoque validado na hora da compra
      </p>
      <div className={`container ${s.inner}`}>
        <Nav />
      </div>
    </header>
  );
}

export default Header;
