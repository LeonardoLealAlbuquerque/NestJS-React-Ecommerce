import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/authContext";
import s from "./footer.module.css";

function Footer() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate("/signin", { replace: true });
  };

  return (
    <footer className={s.footer}>
      <div className={`container ${s.grid}`}>
        <section>
          <h2 className={s.heading}>Loja</h2>
          <ul className={`noList ${s.links}`}>
            <li>
              <Link to="/home">Início</Link>
            </li>
            <li>
              <Link to="/checkout">Checkout</Link>
            </li>
          </ul>
        </section>
        <section>
          <h2 className={s.heading}>Conta</h2>
          <ul className={`noList ${s.links}`}>
            <li>
              <Link to="/user">Perfil</Link>
            </li>
            <li>
              <button className={`${s.linkButton} noBtn`} type="button" onClick={onLogout}>
                Sair
              </button>
            </li>
          </ul>
        </section>
        <section>
          <h2 className={s.heading}>Ajuda</h2>
          <ul className={`noList ${s.links}`}>
            <li>Trocas em até 7 dias após o recebimento</li>
            <li>Prazo de envio informado no checkout</li>
            <li>
              <a href="mailto:contato@ecommerceproject.local">Contato</a>
            </li>
          </ul>
        </section>
        <section>
          <h2 className={s.heading}>Confiança</h2>
          <ul className={`noList ${s.links}`}>
            <li>Estoque conferido no servidor</li>
            <li>Pedido protegido contra duplicidade</li>
            <li>Preço calculado no backend</li>
          </ul>
        </section>
      </div>
      <p className={s.copy}>© 2026 EcommerceProject. Todos os direitos reservados.</p>
    </footer>
  );
}

export default Footer;
