import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { IOrder } from "../../interfaces/IOrder";
import { createPaymentPreference, getOrder } from "../../services/orders";
import { formatPrice } from "../../utils/formatPrice";
import { toast } from "sonner";
import "./orderConfirmation.css";

export default function OrderConfirmation() {
  const { id } = useParams();
  const [order, setOrder] = useState<IOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [retryingPayment, setRetryingPayment] = useState(false);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setError("Identificador do pedido não informado.");
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    getOrder(id)
      .then((response) => active && setOrder(response))
      .catch(() => {
        if (active) {
          setOrder(null);
          setError("Não foi possível carregar a confirmação do pedido.");
        }
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [id, attempt]);

  async function handleRetryPayment() {
    if (!id || retryingPayment) return;

    setRetryingPayment(true);

    try {
      const preference = await createPaymentPreference(id);
      const checkoutUrl = new URL(preference.checkoutUrl);
      if (checkoutUrl.protocol !== "https:") {
        throw new Error("URL de pagamento inválida");
      }
      window.location.assign(checkoutUrl.toString());
    } catch {
      toast.error(
        "Não foi possível iniciar o pagamento novamente. Tente novamente em instantes.",
      );
      setRetryingPayment(false);
    }
  }

  if (loading) {
    return (
      <main
        className="container order-confirmation"
        role="status"
        aria-live="polite"
      >
        Carregando confirmação...
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="container order-confirmation">
        <section className="confirmation-card confirmation-error" role="alert">
          <h1>Pedido não encontrado</h1>
          <p>{error ?? "Confirmação indisponível."}</p>
          {id && (
            <button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
            >
              Tentar novamente
            </button>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="container order-confirmation">
      <section
        className="confirmation-card"
        aria-labelledby="confirmation-title"
      >
        <span
          className={`confirmation-badge confirmation-badge-${order.paymentStatus.toLowerCase()}`}
          aria-hidden="true"
        >
          ✓
        </span>
        <h1 id="confirmation-title">
          {order.paymentStatus === "APPROVED"
            ? "Pagamento confirmado"
            : "Pedido aguardando pagamento"}
        </h1>
        <p>
          Pedido <strong>{order.id}</strong>
        </p>
        <dl>
          <div>
            <dt>Status</dt>
            <dd>{order.status}</dd>
          </div>
          <div>
            <dt>Status do pagamento</dt>
            <dd>{order.paymentStatus}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{formatPrice(order.total ?? 0)}</dd>
          </div>
        </dl>

        <h2>Itens</h2>
        <ul className="confirmation-items">
          {order.items.map((item) => (
            <li key={item.id}>
              <span>
                {item.productName} × {item.quantity}
              </span>
              <strong>{formatPrice(item.subtotal)}</strong>
            </li>
          ))}
        </ul>

        {order.paymentStatus !== "APPROVED" && (
          <button
            type="button"
            className="confirmation-payment-action"
            onClick={handleRetryPayment}
            disabled={retryingPayment}
            aria-busy={retryingPayment}
          >
            {retryingPayment ? "Abrindo pagamento..." : "Tentar pagamento"}
          </button>
        )}

        <Link className="confirmation-link" to="/home">
          Continuar comprando
        </Link>
      </section>
    </main>
  );
}
