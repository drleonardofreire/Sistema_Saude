export interface ClinicalInterpretation {
  title: string;
  severity: 'normal' | 'warning' | 'alert';
  summary: string;
  details: string[];
  metrics: Array<{ label: string; value: string }>;
}

export function parseLocalizedNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function evaluateCalculator(
  slug: string,
  values: Record<string, string>
): ClinicalInterpretation {
  if (slug === 'gasometria-arterial') {
    const ph = parseLocalizedNumber(values.ph ?? '')!;
    const paco2 = parseLocalizedNumber(values.paco2 ?? '')!;
    const hco3 = parseLocalizedNumber(values.hco3 ?? '')!;
    const pao2 = parseLocalizedNumber(values.pao2 ?? '')!;
    const fio2 = parseLocalizedNumber(values.fio2 ?? '')!;
    const sao2 = parseLocalizedNumber(values.sao2 ?? '');

    const pfRatio = pao2 / (fio2 / 100);
    const details: string[] = [];
    let acidBaseLabel = 'Equilíbrio ácido-base preservado';
    let severity: 'normal' | 'warning' | 'alert' = 'normal';

    if (ph < 7.35) {
      severity = ph < 7.25 ? 'alert' : 'warning';
      if (paco2 > 45 && hco3 < 22) {
        acidBaseLabel = 'Acidose mista (respiratória e metabólica)';
        details.push('PaCO₂ elevado e HCO₃⁻ reduzido contribuindo para acidemia.');
      } else if (paco2 > 45) {
        const acuteExpectedHco3 = 24 + ((paco2 - 40) / 10) * 1;
        const chronicExpectedHco3 = 24 + ((paco2 - 40) / 10) * 3.5;
        const isAcute =
          Math.abs(hco3 - acuteExpectedHco3) <=
          Math.abs(hco3 - chronicExpectedHco3);
        acidBaseLabel = isAcute
          ? 'Acidose respiratória aguda'
          : 'Acidose respiratória com compensação metabólica';
        details.push(
          `HCO₃⁻ esperado (aguda): ~${acuteExpectedHco3.toFixed(1)} mEq/L | (crônica): ~${chronicExpectedHco3.toFixed(1)} mEq/L.`
        );
      } else if (hco3 < 22) {
        const winterMin = 1.5 * hco3 + 8 - 2;
        const winterMax = 1.5 * hco3 + 8 + 2;
        const compensated = paco2 >= winterMin && paco2 <= winterMax;
        acidBaseLabel = compensated
          ? 'Acidose metabólica compensada'
          : 'Acidose metabólica descompensada / distúrbio associado';
        details.push(
          `Fórmula de Winter — PaCO₂ esperada: ${winterMin.toFixed(1)} a ${winterMax.toFixed(1)} mmHg.`
        );
      } else {
        acidBaseLabel = 'Acidemia com padrão atípico';
        details.push('Correlacionar com ânion gap e quadro clínico.');
      }
    } else if (ph > 7.45) {
      severity = ph > 7.55 ? 'alert' : 'warning';
      if (paco2 < 35 && hco3 > 26) {
        acidBaseLabel = 'Alcalose mista (respiratória e metabólica)';
        details.push('PaCO₂ reduzido e HCO₃⁻ elevado contribuindo para alcalemia.');
      } else if (paco2 < 35) {
        const acuteExpectedHco3 = 24 - ((40 - paco2) / 10) * 2;
        const chronicExpectedHco3 = 24 - ((40 - paco2) / 10) * 5;
        const isAcute =
          Math.abs(hco3 - acuteExpectedHco3) <=
          Math.abs(hco3 - chronicExpectedHco3);
        acidBaseLabel = isAcute
          ? 'Alcalose respiratória aguda'
          : 'Alcalose respiratória com compensação metabólica';
        details.push(
          `HCO₃⁻ esperado (aguda): ~${acuteExpectedHco3.toFixed(1)} mEq/L | (crônica): ~${chronicExpectedHco3.toFixed(1)} mEq/L.`
        );
      } else if (hco3 > 26) {
        const expectedPaco2 = 40 + 0.7 * (hco3 - 24);
        acidBaseLabel =
          Math.abs(paco2 - expectedPaco2) <= 5
            ? 'Alcalose metabólica compensada'
            : 'Alcalose metabólica descompensada';
        details.push(`PaCO₂ esperada: ~${expectedPaco2.toFixed(1)} ± 5 mmHg.`);
      } else {
        acidBaseLabel = 'Alcalemia com padrão atípico';
      }
    } else if (paco2 > 45 && hco3 > 26) {
      severity = 'warning';
      acidBaseLabel = 'Distúrbio crônico compensado (pH normal)';
      details.push('PaCO₂ e HCO₃⁻ elevados sugerem compensação renal/respiratória.');
    } else if (paco2 < 35 && hco3 < 22) {
      severity = 'warning';
      acidBaseLabel = 'Distúrbio compensado com hipocapnia e HCO₃⁻ baixo';
      details.push('Avaliar acidose metabólica compensada vs. alcalose respiratória crônica.');
    } else {
      details.push('pH, PaCO₂ e HCO₃⁻ dentro da faixa fisiológica de referência.');
    }

    let pfLabel = 'Oxigenação preservada (P/F > 300)';
    if (pfRatio <= 100) {
      pfLabel = 'Hipoxemia grave (P/F ≤ 100)';
      severity = 'alert';
    } else if (pfRatio <= 200) {
      pfLabel = 'Hipoxemia moderada (P/F 101–200)';
      if (severity === 'normal') severity = 'warning';
    } else if (pfRatio <= 300) {
      pfLabel = 'Hipoxemia leve (P/F 201–300)';
      if (severity === 'normal') severity = 'warning';
    }
    details.push(`Oxigenação: ${pfLabel}.`);

    const metrics = [
      { label: 'Relação PaO₂/FiO₂', value: `${pfRatio.toFixed(0)} mmHg` },
      { label: 'pH / PaCO₂ / HCO₃⁻', value: `${ph.toFixed(2)} / ${paco2} / ${hco3}` },
    ];
    if (sao2 !== null) {
      metrics.push({ label: 'SaO₂ informada', value: `${sao2.toFixed(0)}%` });
    }

    return {
      title: acidBaseLabel,
      severity,
      summary: `${acidBaseLabel} • ${pfLabel}`,
      details,
      metrics,
    };
  }

  if (slug === 'peso-predito-vt') {
    const sexo = values.sexo === 'F' ? 'F' : 'M';
    const alturaCm = parseLocalizedNumber(values.altura_cm ?? '')!;
    const pbw =
      sexo === 'M'
        ? 50 + 0.91 * (alturaCm - 152.4)
        : 45.5 + 0.91 * (alturaCm - 152.4);

    const vt6 = pbw * 6;
    const vt7 = pbw * 7;
    const vt8 = pbw * 8;

    return {
      title: `Peso Predito: ${pbw.toFixed(1)} kg`,
      severity: 'normal',
      summary: `Alvo protetor (6–8 mL/kg): ${Math.round(vt6)} a ${Math.round(vt8)} mL`,
      details: [
        'Em SDRA ou pulmão agudamente lesionado, priorizar 6 mL/kg de peso predito.',
        'Monitorar pressão de platô (≤ 30 cmH₂O) e driving pressure (< 15 cmH₂O).',
      ],
      metrics: [
        { label: 'Peso Corporal Predito (PBW)', value: `${pbw.toFixed(1)} kg` },
        { label: 'Vt 6 mL/kg (protetor SDRA)', value: `${Math.round(vt6)} mL` },
        { label: 'Vt 7 mL/kg', value: `${Math.round(vt7)} mL` },
        { label: 'Vt 8 mL/kg (limite superior)', value: `${Math.round(vt8)} mL` },
      ],
    };
  }

  if (slug === 'indice-tobin') {
    const fr = parseLocalizedNumber(values.fr ?? '')!;
    const vtMl = parseLocalizedNumber(values.vt_ml ?? '')!;
    const irrs = fr / (vtMl / 1000);
    const favorable = irrs <= 105;

    return {
      title: favorable
        ? 'IRRS favorável ao desmame'
        : 'IRRS elevado — maior risco de falha',
      severity: favorable ? 'normal' : 'alert',
      summary: `Índice de Tobin: ${irrs.toFixed(1)} irpm/L`,
      details: [
        favorable
          ? 'Valor ≤ 105 irpm/L sugere boa probabilidade de sucesso no Teste de Respiração Espontânea (TRE).'
          : 'Valor > 105 irpm/L indica respiração rápida e superficial e maior risco de falha no desmame.',
      ],
      metrics: [
        { label: 'IRRS (FR / Vt)', value: `${irrs.toFixed(1)} irpm/L` },
        { label: 'Ponto de corte', value: '≤ 105 irpm/L' },
      ],
    };
  }

  return {
    title: 'Resultado calculado',
    severity: 'normal',
    summary: 'Valores processados com sucesso.',
    details: [],
    metrics: [],
  };
}

export interface ScaleEvaluation {
  total: number;
  label: string;
  severity: 'normal' | 'warning' | 'alert';
}

export function evaluateScale(
  payload: Record<string, any>,
  selections: Record<string, number>
): ScaleEvaluation {
  const total = Object.values(selections).reduce((acc, val) => acc + val, 0);
  const classifications: Array<{
    min?: number;
    max?: number;
    label: string;
    severity?: 'normal' | 'warning' | 'alert';
  }> = payload.classifications ?? [];

  const matched = classifications.find((c) => {
    const minOk = c.min === undefined || total >= c.min;
    const maxOk = c.max === undefined || total <= c.max;
    return minOk && maxOk;
  });

  return {
    total,
    label: matched?.label ?? `Pontuação total: ${total}`,
    severity: matched?.severity ?? 'normal',
  };
}
