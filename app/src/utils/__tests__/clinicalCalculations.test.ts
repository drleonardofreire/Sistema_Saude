import assert from 'node:assert/strict';
import test from 'node:test';

import { darkColors, lightColors } from '../../theme/colors.ts';
import {
  evaluateCalculator,
  evaluateScale,
  parseLocalizedNumber,
  validateCalculatorInputs,
} from '../clinicalCalculations.ts';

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

test('Gasometria Arterial: valores normais e relação PaO2/FiO2', () => {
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

test('Gasometria Arterial: acidose respiratória aguda e hipoxemia', () => {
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

test('Gasometria Arterial: acidose metabólica e alcalose respiratória', () => {
  const metAcid = evaluateCalculator('gasometria-arterial', {
    ph: '7.30',
    paco2: '26',
    hco3: '12',
    pao2: '90',
    fio2: '21',
  });
  assert.equal(metAcid.title, 'Acidose metabólica compensada');

  const respAlk = evaluateCalculator('gasometria-arterial', {
    ph: '7.52',
    paco2: '26',
    hco3: '21',
    pao2: '98',
    fio2: '21',
  });
  assert.equal(respAlk.title, 'Alcalose respiratória aguda');
});

test('Gasometria Arterial: rejeita valores fora da faixa fisiológica (ex.: pH = 12)', () => {
  const errors = validateCalculatorInputs(
    [
      {
        key: 'ph',
        label: 'pH arterial',
        type: 'number',
        min: 6.5,
        max: 8.0,
        required: true,
      },
    ],
    { ph: '12' }
  );
  assert.ok(errors.ph);
  assert.ok(errors.ph.includes('8'));
});

test('Peso Predito / Vt (ARDSNet): masculino e feminino com 6, 7 e 8 mL/kg', () => {
  const male = evaluateCalculator('peso-predito-vt', {
    sexo: 'M',
    altura_cm: '175',
  });
  assert.equal(male.title, 'Peso Predito: 70.6 kg');
  assert.equal(male.metrics[1].value, '423 mL');
  assert.equal(male.metrics[2].value, '494 mL');
  assert.equal(male.metrics[3].value, '565 mL');

  const female = evaluateCalculator('peso-predito-vt', {
    sexo: 'F',
    altura_cm: '160',
  });
  assert.equal(female.title, 'Peso Predito: 52.4 kg');
  assert.equal(female.metrics[1].value, '314 mL');
  assert.equal(female.metrics[2].value, '367 mL');
  assert.equal(female.metrics[3].value, '419 mL');
});

test('Índice de Tobin (IRRS): abaixo e acima do ponto de corte 105', () => {
  const ok = evaluateCalculator('indice-tobin', { fr: '20', vt_ml: '500' });
  assert.equal(ok.severity, 'normal');
  assert.ok(ok.summary.includes('40.0 irpm/L'));

  const risk = evaluateCalculator('indice-tobin', { fr: '35', vt_ml: '250' });
  assert.equal(risk.severity, 'alert');
  assert.ok(risk.summary.includes('140.0 irpm/L'));
});

test('Escala de Glasgow: pontuação mínima (3), intermediária e máxima (15)', () => {
  const glasgowPayload = {
    classifications: [
      { min: 13, max: 15, label: 'Comprometimento leve', severity: 'normal' },
      { min: 9, max: 12, label: 'Comprometimento moderado', severity: 'warning' },
      { min: 3, max: 8, label: 'Comprometimento grave', severity: 'alert' },
    ],
  };

  const min = evaluateScale(glasgowPayload, {
    abertura_ocular: 1,
    resposta_verbal: 1,
    resposta_motora: 1,
  });
  assert.equal(min.total, 3);
  assert.equal(min.severity, 'alert');

  const mid = evaluateScale(glasgowPayload, {
    abertura_ocular: 3,
    resposta_verbal: 4,
    resposta_motora: 5,
  });
  assert.equal(mid.total, 12);
  assert.equal(mid.severity, 'warning');

  const max = evaluateScale(glasgowPayload, {
    abertura_ocular: 4,
    resposta_verbal: 5,
    resposta_motora: 6,
  });
  assert.equal(max.total, 15);
  assert.equal(max.severity, 'normal');
});

test('Escala MRC: soma dos 6 grupos bilaterais (0-60) e alerta < 48', () => {
  const mrcPayload = {
    classifications: [
      { min: 48, max: 60, label: 'Força muscular preservada (MRC >= 48)', severity: 'normal' },
      { min: 36, max: 47, label: 'Fraqueza muscular adquirida na UTI (MRC < 48)', severity: 'warning' },
      { min: 0, max: 35, label: 'Fraqueza muscular grave adquirida na UTI (MRC < 36)', severity: 'alert' },
    ],
  };

  const weak = evaluateScale(mrcPayload, {
    g1: 3, g2: 3, g3: 4, g4: 4, g5: 4, g6: 4,
    g7: 3, g8: 3, g9: 4, g10: 4, g11: 4, g12: 4,
  });
  assert.equal(weak.total, 44);
  assert.equal(weak.severity, 'warning');

  const normal = evaluateScale(mrcPayload, {
    g1: 5, g2: 5, g3: 5, g4: 5, g5: 5, g6: 5,
    g7: 4, g8: 4, g9: 4, g10: 4, g11: 4, g12: 4,
  });
  assert.equal(normal.total, 54);
  assert.equal(normal.severity, 'normal');
});

test('Validação de contraste WCAG AA (>= 4.5:1) para temas Claro e Escuro', () => {
  const pairs: Array<[string, string, string]> = [
    ['Botão primário #0B3D2E em #22C55E', '#0B3D2E', lightColors.accent],
    ['Selo âmbar claro #78350F em #F4F8F5', '#78350F', lightColors.background],
    ['Light text em background', lightColors.text, lightColors.background],
    ['Light text em surface', lightColors.text, lightColors.surface],
    ['Light headerText em primary', lightColors.headerText, lightColors.primary],
    ['Dark text em background', darkColors.text, darkColors.background],
    ['Dark text em surface', darkColors.text, darkColors.surface],
    ['Selo âmbar escuro #FDE68A em #0E2920', '#FDE68A', darkColors.surface],
  ];

  for (const [label, fg, bg] of pairs) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(
      ratio >= 4.5,
      `Contraste insuficiente em "${label}": ${ratio.toFixed(2)}:1`
    );
  }
});
