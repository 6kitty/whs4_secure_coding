import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { formatPrice, statusLabel } from '../lib/format';

export default function ProductCard({ product }: { product: Product }) {
  return (
    <Link to={`/products/${product.id}`} className="block border rounded-lg overflow-hidden bg-white hover:shadow-md transition">
      <div className="aspect-square bg-gray-100 flex items-center justify-center">
        {product.imagePath
          ? <img src={product.imagePath} alt={product.title} className="w-full h-full object-cover" />
          : <span className="text-gray-300 text-sm">이미지 없음</span>}
      </div>
      <div className="p-3">
        <p className="text-sm truncate">{product.title}</p>
        <p className="font-semibold">{formatPrice(product.price)}</p>
        <span className="text-xs text-gray-400">{statusLabel[product.status]}</span>
      </div>
    </Link>
  );
}
