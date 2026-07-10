import s from "./Product.module.css";

interface ProductThumbnailProps {
  item: number;
  selected: number;
  onSelect: (item: number) => void;
  imageUrl?: string;
}

export default function ProductThumbnail({
  item,
  selected,
  onSelect,
  imageUrl,
}: ProductThumbnailProps) {
  const src = imageUrl
  return (
    <div
      className={`${s.productThumbnail} ${selected === item ? s.active : ""}`}
      style={{ backgroundImage: `url(${src})` }}
      onClick={() => onSelect(item)}
    />
  );
}
