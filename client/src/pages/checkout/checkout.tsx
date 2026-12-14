import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { Navigate, useNavigate } from "react-router-dom";
import { useCallback, useRef, useState } from "react";
import useMyContext from "../../hooks/useMyContext";
import { useCepLookup } from "../../hooks/useCepLookup";
import type { IAddress } from "../../interfaces/IAdress";
import CartContext from "../../context/cart-context";
import { createOrder, createPaymentPreference } from "../../services/orders";
import "./checkout.css";
import { toast } from "sonner";

interface CheckoutForm {
  cep: string;
  street: string;
  number: string;
  district: string;
  city: string;
  state: string;
  zipCode: string;
}

export default function Checkout() {
  const navigate = useNavigate();
  const { items, totalQuantity, clearCart } = useMyContext(CartContext);
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKey = useRef(
    globalThis.crypto?.randomUUID?.() ??
      `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const { control, handleSubmit, setValue, clearErrors } =
    useForm<CheckoutForm>({
      defaultValues: {
        cep: "",
        street: "",
        number: "",
        district: "",
        city: "",
        state: "",
        zipCode: "",
      },
    });

  const fillAddress = useCallback(
    (address: IAddress) => {
      setValue("street", address.street, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue("district", address.neighborhood, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue("city", address.city, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue("state", address.state, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [setValue],
  );
  const { lookupCep, isLoading: loading, error: cepLookupError } =
    useCepLookup(fillAddress);

  if (items.length === 0) {
    return <Navigate to="/home" replace />;
  }

  const onSubmit: SubmitHandler<CheckoutForm> = async (values) => {
    if (submitting) return;

    setSubmitting(true);

    let orderId: string | null = null;

    try {
      const cep = values.cep.replace(/\D/g, "");
      const zipCode = values.zipCode.replace(/\D/g, "");
      const order = await createOrder(
        {
          shippingAddress: {
            cep,
            zipCode: zipCode || undefined,
            street: values.street.trim(),
            number: values.number.trim(),
            district: values.district.trim(),
            city: values.city.trim(),
            state: values.state.trim().toUpperCase(),
          },
        },
        idempotencyKey.current,
      );
      orderId = order.id;
    } catch {
      toast.error(
        "Não foi possível confirmar o pedido. Verifique os dados e tente novamente.",
      );
      setSubmitting(false);
      return;
    }

    try {
      const preference = await createPaymentPreference(orderId);
      let checkoutUrl: URL;
      try {
        checkoutUrl = new URL(preference.checkoutUrl);
      } catch {
        throw new Error("URL de pagamento inválida");
      }

      if (checkoutUrl.protocol !== "https:") {
        throw new Error("URL de pagamento inválida");
      }

      clearCart();
      window.location.assign(checkoutUrl.toString());
    } catch {
      clearCart();
      toast.error(
        "Pedido confirmado, mas não foi possível iniciar o pagamento. Você pode tentar novamente na confirmação do pedido.",
      );
      navigate(`/orders/${orderId}`, { replace: true });
      setSubmitting(false);
    }
  };

  return (
    <main className="checkout container">
      <h1>Finalizar compra</h1>

      <form
        className="checkout-form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <fieldset>
          <legend>Endereço de entrega</legend>

          <Controller
            name="cep"
            control={control}
            rules={{
              required: "CEP é obrigatório",
              pattern: {
                value: /^\d{5}-?\d{3}$/,
                message: "Informe um CEP válido",
              },
            }}
            render={({ field, fieldState }) => (
              <div className="checkout-field">
                <label htmlFor="cep">CEP</label>
                <input
                  {...field}
                  id="cep"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="12345-678"
                  onChange={(event) => {
                    field.onChange(event);
                    clearErrors("cep");
                    void lookupCep(event.target.value);
                  }}
                  aria-invalid={Boolean(fieldState.error || cepLookupError)}
                  aria-describedby={
                    fieldState.error || cepLookupError ? "cep-error" : undefined
                  }
                />
                {loading && <span>Consultando CEP...</span>}
                {(fieldState.error || cepLookupError) && (
                  <span id="cep-error" role="alert" className="checkout-error">
                    {fieldState.error?.message ?? cepLookupError}
                  </span>
                )}
              </div>
            )}
          />

          <Controller
            name="street"
            control={control}
            rules={{
              required: "Rua é obrigatória",
              maxLength: {
                value: 255,
                message: "Rua deve ter até 255 caracteres",
              },
            }}
            render={({ field, fieldState }) => (
              <div className="checkout-field checkout-field-wide">
                <label htmlFor="street">Rua</label>
                <input
                  {...field}
                  id="street"
                  autoComplete="address-line1"
                  aria-invalid={Boolean(fieldState.error)}
                  aria-describedby={
                    fieldState.error ? "street-error" : undefined
                  }
                />
                {fieldState.error && (
                  <span
                    id="street-error"
                    role="alert"
                    className="checkout-error"
                  >
                    {fieldState.error.message}
                  </span>
                )}
              </div>
            )}
          />

          <Controller
            name="number"
            control={control}
            rules={{
              required: "Número é obrigatório",
              maxLength: {
                value: 20,
                message: "Número deve ter até 20 caracteres",
              },
            }}
            render={({ field, fieldState }) => (
              <div className="checkout-field">
                <label htmlFor="number">Número</label>
                <input
                  {...field}
                  id="number"
                  autoComplete="address-line2"
                  aria-invalid={Boolean(fieldState.error)}
                  aria-describedby={
                    fieldState.error ? "number-error" : undefined
                  }
                />
                {fieldState.error && (
                  <span
                    id="number-error"
                    role="alert"
                    className="checkout-error"
                  >
                    {fieldState.error.message}
                  </span>
                )}
              </div>
            )}
          />

          <Controller
            name="district"
            control={control}
            rules={{ required: "Bairro é obrigatório" }}
            render={({ field, fieldState }) => (
              <div className="checkout-field">
                <label htmlFor="district">Bairro</label>
                <input
                  {...field}
                  id="district"
                  aria-invalid={Boolean(fieldState.error)}
                  aria-describedby={
                    fieldState.error ? "district-error" : undefined
                  }
                />
                {fieldState.error && (
                  <span
                    id="district-error"
                    role="alert"
                    className="checkout-error"
                  >
                    {fieldState.error.message}
                  </span>
                )}
              </div>
            )}
          />

          <Controller
            name="city"
            control={control}
            rules={{ required: "Cidade é obrigatória" }}
            render={({ field, fieldState }) => (
              <div className="checkout-field">
                <label htmlFor="city">Cidade</label>
                <input
                  {...field}
                  id="city"
                  autoComplete="address-level2"
                  aria-invalid={Boolean(fieldState.error)}
                  aria-describedby={fieldState.error ? "city-error" : undefined}
                />
                {fieldState.error && (
                  <span id="city-error" role="alert" className="checkout-error">
                    {fieldState.error.message}
                  </span>
                )}
              </div>
            )}
          />

          <Controller
            name="state"
            control={control}
            rules={{
              required: "UF é obrigatória",
              pattern: {
                value: /^[A-Za-z]{2}$/,
                message: "Informe a UF com duas letras",
              },
            }}
            render={({ field, fieldState }) => (
              <div className="checkout-field">
                <label htmlFor="state">UF</label>
                <input
                  {...field}
                  id="state"
                  maxLength={2}
                  autoComplete="address-level1"
                  aria-invalid={Boolean(fieldState.error)}
                  aria-describedby={
                    fieldState.error ? "state-error" : undefined
                  }
                  onChange={(event) =>
                    field.onChange(event.target.value.toUpperCase())
                  }
                />
                {fieldState.error && (
                  <span
                    id="state-error"
                    role="alert"
                    className="checkout-error"
                  >
                    {fieldState.error.message}
                  </span>
                )}
              </div>
            )}
          />

          <Controller
            name="zipCode"
            control={control}
            rules={{
              pattern: {
                value: /^\d{8}$/,
                message: "Código postal deve ter oito dígitos",
              },
            }}
            render={({ field, fieldState }) => (
              <div className="checkout-field">
                <label htmlFor="zipCode">Código postal alternativo</label>
                <input
                  {...field}
                  id="zipCode"
                  inputMode="numeric"
                  aria-invalid={Boolean(fieldState.error)}
                  aria-describedby={
                    fieldState.error ? "zipCode-error" : undefined
                  }
                />
                {fieldState.error && (
                  <span
                    id="zipCode-error"
                    role="alert"
                    className="checkout-error"
                  >
                    {fieldState.error.message}
                  </span>
                )}
              </div>
            )}
          />
        </fieldset>

        <aside className="checkout-summary" aria-label="Resumo do carrinho">
          <h2>Resumo</h2>
          <p>
            {totalQuantity} {totalQuantity === 1 ? "item" : "itens"} no carrinho
          </p>
          <button
            type="submit"
            className="checkout-submit"
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting ? "Confirmando..." : "Confirmar pedido"}
          </button>
        </aside>
      </form>
    </main>
  );
}
