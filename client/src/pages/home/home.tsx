import { Link } from "react-router-dom";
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
    currentPrice: product.currentPrice,
    quantity: 1,
    image: product.images[0] ?? "",
  };
}

function Home() {
  const { addItem } = useMyContext(CartContext);
  const { items: products, meta, page, setPage, loading, error } =
    usePaginatedFetch(getProductsPage, { limit: 12 });

  return (
    <main className={`container`}>
      <div id="products" className="products-grid">
        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <p>{error}</p>
        ) : (
          products.map((product) => (
            <div className="card" key={product.id}>
              <Link to={`/product/${product.id}`}>
                <img src={product.images[0]} alt={product.name} />
              </Link>
              <div className="content">
                <h3>
                  <Link to={`/product/${product.id}`}>{product.name}</Link>
                </h3>
                <span>{formatPrice(product.currentPrice)}</span>
                <p>{product.description}</p>
                <button onClick={() => addItem(productToCartItem(product))}>
                  Add to cart
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      <Pagination
        page={page}
        totalPages={meta?.totalPages ?? 1}
        onPageChange={setPage}
        disabled={loading}
      />
    </main>
  );
}

export default Home;
