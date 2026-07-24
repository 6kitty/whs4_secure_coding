export type Role = 'USER' | 'ADMIN';
export type ProductStatus = 'ON_SALE' | 'RESERVED' | 'SOLD' | 'BLOCKED';

export interface User {
  id: string;
  email?: string;
  nickname: string;
  bio?: string | null;
  role?: Role;
  balance?: number;
  createdAt?: string;
}

export type TransactionStatus = 'REQUESTED' | 'COMPLETED' | 'CANCELLED';

export interface Transaction {
  id: string;
  status: TransactionStatus;
  amount: number;
  buyerId: string;
  productId: string;
  createdAt: string;
  product: { id: string; title: string; price: number; imagePath?: string | null; sellerId: string };
}

export interface GlobalMessage {
  id: string;
  content: string;
  createdAt: string;
  sender: { id: string; nickname: string };
}

export interface Product {
  id: string;
  title: string;
  description?: string;
  price: number;
  category: string;
  imagePath?: string | null;
  status: ProductStatus;
  createdAt: string;
  seller?: { id: string; nickname: string };
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
