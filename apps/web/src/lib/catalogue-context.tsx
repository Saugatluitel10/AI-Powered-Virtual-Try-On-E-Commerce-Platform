"use client";
import { createContext, useContext } from "react";
import type { Product } from "@/types/product";
export const CatalogueContext = createContext<Product[]>([]);
export const useCatalogue = () => useContext(CatalogueContext);
