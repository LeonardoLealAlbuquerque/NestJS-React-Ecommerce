import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import image_avatar from "../../assets/image_avatar.png";
import { useAuth } from "../../context/authContext";
import useOnClickOutside from "../../hooks/useOnClickOutside";
import {
  ACCOUNT_UPDATED_EVENT,
  getAvatarUrl,
  getCurrentUser,
} from "../../services/user";

import s from "./Nav.module.css";

type AccountMenuProps = {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
};

export default function AccountMenu({
  open,
  onToggle,
  onClose,
}: AccountMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [avatarUrl, setAvatarUrl] = useState(image_avatar);
  const { logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  useOnClickOutside(ref, onClose, open);

  useEffect(() => {
    let active = true;

    async function refreshAvatar() {
      try {
        const account = await getCurrentUser();
        if (active) {
          setAvatarUrl(getAvatarUrl(account.avatarKey) ?? image_avatar);
        }
      } catch {
        if (active) {
          toast.error("Não foi possível carregar o avatar da conta.");
        }
      }
    }

    const handleAccountUpdate = () => {
      void refreshAvatar();
    };

    void refreshAvatar();
    window.addEventListener(ACCOUNT_UPDATED_EVENT, handleAccountUpdate);

    return () => {
      active = false;
      window.removeEventListener(ACCOUNT_UPDATED_EVENT, handleAccountUpdate);
    };
  }, []);

  const onLogout = () => {
    onClose();
    logout();
    navigate("/signin", { replace: true });
  };

  return (
    <div className={s.account} ref={ref}>
      <button
        type="button"
        className={`${s.profile} noBtn`}
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label="Abrir menu da conta"
      >
        <img
          src={avatarUrl}
          alt=""
          onError={() => setAvatarUrl(image_avatar)}
        />
      </button>
      {open && (
        <div className={s.accountMenu} id="account-menu" role="menu">
          <Link
            className={s.accountMenuItem}
            to="/user"
            role="menuitem"
            onClick={onClose}
          >
            Perfil
          </Link>
          {isAdmin && (
            <Link
              className={s.accountMenuItem}
              to="/admin/products"
              role="menuitem"
              onClick={onClose}
            >
              Administração
            </Link>
          )}
          <button
            className={`${s.accountMenuItem} ${s.accountMenuButton} noBtn`}
            type="button"
            role="menuitem"
            onClick={onLogout}
          >
            Sair
          </button>
        </div>
      )}
    </div>
  );
}
