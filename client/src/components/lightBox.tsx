import { useEffect } from "react";

import useMyContext from "../hooks/useMyContext";
import LightboxContext from "../context/lightbox-context";
import ProductDisplay from "./productDisplay";
import Modal from "./UI/Modal";

export default function LightBox({ images }: { images?: string[] }) {
  const { isLbShowing, onChange } = useMyContext(LightboxContext);

  const dismissModalHandler = () => {
    onChange(false);
  };

  useEffect(() => {
    function handleScroll() {
      if (isLbShowing) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "auto";
      }
    }

    handleScroll();

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isLbShowing]);

  return (
    <Modal onDismiss={dismissModalHandler}>
      <ProductDisplay lb="true" images={images} />
    </Modal>
  );
}
