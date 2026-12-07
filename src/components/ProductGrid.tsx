import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/lib/catalog";

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-3">
      {products.map((product, i) => (
        <ProductCard key={product.slug} product={product} eager={i < 2} />
      ))}
    </div>
  );
}
