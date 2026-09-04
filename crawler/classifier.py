import re
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional, Tuple


class ClassificationProvider(ABC):
    """Abstract interface for classification providers (Rule-based, AI-based)."""

    @abstractmethod
    def classify(self, product_data: Dict[str, Any]) -> Dict[str, Any]:
        pass


class RuleClassifier(ClassificationProvider):
    """Taxonomic rule classifier matching keywords, regex, lines, categories, and flags."""

    KNOWN_LINES = [
        "Mamãe e Bebê", "Chronos", "Tododia", "Ekos", "Essencial",
        "Kaiak", "Una", "Faces", "Humor", "Homem", "Biografia",
        "Luna", "Ilía", "Sr N", "Fotoequilíbrio", "Plant", "Lumina",
        "Águas", "Kriska", "Naturé", "Sève", "Erva Doce", "Aquarela"
    ]

    CATEGORY_MAPPING = {
        "Perfumaria": [r"\bcol[ôo]nia\b", r"\bperfum\w*", r"\bparfum\b", r"\beau de toilette\b", r"\bdesodorante col[ôo]nia\b"],
        "Corpo e Banho": [r"\bhidratante\b", r"\bsabonete\b", r"\b[óo]leo corporal\b", r"\blo[çc][ãa]o\b", r"\bdesodorante\b", r"\bmanteiga corporal\b"],
        "Cabelos": [r"\bshampoo\b", r"\bcondicionador\b", r"\bm[áa]scara capilar\b", r"\bcreme para pentear\b", r"\bcabel\w*"],
        "Rosto": [r"\bchronos\b", r"\banti-idade\b", r"\bs[ée]rum\b", r"\bagua micelar\b", r"\bdemaquilante\b", r"\bprotetor solar facial\b", r"\blimpeza facial\b"],
        "Maquiagem": [r"\bbatom\b", r"\bbase\b", r"\br[íi]mel\b", r"\bm[áa]scara para c[íi]lios\b", r"\bsombra\b", r"\bl[áa]pis\b", r"\bcorretivo\b", r"\bblush\b", r"\bp[óo] compacto\b"],
        "Infantil": [r"\bmam[ãa]e e beb[êe]\b", r"\bnatur[é]\b", r"\bbeb[êe]\b", r"\binfantil\b", r"\bcrian[çc]a\b"]
    }

    def classify(self, product_data: Dict[str, Any]) -> Dict[str, Any]:
        name = (product_data.get("name_original") or "").strip()
        desc = (product_data.get("description") or "").strip()
        full_text = f"{name} {desc}".lower()

        is_refill = bool(re.search(r'\brefil\b', full_text, re.I))
        is_kit = bool(re.search(r'\bkit\b', full_text, re.I))
        is_combo = bool(re.search(r'\bcombo\b|\bconjunto\b', full_text, re.I))
        is_gift = bool(re.search(r'\bpresente\b|\bestojo\b', full_text, re.I))
        is_launch = bool(re.search(r'\blan[çc]amento\b|\bnovo\b', full_text, re.I))
        is_promotion = bool(product_data.get("is_promotion", False) or product_data.get("promotional_price"))

        # Determine primary product type slug
        if is_gift:
            product_type = "presente"
        elif is_kit:
            product_type = "kit"
        elif is_combo:
            product_type = "combo"
        elif is_refill:
            product_type = "refil"
        elif is_launch:
            product_type = "lancamento"
        elif is_promotion:
            product_type = "promocao"
        else:
            product_type = "produto"

        # Determine Line
        detected_line = None
        for line in self.KNOWN_LINES:
            pattern = rf'\b{re.escape(line.lower())}\b'
            if re.search(pattern, full_text):
                detected_line = line
                break

        # Determine Category
        detected_category = None
        for cat_name, patterns in self.CATEGORY_MAPPING.items():
            if any(re.search(pat, full_text, re.I) for pat in patterns):
                detected_category = cat_name
                break

        # Confidence calculation
        confidence = 0.9 if detected_category and detected_line else (0.75 if detected_category or detected_line else 0.5)

        return {
            "product_type": product_type,
            "line": detected_line,
            "category": detected_category,
            "is_kit": is_kit,
            "is_combo": is_combo,
            "is_gift": is_gift,
            "is_refill": is_refill,
            "is_promotion": is_promotion,
            "is_launch": is_launch,
            "classification_confidence": confidence,
            "classification_status": "automatic" if confidence >= 0.7 else "review"
        }
