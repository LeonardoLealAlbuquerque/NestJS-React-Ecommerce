import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import Api from "../../services/api";
import type { IProduct } from "../../interfaces/IProduct";
import type { IPaginatedResponse } from "../../interfaces/IPagination";

type ProductForm = {
  name: string;
  price: number;
  description: string;
  quantity: number;
  brand: string;
  isActive: boolean;
};

const emptyForm: ProductForm = {
  name: "",
  price: 0,
  description: "",
  quantity: 0,
  brand: "",
  isActive: true,
};

export default function AdminProducts() {
  const [page, setPage] = useState<IPaginatedResponse<IProduct> | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function load() {
    const { data } = await Api.get<IPaginatedResponse<IProduct>>(
      "/api/v1/products/admin",
      { params: { page: 1, limit: 50 } },
    );
    setPage(data);
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      if (editingId) {
        await Api.patch(`/api/v1/products/${editingId}`, form);
        toast.success("Produto atualizado");
      } else {
        await Api.post("/api/v1/products", form);
        toast.success("Produto criado");
      }
      setForm(emptyForm);
      setEditingId(null);
      await load();
    } catch {
      toast.error("Não foi possível salvar o produto");
    }
  }

  async function toggle(product: IProduct) {
    await Api.patch(`/api/v1/products/${product.id}`, {
      isActive: !product.isActive,
    });
    await load();
  }

  async function createPromotion(productId: string) {
    const title = window.prompt("Título da promoção");
    if (!title) return;
    const discount = Number(window.prompt("Desconto percentual", "10"));
    const startDate = window.prompt("Início (AAAA-MM-DD)");
    const endDate = window.prompt("Fim (AAAA-MM-DD)");
    if (!discount || !startDate || !endDate) return;
    try {
      await Api.post(`/api/v1/products/${productId}/promotion`, {
        title,
        discountPercentage: discount,
        startDate,
        endDate,
      });
      toast.success("Promoção criada");
      await load();
    } catch {
      toast.error("Não foi possível criar a promoção");
    }
  }

  return (
    <>
      <h1>Produtos</h1>
      <form onSubmit={submit} style={{ display: "grid", gap: 8, maxWidth: 520, marginBottom: 24 }}>
        <input required placeholder="Nome" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input required placeholder="Marca" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
        <input required type="number" min="0" step="0.01" placeholder="Preço" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
        <input required type="number" min="0" step="1" placeholder="Estoque" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
        <textarea required placeholder="Descrição" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <label>
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Ativo
        </label>
        <button type="submit">{editingId ? "Salvar" : "Criar produto"}</button>
      </form>
      <div style={{ display: "grid", gap: 8 }}>
        {page?.items.map((product) => (
          <div key={product.id} style={{ display: "flex", gap: 12, alignItems: "center", background: "white", padding: 12 }}>
            <strong style={{ flex: 1 }}>{product.name}</strong>
            <span>Estoque: {product.quantity}</span>
            <button type="button" onClick={() => { setEditingId(product.id); setForm({ name: product.name, price: product.price, description: product.description ?? "", quantity: product.quantity, brand: product.brand, isActive: product.isActive }); }}>Editar</button>
            <button type="button" onClick={() => void toggle(product)}>{product.isActive ? "Desativar" : "Ativar"}</button>
            <button type="button" onClick={() => void createPromotion(product.id)}>Promoção</button>
          </div>
        ))}
      </div>
    </>
  );
}
