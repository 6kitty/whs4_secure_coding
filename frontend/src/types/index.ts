export type Role = 'USER' | 'ADMIN';
export type ProductStatus = 'ON_SALE' | 'RESERVED' | 'SOLD' | 'BLOCKED';

export interface User {
  id: string;
  email?: string;
  nickname: string;
  bio?: string | null;
  role?: Role;
  createdAt?: string;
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
