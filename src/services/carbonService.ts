import type { EmissionFactor } from '../types/domain';

export function calculateCo2Kg(energyKwh: number, factor: EmissionFactor): number {
  if (!Number.isFinite(energyKwh) || energyKwh <= 0) return 0;
  return Number((energyKwh * factor.kgCo2PerKwh).toFixed(2));
}

export function calculateCo2Tonnes(energyKwh: number, factor: EmissionFactor): number {
  return Number((calculateCo2Kg(energyKwh, factor) / 1000).toFixed(4));
}

export function equivalentTreesPlanted(co2Kg: number): number {
  // Illustrative equivalency: ~21.77 kg CO2 absorbed per mature tree per year
  return Number((co2Kg / 21.77).toFixed(1));
}
