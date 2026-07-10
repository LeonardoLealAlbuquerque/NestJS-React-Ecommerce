import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import useMyContext from "../hooks/useMyContext";
import LightboxContext from "../context/lightbox-context";
import useWindowSize from "../hooks/useWindowSize";
import type { IProduct } from "../interfaces/IProduct";
import { getProductById } from "../services/products";

import ProductInfo from "./productInfo";
import LightBox from "./lightBox";
import ProductDisplay from "./productDisplay";

export default function Product() {
  const { isLbShowing } = useMyContext(LightboxContext);
  const { width } = useWindowSize();
  const { id } = useParams();
  const [product, setProduct] = useState<IProduct | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(id));

  useEffect(() => {
    if (!id) {
      setProduct(null);
      setLoading(false);
      setError("Produto não encontrado.");
      return;
    }

    setLoading(true);
    setError(null);

    (async () => {
      try {
        const data = await getProductById(id);
        setProduct(data);
      } catch (e) {
        setError("Não foi possível carregar o produto.");
        setProduct(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const galleryImages =
    product?.images?.filter(Boolean).length ? product.images : undefined;

  return (
    <>
      {isLbShowing && width >= 1210 && <LightBox images={galleryImages} />}
      {galleryImages && (
        <>
          <ProductDisplay images={galleryImages} />
          <ProductInfo product={product} loading={loading} error={error} />
        </>
      )}
    </>
  );
}