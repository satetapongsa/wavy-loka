export interface TotalMonthlyCostInput {
  monthlyRentThb: number;
  oneWayFareThb: number;
  oneWayMinutes: number;
  commuteDaysPerMonth: number;
}

export interface TotalMonthlyCostResult {
  monthlyRentThb: number;
  monthlyTransitCostThb: number;
  totalMonthlyCostThb: number;
  monthlyCommuteHours: number;
}

/**
 * Computes transparent monthly living + commute cost (Rent + Round-Trip Transit * Days).
 */
export function calculateTotalMonthlyCost(input: TotalMonthlyCostInput): TotalMonthlyCostResult {
  const rent = Math.max(0, Math.round(input.monthlyRentThb));
  const oneWayFare = Math.max(0, input.oneWayFareThb);
  const oneWayMins = Math.max(0, input.oneWayMinutes);
  const days = Math.min(31, Math.max(0, Math.round(input.commuteDaysPerMonth)));

  const monthlyTransitCostThb = Math.round(oneWayFare * 2 * days);
  const totalMonthlyCostThb = rent + monthlyTransitCostThb;
  const monthlyCommuteHours = Number(((oneWayMins * 2 * days) / 60).toFixed(1));

  return {
    monthlyRentThb: rent,
    monthlyTransitCostThb,
    totalMonthlyCostThb,
    monthlyCommuteHours,
  };
}
