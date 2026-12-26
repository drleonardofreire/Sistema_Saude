import assert from 'node:assert/strict';
import test from 'node:test';

import { darkColors, lightColors } from '../theme/colors.ts';
import {
  evaluateCalculator,
  evaluateScale,
  parseLocalizedNumber,
} from './clinicalCalculators.ts';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test('parseLocalizedNumber aceita ponto e vírgula', () => {
  assert.equal(parseLocalizedNumber('7,35'), 7.35);
  assert.equal(parseLocalizedNumber('7.42'), 7.42);
  assert.equal(parseLocalizedNumber('  '), null);
  assert.equal(parseLocalizedNumber('abc'), null);
});

test('Gasometria Arterial: padrão normal e relação PaO2/FiO2', () => {
  const res = evaluateCalculator('gasometria-arterial', {
    ph: '7,40',
    paco2: '40',
    hco3: '24',
    pao2: '95',
    fio2: '21',
  });
  assert.equal(res.severity, 'normal');
  assert.equal(res.title, 'Equilíbrio ácido-base preservado');
  assert.ok(res.summary.includes('Oxigenação preservada'));
});

test('Gasometria Arterial: acidose respiratória aguda com hipoxemia moderada', () => {
  const res = evaluateCalculator('gasometria-arterial', {
    ph: '7.22',
    paco2: '65',
    hco3: '26',
    pao2: '90',
    fio2: '60',
  });
  assert.equal(res.severity, 'alert');
  assert.equal(res.title, 'Acidose respiratória aguda');
  assert.ok(res.summary.includes('Hipoxemia moderada'));
});

test('Gasometria Arterial: acidose metabólica compensada (Fórmula de Winter)', () => {
  const res = evaluateCalculator('gasometria-arterial', {
    ph: '7.30',
    paco2: '26',
    hco3: '12',
    pao2: '90',
    fio2: '21',
  });
  assert.equal(res.title, 'Acidose metabólica compensada');
});

test('Peso Predito (PBW) e Volume Corrente Protetor', () => {
  const male = evaluateCalculator('peso-predito-vt', {
    sexo: 'M',
    altura_cm: '175',
  });
  assert.equal(male.title, 'Peso Predito: 70.6 kg');
  assert.equal(male.metrics[1].value, '423 mL');

  const female = evaluateCalculator('peso-predito-vt', {
    sexo: 'F',
    altura_cm: '160',
  });
  assert.equal(female.title, 'Peso Predito: 52.4 kg');
  assert.equal(female.metrics[1].value, '314 mL');
});

test('Índice de Tobin (IRRS): favorável vs risco de falha', () => {
  const ok = evaluateCalculator('indice-tobin', { fr: '20', vt_ml: '500' });
  assert.equal(ok.severity, 'normal');
  assert.ok(ok.summary.includes('40.0 irpm/L'));

  const risk = evaluateCalculator('indice-tobin', { fr: '35', vt_ml: '250' });
  assert.equal(risk.severity, 'alert');
  assert.ok(risk.summary.includes('140.0 irpm/L'));
});

test('evaluateScale: Glasgow e MRC', () => {
  const glasgowPayload = {
    classifications: [
      { min: 13, max: 15, label: 'Leve', severity: 'normal' },
      { min: 9, max: 12, label: 'Moderado', severity: 'warning' },
      { min: 3, max: 8, label: 'Grave', severity: 'alert' },
    ],
  };
  const mod = evaluateScale(glasgowPayload, {
    abertura_ocular: 3,
    resposta_verbal: 4,
    resposta_motora: 5,
  });
  assert.equal(mod.total, 12);
  assert.equal(mod.severity, 'warning');

  const grave = evaluateScale(glasgowPayload, {
    abertura_ocular: 1,
    resposta_verbal: 2,
    resposta_motora: 2,
  });
  assert.equal(grave.total, 5);
  assert.equal(grave.severity, 'alert');
});

test('Validação de contraste WCAG AA (>= 4.5:1) para temas Claro e Escuro', () => {
  const pairs: Array<[string, string, string]> = [
    ['Light text on background', lightColors.text, lightColors.background],
    ['Light text on surface', lightColors.text, lightColors.surface],
    ['Light headerText on primary', lightColors.headerText, lightColors.primary],
    ['Light darkCardText on darkCard', lightColors.darkCardText, lightColors.darkCard],
    ['Button text #0B3D2E on accent', '#0B3D2E', lightColors.accent],
    ['Dark text on background', darkColors.text, darkColors.background],
    ['Dark text on surface', darkColors.text, darkColors.surface],
    ['Dark darkCardText on darkCard', darkColors.darkCardText, darkColors.darkCard],
  ];

  for (const [label, fg, bg] of pairs) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(
      ratio >= 4.5,
      `Contraste insuficiente em "${label}": ${ratio.toFixed(2)}:1`
    );
  }
});
