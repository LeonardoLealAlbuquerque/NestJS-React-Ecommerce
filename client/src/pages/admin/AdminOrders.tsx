import { useEffect, useState } from "react";
import { toast } from "sonner";
import Api from "../../services/api";
import type { IOrder, OrderStatus } from "../../interfaces/IOrder";
import type { IPaginatedResponse } from "../../interfaces/IPagination";

const statuses: OrderStatus[] = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export default function AdminOrders() {
  const [page, setPage] = useState<IPaginatedResponse<IOrder> | null>(null);

  async function load() {
    const { data } = await Api.get<IPaginatedResponse<IOrder>>("/orders/admin", {
      params: { page: 1, limit: 50 },
    });
    setPage(data);
  }

  useEffect(() => {
    void load();
  }, []);

  async function updateStatus(orderId: string, status: OrderStatus) {
    try {
      await Api.patch(`/orders/${orderId}/status`, { status });
      toast.success("Status atualizado");
      await load();
    } catch (error: unknown) {
      const message =
        typeof error === "object" && error && "response" in error
          ? String((error as { response?: { data?: { message?: string } } }).response?.data?.message ?? "Não foi possível atualizar")
          : "Não foi possível atualizar";
      toast.error(message);
    }
  }

  return (
    <>
      <h1>Pedidos</h1>
      <div style={{ display: "grid", gap: 12 }}>
        {page?.items.map((order) => (
          <article key={order.id} style={{ background: "white", padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
              <strong>{order.id}</strong>
              <strong>{order.status}</strong>
            </div>
            <p>Total: R$ {Number(order.total ?? 0).toFixed(2)} · Itens: {order.items.length}</p>
            <label>
              Novo status:{" "}
              <select
                value={order.status}
                onChange={(event) => void updateStatus(order.id, event.target.value as OrderStatus)}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </label>
          </article>
        ))}
      </div>
    </>
  );
}
