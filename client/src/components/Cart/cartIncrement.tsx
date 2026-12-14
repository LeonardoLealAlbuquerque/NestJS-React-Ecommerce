import s from './Cart.module.css';

type CartIncrementProps = {
  quantity: number;
  stock: number;
  onQuantityChange: (quantity: number) => void;
};

export default function CartIncrement({
  quantity,
  stock,
  onQuantityChange,
}: CartIncrementProps) {
  const decrement = () => {
    if (stock < 1) return;
    onQuantityChange(quantity - 1 < 1 ? 1 : quantity - 1);
  };

  const increment = () => {
    onQuantityChange(quantity + 1 > stock ? stock : quantity + 1);
  };

  return (
    <div className={s.cartIncrementWrapper}>
      <button
        type="button"
        className={`${s.incBtn} noBtn`}
        onClick={decrement}
        disabled={stock === 0 || quantity <= 1}
        aria-label="Diminuir quantidade"
      >
        -
      </button>
      <span className={s.cartQt} aria-live="polite" aria-label={`Quantidade: ${quantity}`}>
        {quantity}
      </span>
      <button
        type="button"
        className={`${s.incBtn} noBtn`}
        onClick={increment}
        disabled={stock === 0 || quantity >= stock}
        aria-label="Aumentar quantidade"
      >
        +
      </button>
    </div>
  )
}