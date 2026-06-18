export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  promoPrice?: number;
  category: string;
  sizes: string[];
  colors: string[];
  images: string[];
  stock: number;
  createdAt: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  size: string;
  color: string;
  price: number;
  image?: string;
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  cep: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  shippingMethod: 'PAC' | 'SEDEX' | 'Retirada';
  shippingCost: number;
  items: OrderItem[];
  couponCode?: string;
  discountAmount?: number;
  subtotal: number;
  total: number;
  status: 'Pendente' | 'Pago' | 'Enviado' | 'Cancelado';
  createdAt: number;
  isPDV?: boolean; // If sold in physically store (PDV)
}

export interface Coupon {
  id: string;
  code: string;
  type: 'porcentagem' | 'valor';
  value: number;
  minPurchase?: number;
  active: boolean;
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
  subcategories: string[];
  createdAt: number;
}

export interface StoreConfig {
  whatsapp: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  street: string;
  number: string;
  neighborhood: string;
  city: string;
  state: string;
  cepFrom: string;
  pacBasePrice: number;
  sedexBasePrice: number;
}
