import Product from "../../components/Product";
import LightboxProvider from "../../context/lightBoxProvider";
import s from "../../App.module.css";

function ProductPage() {

  return (
    <main className={`container`}>
      <div className={`${s.productInfoWrapper}`}>
        <LightboxProvider>
          <Product />
        </LightboxProvider>
      </div>
    </main>
  );
}

export default ProductPage;