import type { ReactNode } from "react";
import { createPortal } from "react-dom";


import s from "./Modal.module.css";
import CloseIcon from "../../icons/closeIcon";

function Overlay() {
  return <div className={`${s.overlay}`}></div>;
}

type OverlayContentProps = {
  children: ReactNode;
  mob: boolean;
  onDismiss: () => void;
};

type ModalProps = {
  children: ReactNode;
  isMob?: boolean;
  onDismiss: () => void;
};

function OverlayContent({ children, mob, onDismiss }: OverlayContentProps) {
  return (
    <>
      <Overlay />
      <div className={`${s.overlayContent} ${mob ? s.mob : ""}`}>
        <span
          className={s.dismiss}
          onClick={onDismiss}
          typeof={`button`}
        >
          <CloseIcon fill={mob ? `rgb(104, 112, 125)` : `#fff`} />
        </span>
        {children}
      </div>
    </>
  );
}

export default function Modal({ children, isMob = false, onDismiss }: ModalProps) {
  const overlay = document.querySelector("#overlay");
  if (!overlay) return null;

  return createPortal(
    <OverlayContent
      mob={isMob}
      onDismiss={onDismiss}
    >
      {children}
    </OverlayContent>,
    overlay
  );
}