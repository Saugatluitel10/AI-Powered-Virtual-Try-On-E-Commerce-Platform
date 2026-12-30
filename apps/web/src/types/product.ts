import type { SizeChartRow } from "@/lib/size-recommendation";
export type GarmentType = "tops" | "bottoms" | "dresses" | "sets" | "accessories" | "outerwear";
export type GenderType = "mens" | "womens" | "unisex" | "kids";

export interface ProductListItem {
  id: string;
  name: string;
  nameNe?: string;
  descriptionNe?: string;
  collections?: string[];
  slug: string;
  price: number;
  currency: string;
  sizes: string[];
  sizeChart?: SizeChartRow[];
  gender: string | null;
  garmentType: string | null;
  isTryonEnabled: boolean;
  suitableBodyTypes: string[];
  primaryImageUrl: string | null;
  brandName: string | null;
  color: string;
  colors: string[];
  style: string;
  description: string;
}

export interface Product extends ProductListItem {
  images: string[];
  brandId: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  children: Category[];
}
