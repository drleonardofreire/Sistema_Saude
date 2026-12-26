"""Script idempotente de seed clínico para o MVP do Jaleco Digital.

Uso no Windows (PowerShell) dentro de /backend:
    python -m app.db.seed_content
"""

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.models.content import ContentItem, ContentType, ContentVersion

SEED_ITEMS: list[dict[str, Any]] = [
    {
        "slug": "gasometria-arterial",
        "type": ContentType.CALCULATOR.value,
        "category": "Gasometria",
        "title": "Gasometria Arterial",
        "subtitle": "Equilíbrio ácido-base, compensação e relação PaO₂/FiO₂",
        "clinical_reference": (
            "II Consenso Brasileiro de Ventilação Mecânica / AMIB; "
            "Diretrizes Brasileiras de Ventilação Mecânica (2013/2024); "
            "Definição de Berlim para SDRA (JAMA, 2012)."
        ),
        "version": 1,
        "is_mvp": True,
        "is_active": True,
        "payload": {
            "kind": "calculator",
            "formula_id": "arterial_blood_gas",
            "inputs": [
                {
                    "key": "ph",
                    "label": "pH arterial",
                    "unit": "",
                    "type": "number",
                    "min": 6.5,
                    "max": 8.0,
                    "step": 0.01,
                    "required": True,
                    "reference": "7,35 – 7,45",
                },
                {
                    "key": "paco2",
                    "label": "PaCO₂",
                    "unit": "mmHg",
                    "type": "number",
                    "min": 10,
                    "max": 150,
                    "step": 0.5,
                    "required": True,
                    "reference": "35 – 45 mmHg",
                },
                {
                    "key": "hco3",
                    "label": "HCO₃⁻",
                    "unit": "mEq/L",
                    "type": "number",
                    "min": 2,
                    "max": 60,
                    "step": 0.5,
                    "required": True,
                    "reference": "22 – 26 mEq/L",
                },
                {
                    "key": "pao2",
                    "label": "PaO₂",
                    "unit": "mmHg",
                    "type": "number",
                    "min": 20,
                    "max": 600,
                    "step": 1,
                    "required": True,
                    "reference": "80 – 100 mmHg",
                },
                {
                    "key": "fio2",
                    "label": "FiO₂",
                    "unit": "%",
                    "type": "number",
                    "min": 21,
                    "max": 100,
                    "step": 1,
                    "required": True,
                    "reference": "21% (ar ambiente)",
                },
                {
                    "key": "sao2",
                    "label": "SaO₂",
                    "unit": "%",
                    "type": "number",
                    "min": 30,
                    "max": 100,
                    "step": 1,
                    "required": False,
                    "reference": "95 – 100%",
                },
            ],
            "interpretation_rules": {
                "ph_normal": {"min": 7.35, "max": 7.45},
                "paco2_normal": {"min": 35, "max": 45},
                "hco3_normal": {"min": 22, "max": 26},
                "acid_base_patterns": [
                    "Acidose respiratória (aguda ou crônica/compensada)",
                    "Alcalose respiratória (aguda ou crônica/compensada)",
                    "Acidose metabólica (descompensada ou compensada - Fórmula de Winter)",
                    "Alcalose metabólica (descompensada ou compensada)",
                    "Distúrbio misto",
                ],
                "pf_ratio": {
                    "formula": "pao2 / (fio2 / 100)",
                    "unit": "mmHg",
                    "thresholds": [
                        {"min": 300.01, "label": "Oxigenação preservada", "severity": "normal"},
                        {"min": 200.01, "max": 300, "label": "Hipoxemia leve (P/F 201–300)", "severity": "warning"},
                        {"min": 100.01, "max": 200, "label": "Hipoxemia moderada (P/F 101–200)", "severity": "warning"},
                        {"max": 100, "label": "Hipoxemia grave (P/F ≤ 100)", "severity": "alert"},
                    ],
                },
            },
        },
    },
    {
        "slug": "peso-predito-vt",
        "type": ContentType.CALCULATOR.value,
        "category": "Ventilação Mecânica",
        "title": "Peso Predito e Volume Corrente Protetor",
        "subtitle": "Cálculo de PBW (ARDSNet) e alvo de Vt entre 6 e 8 mL/kg",
        "clinical_reference": (
            "ARDS Network (NEJM, 2000); Diretrizes Brasileiras de Ventilação "
            "Mecânica (AMIB/SBPT) — Ventilação Protetora."
        ),
        "version": 1,
        "is_mvp": True,
        "is_active": True,
        "payload": {
            "kind": "calculator",
            "formula_id": "predicted_body_weight_vt",
            "inputs": [
                {
                    "key": "sexo",
                    "label": "Sexo biológico",
                    "type": "select",
                    "required": True,
                    "options": [
                        {"label": "Masculino", "value": "M"},
                        {"label": "Feminino", "value": "F"},
                    ],
                },
                {
                    "key": "altura_cm",
                    "label": "Altura",
                    "unit": "cm",
                    "type": "number",
                    "min": 120,
                    "max": 230,
                    "step": 1,
                    "required": True,
                },
            ],
            "formulas": {
                "pbw_male": "50 + 0.91 * (altura_cm - 152.4)",
                "pbw_female": "45.5 + 0.91 * (altura_cm - 152.4)",
                "vt_targets_ml_per_kg": [6, 7, 8],
            },
            "clinical_notes": [
                "Em SDRA, priorizar 6 mL/kg de peso predito.",
                "Manter pressão de platô ≤ 30 cmH₂O e driving pressure < 15 cmH₂O.",
            ],
        },
    },
    {
        "slug": "indice-tobin",
        "type": ContentType.CALCULATOR.value,
        "category": "Índices Preditivos",
        "title": "Índice de Tobin (IRRS)",
        "subtitle": "Índice de Respiração Rápida e Superficial (FR / Vt em litros)",
        "clinical_reference": (
            "Yang KL, Tobin MJ. A prospective study of indexes predicting the "
            "outcome of trials of weaning from mechanical ventilation. NEJM, 1991."
        ),
        "version": 1,
        "is_mvp": True,
        "is_active": True,
        "payload": {
            "kind": "calculator",
            "formula_id": "tobin_rsbi",
            "inputs": [
                {
                    "key": "fr",
                    "label": "Frequência Respiratória (FR)",
                    "unit": "irpm",
                    "type": "number",
                    "min": 4,
                    "max": 80,
                    "step": 1,
                    "required": True,
                },
                {
                    "key": "vt_ml",
                    "label": "Volume Corrente (Vt)",
                    "unit": "mL",
                    "type": "number",
                    "min": 50,
                    "max": 2000,
                    "step": 10,
                    "required": True,
                },
            ],
            "formula": "fr / (vt_ml / 1000)",
            "unit": "irpm/L",
            "thresholds": [
                {
                    "max": 105,
                    "label": "Favorável ao desmame (IRRS ≤ 105)",
                    "severity": "normal",
                },
                {
                    "min": 105.01,
                    "label": "Maior risco de falha no desmame (IRRS > 105)",
                    "severity": "alert",
                },
            ],
        },
    },
    {
        "slug": "escala-glasgow",
        "type": ContentType.SCALE.value,
        "category": "Neurológica",
        "title": "Escala de Coma de Glasgow",
        "subtitle": "Avaliação do nível de consciência (3 a 15 pontos)",
        "clinical_reference": (
            "Teasdale G, Jennett B. Assessment of coma and impaired consciousness. "
            "Lancet, 1974; Atualização Glasgow Coma Scale (2014)."
        ),
        "version": 1,
        "is_mvp": True,
        "is_active": True,
        "payload": {
            "kind": "scale",
            "score_range": {"min": 3, "max": 15},
            "domains": [
                {
                    "key": "abertura_ocular",
                    "label": "Abertura Ocular",
                    "options": [
                        {"score": 4, "label": "Espontânea"},
                        {"score": 3, "label": "Ao estímulo verbal"},
                        {"score": 2, "label": "À pressão / estímulo doloroso"},
                        {"score": 1, "label": "Ausente"},
                    ],
                },
                {
                    "key": "resposta_verbal",
                    "label": "Resposta Verbal",
                    "options": [
                        {"score": 5, "label": "Orientada"},
                        {"score": 4, "label": "Confusa"},
                        {"score": 3, "label": "Palavras inapropriadas"},
                        {"score": 2, "label": "Sons incompreensíveis"},
                        {"score": 1, "label": "Ausente"},
                    ],
                },
                {
                    "key": "resposta_motora",
                    "label": "Resposta Motora",
                    "options": [
                        {"score": 6, "label": "Obedece a comandos"},
                        {"score": 5, "label": "Localiza estímulo doloroso"},
                        {"score": 4, "label": "Flexão normal (retirada)"},
                        {"score": 3, "label": "Flexão anormal (decorticação)"},
                        {"score": 2, "label": "Extensão anormal (descerebração)"},
                        {"score": 1, "label": "Ausente"},
                    ],
                },
            ],
            "classifications": [
                {"min": 13, "max": 15, "label": "Comprometimento leve", "severity": "normal"},
                {"min": 9, "max": 12, "label": "Comprometimento moderado", "severity": "warning"},
                {"min": 3, "max": 8, "label": "Comprometimento grave (considerar proteção de via aérea)", "severity": "alert"},
            ],
        },
    },
    {
        "slug": "escala-mrc",
        "type": ContentType.SCALE.value,
        "category": "Funcional",
        "title": "Escala de Força Muscular MRC",
        "subtitle": "Medical Research Council Sum-Score (0 a 60 pontos)",
        "clinical_reference": (
            "De Jonghe B et al. Paresis acquired in the intensive care unit: "
            "a prospective multicenter study. JAMA, 2002; Kress JP, Hall JB (NEJM, 2014)."
        ),
        "version": 1,
        "is_mvp": True,
        "is_active": True,
        "payload": {
            "kind": "scale",
            "score_range": {"min": 0, "max": 60},
            "grade_scale": [
                {"score": 0, "label": "0 — Nenhuma contração visível ou palpável"},
                {"score": 1, "label": "1 — Contração visível/palpável sem movimento"},
                {"score": 2, "label": "2 — Movimento ativo sem vencer a gravidade"},
                {"score": 3, "label": "3 — Movimento ativo contra a gravidade"},
                {"score": 4, "label": "4 — Movimento contra gravidade e alguma resistência"},
                {"score": 5, "label": "5 — Força normal contra resistência máxima"},
            ],
            "domains": [
                {"key": "ombro_direito", "label": "Abdução de ombro — Direito", "min": 0, "max": 5},
                {"key": "ombro_esquerdo", "label": "Abdução de ombro — Esquerdo", "min": 0, "max": 5},
                {"key": "cotovelo_direito", "label": "Flexão de cotovelo — Direito", "min": 0, "max": 5},
                {"key": "cotovelo_esquerdo", "label": "Flexão de cotovelo — Esquerdo", "min": 0, "max": 5},
                {"key": "punho_direito", "label": "Extensão de punho — Direito", "min": 0, "max": 5},
                {"key": "punho_esquerdo", "label": "Extensão de punho — Esquerdo", "min": 0, "max": 5},
                {"key": "quadril_direito", "label": "Flexão de quadril — Direito", "min": 0, "max": 5},
                {"key": "quadril_esquerdo", "label": "Flexão de quadril — Esquerdo", "min": 0, "max": 5},
                {"key": "joelho_direito", "label": "Extensão de joelho — Direito", "min": 0, "max": 5},
                {"key": "joelho_esquerdo", "label": "Extensão de joelho — Esquerdo", "min": 0, "max": 5},
                {"key": "tornozelo_direito", "label": "Dorsiflexão de tornozelo — Direito", "min": 0, "max": 5},
                {"key": "tornozelo_esquerdo", "label": "Dorsiflexão de tornozelo — Esquerdo", "min": 0, "max": 5},
            ],
            "classifications": [
                {"min": 48, "max": 60, "label": "Força muscular preservada (MRC ≥ 48)", "severity": "normal"},
                {"min": 36, "max": 47, "label": "Fraqueza muscular adquirida na UTI (MRC < 48)", "severity": "warning"},
                {"min": 0, "max": 35, "label": "Fraqueza muscular grave adquirida na UTI (MRC < 36)", "severity": "alert"},
            ],
        },
    },
    {
        "slug": "escala-borg-modificada",
        "type": ContentType.SCALE.value,
        "category": "Respiratória",
        "title": "Escala de Borg Modificada (CR10)",
        "subtitle": "Percepção subjetiva de dispneia e esforço físico (0 a 10)",
        "clinical_reference": (
            "Borg GA. Psychophysical bases of perceived exertion. "
            "Med Sci Sports Exerc, 1982; Diretrizes de Reabilitação Pulmonar (SBPT)."
        ),
        "version": 1,
        "is_mvp": True,
        "is_active": True,
        "payload": {
            "kind": "scale",
            "score_range": {"min": 0, "max": 10},
            "domains": [
                {
                    "key": "borg_cr10",
                    "label": "Intensidade da dispneia / esforço",
                    "options": [
                        {"score": 0, "label": "0 — Nenhuma"},
                        {"score": 0.5, "label": "0,5 — Muito, muito leve (apenas perceptível)"},
                        {"score": 1, "label": "1 — Muito leve"},
                        {"score": 2, "label": "2 — Leve"},
                        {"score": 3, "label": "3 — Moderada"},
                        {"score": 4, "label": "4 — Pouco intensa"},
                        {"score": 5, "label": "5 — Intensa (forte)"},
                        {"score": 6, "label": "6 — Intensa a muito intensa"},
                        {"score": 7, "label": "7 — Muito intensa"},
                        {"score": 8, "label": "8 — Muito intensa a máxima"},
                        {"score": 9, "label": "9 — Muito, muito intensa (quase máxima)"},
                        {"score": 10, "label": "10 — Máxima (insuportável)"},
                    ],
                }
            ],
            "classifications": [
                {"min": 0, "max": 2, "label": "Esforço / dispneia leve", "severity": "normal"},
                {"min": 2.5, "max": 5, "label": "Zona alvo habitual de treino (moderada a intensa)", "severity": "warning"},
                {"min": 5.5, "max": 10, "label": "Dispneia / esforço muito intenso — monitorar sinais de fadiga", "severity": "alert"},
            ],
        },
    },
]

