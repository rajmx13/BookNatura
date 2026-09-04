import pytest
from crawler.classifier import RuleClassifier
from crawler.quality import DataQualityScorer


def test_rule_classifier_refill():
    classifier = RuleClassifier()
    res = classifier.classify({
        "name_original": "Refil Sabonete Líquido Tododia Algodão 300 ml",
        "description": "Economize com o refil sustentável."
    })
    assert res["is_refill"] is True
    assert res["product_type"] == "refil"
    assert res["line"] == "Tododia"
    assert res["category"] == "Corpo e Banho"


def test_rule_classifier_kit():
    classifier = RuleClassifier()
    res = classifier.classify({
        "name_original": "Kit Essencial Masculino Deo Parfum + Desodorante",
        "description": "Acompanha bolsa especial."
    })
    assert res["is_kit"] is True
    assert res["product_type"] == "kit"
    assert res["line"] == "Essencial"
    assert res["category"] == "Perfumaria"


def test_quality_scorer():
    full_data = {
        "product_code": "92786",
        "name_original": "Água de Colônia infantil 0 a 3 anos Mamãe e Bebê 100 ml",
        "image_url": "https://cdn.brcatalogos.com.br/o/sample.webp",
        "price": 106.90,
        "category": "Perfumaria",
        "brand": "Natura",
        "line": "Mamãe e Bebê",
        "description": "Formulada para bebês de 0 a 3 anos...",
        "catalog_name": "Revista Natura Ciclo 14/2026",
        "catalog_page": "158"
    }
    score = DataQualityScorer.calculate_score(full_data)
    assert score == 100
    assert not DataQualityScorer.is_flagged_for_review(score)

    partial_data = {
        "name_original": "Produto Teste Incompleto"
    }
    partial_score = DataQualityScorer.calculate_score(partial_data)
    assert partial_score == 20
    assert DataQualityScorer.is_flagged_for_review(partial_score)
