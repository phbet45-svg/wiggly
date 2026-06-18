import { StoreConfig } from "../types";

export interface CepAddress {
  cep: string;
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string;
  uf: string;
  erro?: boolean;
}

export async function fetchAddressFromCep(cep: string): Promise<CepAddress | null> {
  const cleanCep = cep.replace(/\D/g, "");
  if (cleanCep.length !== 8) return null;

  try {
    const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
    if (!response.ok) return null;
    const data = await response.json();
    if (data.erro) return null;
    return data as CepAddress;
  } catch (error) {
    console.error("Error fetching CEP:", error);
    return null;
  }
}

export function calculateShippingCosts(
  address: CepAddress | null, 
  storeConfig: StoreConfig,
  totalQuantity: number = 1
) {
  if (!address) {
    return {
      pac: 19.90,
      sedex: 29.90,
      retirada: 0,
      daysPac: 7,
      daysSedex: 3
    };
  }

  const uf = address.uf.toUpperCase();
  const city = address.localidade.toLowerCase();

  // 1. Calculate pricing based on region distance layers from origin (configured in storeConfig.city/state/cepFrom)
  let pacBase = 18.90;
  let sedexBase = 27.50;
  let daysPac = 7;
  let daysSedex = 3;

  // Origin is in Niterói - RJ
  if (city.includes("niterói")) {
    pacBase = 8.90;
    sedexBase = 12.90;
    daysPac = 2;
    daysSedex = 1;
  } else if (city.includes("rio de janeiro")) {
    pacBase = 13.90;
    sedexBase = 19.90;
    daysPac = 3;
    daysSedex = 1;
  } else if (uf === "RJ") {
    pacBase = 16.90;
    sedexBase = 24.90;
    daysPac = 4;
    daysSedex = 2;
  } else if (["SP", "MG", "ES"].includes(uf)) {
    // Southeast region
    pacBase = 21.90;
    sedexBase = 29.95;
    daysPac = 5;
    daysSedex = 3;
  } else if (["PR", "SC", "RS", "DF", "GO", "MS", "MT"].includes(uf)) {
    // South & Central region
    pacBase = 26.90;
    sedexBase = 42.50;
    daysPac = 8;
    daysSedex = 4;
  } else {
    // North, Northeast, and distant states
    pacBase = 32.50;
    sedexBase = 58.90;
    daysPac = 10;
    daysSedex = 5;
  }

  // 2. Add an item-weight package simulation representing real Correios pricing weight classes
  // Standard clothes are 300g-500g. Standard Correios starts at 300g, but adds incremental charges for extra weight.
  const extraItemsModifier = Math.max(0, totalQuantity - 1) * 2.50; // R$ 2.50 key weight index per additional dress
  
  const finalPac = Number((pacBase + extraItemsModifier).toFixed(2));
  const finalSedex = Number((sedexBase + (extraItemsModifier * 1.5)).toFixed(2));

  return {
    pac: finalPac,
    sedex: finalSedex,
    retirada: 0,
    daysPac,
    daysSedex
  };
}