MODULE_VERSIONS: list[dict[str, Any]] = [
    {"module_type": ContentType.CALCULATOR.value, "version": 1},
    {"module_type": ContentType.SCALE.value, "version": 1},
]


def seed_content(db: Session) -> dict[str, int]:
    """Executa upsert idempotente dos itens clínicos e versões de módulo."""
    now = datetime.now(timezone.utc)
    stats = {
        "items_inserted": 0,
        "items_updated": 0,
        "versions_inserted": 0,
        "versions_updated": 0,
    }

    for item_data in SEED_ITEMS:
        existing_item = db.scalar(
            select(ContentItem).where(ContentItem.slug == item_data["slug"])
        )
        if existing_item is None:
            db.add(ContentItem(**item_data, updated_at=now))
            stats["items_inserted"] += 1
        else:
            existing_item.type = item_data["type"]
            existing_item.category = item_data["category"]
            existing_item.title = item_data["title"]
            existing_item.subtitle = item_data["subtitle"]
            existing_item.payload = item_data["payload"]
            existing_item.clinical_reference = item_data["clinical_reference"]
            existing_item.version = item_data["version"]
            existing_item.is_mvp = item_data["is_mvp"]
            existing_item.is_active = item_data["is_active"]
            existing_item.updated_at = now
            stats["items_updated"] += 1

    for version_data in MODULE_VERSIONS:
        existing_version = db.scalar(
            select(ContentVersion).where(
                ContentVersion.module_type == version_data["module_type"]
            )
        )
        if existing_version is None:
            db.add(ContentVersion(**version_data, updated_at=now))
            stats["versions_inserted"] += 1
        else:
            existing_version.version = version_data["version"]
            existing_version.updated_at = now
            stats["versions_updated"] += 1

    db.commit()
    return stats


def main() -> None:
    """Ponto de entrada CLI do seed clínico."""
    with SessionLocal() as db:
        stats = seed_content(db)

    print("=== Seed Clínico Jaleco Digital (MVP) ===")
    print(f"ContentItem   -> inseridos: {stats['items_inserted']} | atualizados: {stats['items_updated']}")
    print(f"ContentVersion -> inseridos: {stats['versions_inserted']} | atualizados: {stats['versions_updated']}")


if __name__ == "__main__":
    main()
