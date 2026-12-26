import type {
  ClinicalInterpretation,
  ScaleEvaluation,
} from './clinicalCalculators.ts';
import {
  evaluateCalculator,
  evaluateScale,
  parseLocalizedNumber,
} from './clinicalCalculators.ts';

export interface CalculatorInputSpec {
  key: string;
  label: string;
  unit?: string;
  type: 'number' | 'select';
  min?: number;
  max?: number;
  required?: boolean;
  reference?: string;
  options?: Array<{ label: string; value: string }>;
}

export function validateCalculatorInputs(
  inputs: CalculatorInputSpec[],
  values: Record<string, string>
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const inp of inputs) {
    const raw = values[inp.key] ?? '';
    if (inp.type === 'select') {
      if (inp.required && !raw) {
        errors[inp.key] = 'Selecione uma opção.';
      }
      continue;
    }

    const trimmed = raw.trim();
    if (!trimmed) {
      if (inp.required) {
        errors[inp.key] = 'Campo obrigatório.';
      }
      continue;
    }

    const parsed = parseLocalizedNumber(trimmed);
    if (parsed === null) {
      errors[inp.key] = 'Informe um número válido.';
      continue;
    }

    if (inp.min !== undefined && parsed < inp.min) {
      errors[inp.key] = `Valor mínimo permitido: ${inp.min}${
        inp.unit ? ` ${inp.unit}` : ''
      }.`;
      continue;
    }

    if (inp.max !== undefined && parsed > inp.max) {
      errors[inp.key] = `Valor máximo permitido: ${inp.max}${
        inp.unit ? ` ${inp.unit}` : ''
      }.`;
    }
  }

  return errors;
}

export {
  evaluateCalculator,
  evaluateScale,
  parseLocalizedNumber,
};
export type { ClinicalInterpretation, ScaleEvaluation };
