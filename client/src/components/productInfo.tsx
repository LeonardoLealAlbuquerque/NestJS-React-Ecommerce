import s from "./Product.module.css";
import ProductPricing from "./productPricing";
import CartAction from "./Cart/cartAction";
import type { IProduct } from "../interfaces/IProduct";
import type { ICartItem } from "../interfaces/ICartItem";

function toCartItem(product: IProduct): ICartItem {
  return {
    id: product.id,
    name: product.name,
    currentPrice: product.currentPrice,
    quantity: product.quantity,
    image: product.images[0] ?? "",
  };
}

export default function ProductInfo({
  product,
  loading,
  error,
}: {
  product: IProduct | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading) {
    return <div className={s.productInfo}>Carregando…</div>;
  }
  if (error || !product) {
    return (
      <div className={s.productInfo}>{error ?? "Produto indisponível."}</div>
    );
  }

  const item = product;
  return (
    <div className={s.productInfo}>
      <span className={s.company}>{item.brand}</span>
      <hgroup className={s.product}>
        <h2>{item.name}</h2>
        <p>{item.description}</p>
      </hgroup>
      <ProductPricing item={item} />
      <CartAction item={toCartItem(product)} />
    </div>
  );
}