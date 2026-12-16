/** Hypothetical revenue scenario. Output is a projection, never income. */
export interface ScenarioInput {
  hourlyRate: number;
  weeklyHours: number;
  workingWeeks: number;
  contracts: number;
  consultsPerMonth: number;
  consultRate: number;
  consultHours: number;
  placementsPerYear: number;
  commissionPerPlacement: number;
  salary: number;
  expensesAnnual: number;
  taxReservePct: number;
}
export interface ScenarioResult {
  contractAnnual: number;
  consultAnnual: number;
  recruitmentAnnual: number;
  salaryAnnual: number;
  grossAnnual: number;
  grossMonthly: number;
  grossWeekly: number;
  totalHours: number;
  taxReserve: number;
  cashAfterAssumptions: number;
  disclaimer: "Hypothetical projection, not guaranteed or earned income.";
}
export function runScenario(i: ScenarioInput): ScenarioResult {
  const contractAnnual = i.hourlyRate * i.weeklyHours * i.workingWeeks * i.contracts;
  const consultAnnual = i.consultsPerMonth * 12 * i.consultRate * i.consultHours;
  const recruitmentAnnual = i.placementsPerYear * i.commissionPerPlacement;
  const salaryAnnual = i.salary;
  const gross = contractAnnual + consultAnnual + recruitmentAnnual + salaryAnnual;
  const taxReserve = (gross * i.taxReservePct) / 100;
  return {
    contractAnnual,
    consultAnnual,
    recruitmentAnnual,
    salaryAnnual,
    grossAnnual: gross,
    grossMonthly: gross / 12,
    grossWeekly: gross / 52,
    totalHours:
      i.weeklyHours * i.workingWeeks * i.contracts +
      i.consultsPerMonth * 12 * i.consultHours,
    taxReserve,
    cashAfterAssumptions: gross - i.expensesAnnual - taxReserve,
    disclaimer: "Hypothetical projection, not guaranteed or earned income.",
  };
}
