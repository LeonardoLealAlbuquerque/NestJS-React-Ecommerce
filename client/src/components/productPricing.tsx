import s from "./Product.module.css";
import type { IProduct } from "../interfaces/IProduct";
import { formatPrice } from "../utils/formatPrice";

export default function ProductPricing({ item }: { item: IProduct }) {
  const salePercent = item.hasPromotion
    ? `${Math.floor(item.discountPercentage)}%`
    : null;

  return (
    <div className={s.priceWrapper}>
      <div className={s.priceDiff}>
        <span className={s.price}> {formatPrice(item.currentPrice)}</span>
        {salePercent && <span className={s.discount}>{salePercent}</span>}
      </div>
      {item.hasPromotion && (
        <span className={s.fullPrice}>{formatPrice(item.price)}</span>
      )}
    </div>
  );
}