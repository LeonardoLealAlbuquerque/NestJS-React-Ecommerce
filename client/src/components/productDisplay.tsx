import { useState } from "react";
import useMyContext from "../hooks/useMyContext";
import useWindowSize from "../hooks/useWindowSize";
import s from "./Product.module.css";
import ArrowNav from "./UI/ArrowNav";
import ProductThumbnail from "./ProductThumbnail";
import LightboxContext from "../context/lightbox-context";
interface IAddToCartProps {
  lb?: string;
  images?: string[];
}

export default function ProductDisplay(props: IAddToCartProps) {
  const slideCount =
    props.images?.length && props.images.length > 0
      ? props.images.length
      : 0;
  const [selectedItem, setSelectedItem] = useState(1);
  const { isLbShowing, onChange } = useMyContext(LightboxContext);
  const { width } = useWindowSize();
  const lightboxHandler = () => {
    if (width <= 1210 || isLbShowing) return;
    onChange(true);
  };

  const mainSrc =
    props.images ? props.images?.length && props.images.length > 0
      ? props.images[selectedItem - 1]
      : props.images[selectedItem]
      : undefined;

  return (
    <div className={`${s.productDisplayWrapper} ${props?.lb && s.lbx}`}>
      <div className={`${s.productMain}`} onClick={lightboxHandler}>
        <img src={mainSrc} alt={`Imagem ${selectedItem} do produto`} />
      </div>
      {props.images ? props.images.length > 1 && (
        <ArrowNav
          cs={s.productMobArrowNav}
          currentIndex={selectedItem}
          count={slideCount}
          onSelect={setSelectedItem}
        />) : <p>Produto não encontrado</p>}
      <div className={`${s.thumbnailWrapper}`}>
        {Array.from({ length: slideCount }).map((_, idx) => {
          const item = idx + 1;
          const thumbUrl =
            props.images?.length && props.images.length > 0
              ? props.images[idx]
              : undefined;

          return (
            <ProductThumbnail
              item={item}
              key={idx}
              selected={selectedItem}
              onSelect={setSelectedItem}
              imageUrl={thumbUrl}
            />
          );
        })}
      </div>
    </div>
  );
}