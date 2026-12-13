export type ProductCategory =
  | 'All'
  | 'Outerwear'
  | 'Hoodies'
  | 'Knitwear'
  | 'Trousers'
  | 'Tees'
  | 'Accessories';

export type ProductDepartment = 'Girls' | 'Women' | 'Men' | 'Boys' | 'Kids';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<ProductCategory, 'All'>;
  department?: ProductDepartment;
  price: number;
  baseSize?: string;
  sizeStep?: number;
  deliveryCharge?: number;
  deliveryDays?: number;
  returnEligible?: boolean;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  badge?: 'NEW DROP' | 'LIMITED' | 'BESTSELLER' | 'ARCHIVE';
  fit: string;
  description: string;
  details: string[];
  sizes: string[];
  colors: ProductColor[];
  images: string[];
  featured?: boolean;
}

export interface EditorialCollection {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  cta: string;
  category: ProductCategory;
  image: string;
  accentColor: string;
}

export interface BagItem {
  key: string; // `${productId}__${size}__${colorName}`
  productId: string;
  name: string;
  subtitle: string;
  price: number;
  deliveryCharge?: number;
  deliveryDays?: number;
  returnEligible?: boolean;
  image: string;
  size: string;
  color: ProductColor;
  quantity: number;
}

export interface ShippingAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault?: boolean;
}

export type PaymentMethodType = 'gpay' | 'card' | 'upi' | 'cod';

export interface CardDetails {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvv: string;
}

export interface PromoCode {
  code: string;
  description: string;
  type: 'percent' | 'fixed' | 'shipping';
  value: number;
  minSubtotal?: number;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  items: BagItem[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethodType;
  paymentLabel: string;
  address: ShippingAddress;
  status: 'Confirmed' | 'Preparing' | 'Shipped';
  estimatedDelivery: string;
}
