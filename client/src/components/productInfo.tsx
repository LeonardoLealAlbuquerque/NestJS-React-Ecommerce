import s from "./Product.module.css";
import ProductPricing from "./productPricing";
import CartAction from "./Cart/cartAction";
import type { IProduct } from "../interfaces/IProduct";
import type { ICartItem } from "../interfaces/ICartItem";

function toCartItem(product: IProduct): ICartItem {
  return {
    id: product.id,
    name: product.name,
    quantity: 1,
    image: product.images[0] ?? "",
    stock: product.quantity,
  };
}

export default function ProductInfo({
  product,
  loading,
  error,
  onRetry,
}: {
  product: IProduct | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (loading) {
    return (
      <div className={s.productInfo} role="status" aria-live="polite">
        Carregando produto...
      </div>
    );
  }
  if (error || !product) {
    return (
      <div className={s.productInfo} role="alert">
        <p>{error ?? "Produto indisponível."}</p>
        {error && (
          <button type="button" onClick={onRetry}>
            Tentar novamente
          </button>
        )}
      </div>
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
      <CartAction item={toCartItem(item)} stock={item.quantity} />
    </div>
  );
}