import { useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "./home.css";
import useMyContext from "../../hooks/useMyContext";
import CartContext from "../../context/cart-context";
import { getProductsPage } from "../../services/products";
import type { IProduct } from "../../interfaces/IProduct";
import type { ICartItem } from "../../interfaces/ICartItem";
import { formatPrice } from "../../utils/formatPrice";
import { Pagination } from "../../components/UI/Pagination";
import { usePaginatedFetch } from "../../hooks/usePaginatedFetch";

function productToCartItem(product: IProduct): ICartItem {
  return {
    id: product.id,
    name: product.name,
    quantity: 1,
    image: product.images[0] ?? "",
    stock: product.quantity,
  };
}

function Home() {
  const { addItem } = useMyContext(CartContext);
  const [searchParams] = useSearchParams();
  const search = searchParams.get("search")?.trim() ?? "";
  const queryParams = useMemo(
    () => (search ? { search } : undefined),
    [search],
  );
  const { items: products, meta, page, setPage, loading, error, retry } =
    usePaginatedFetch(getProductsPage, { limit: 12, params: queryParams });

  useEffect(() => {
    setPage(1);
  }, [search, setPage]);

  return (
    <main className="container catalog">
      <h1>Produtos</h1>
      {search ? (
        <p className="catalog-search-hint">
          Resultados para &quot;{search}&quot;
        </p>
      ) : null}

      {loading ? (
        <div className="catalog-status" role="status" aria-live="polite">
          <p>Carregando produtos...</p>
          <div id="products" className="products-grid" aria-hidden="true">
            {[1, 2, 3, 4].map((placeholder) => (
              <div className="card card-skeleton" key={placeholder}>
                <div className="skeleton-image" />
                <div className="skeleton-line" />
                <div className="skeleton-line skeleton-line-short" />
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <section className="catalog-status catalog-error" role="alert">
          <h2>Não foi possível carregar o catálogo</h2>
          <p>{error}</p>
          <button type="button" onClick={retry}>
            Tentar novamente
          </button>
        </section>
      ) : products.length === 0 ? (
        <section className="catalog-status" role="status">
          <h2>Nenhum produto encontrado</h2>
          <p>
            {search
              ? `Não encontramos resultados para "${search}".`
              : "Volte mais tarde para conferir novidades."}
          </p>
        </section>
      ) : (
        <>
          <div id="products" className="products-grid">
            {products.filter((product) => product.quantity > 0).map((product) => (
              <article className="card" key={product.id}>
                <Link
                  className="card-image-link"
                  to={`/product/${product.id}`}
                  aria-label={`Ver detalhes de ${product.name}`}
                >
                  {product.images[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      loading="lazy"
                    />
                  ) : (
                    <div className="card-image-placeholder" role="img" aria-label={`Sem imagem de ${product.name}`}>
                      Sem imagem
                    </div>
                  )}
                </Link>
                <div className="content">
                  <h2>
                    <Link to={`/product/${product.id}`}>{product.name}</Link>
                  </h2>
                  <span>{formatPrice(product.currentPrice)}</span>
                  <p>{product.description}</p>
                  <button
                    type="button"
                    onClick={() => addItem(productToCartItem(product))}
                    disabled={product.quantity === 0}
                  >
                    {product.quantity === 0 ? "Indisponível" : "Adicionar ao carrinho"}
                  </button>
                </div>
              </article>
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={meta?.totalPages ?? 1}
            onPageChange={setPage}
            disabled={loading}
          />
        </>
      )}
    </main>
  );
}

export default Home;
