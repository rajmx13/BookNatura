import re
import unicodedata
from typing import Tuple, Optional


class ProductNormalizer:
    """Normalizes product text, volumes, units, and codes according to specification."""

    VOLUME_REGEX = re.compile(
        r'(\d+(?:[,\.]\d+)?)\s*(ml|l|g|kg|mg|un|unidades?|fl\.?\s*oz)\b',
        re.IGNORECASE
    )

    @staticmethod
    def remove_accents(text: str) -> str:
        if not text:
            return ""
        nfkd = unicodedata.normalize('NFKD', text)
        return "".join([c for c in nfkd if not unicodedata.combining(c)])

    @classmethod
    def normalize_name(cls, text: str) -> str:
        if not text:
            return ""
        # Remove accents
        clean = cls.remove_accents(text)
        # Convert to lowercase
        clean = clean.lower()
        # Standardize volume representations
        clean = re.sub(r'(\d+)\s*ml\b', r'\1 ml', clean)
        clean = re.sub(r'(\d+)\s*g\b', r'\1 g', clean)
        clean = re.sub(r'(\d+)\s*l\b', r'\1 l', clean)
        # Remove special punctuation except alphanumeric and single dashes/spaces
        clean = re.sub(r'[^a-z0-9\s\-]', ' ', clean)
        # Collapse whitespace
        clean = re.sub(r'\s+', ' ', clean).strip()
        return clean

    @classmethod
    def extract_volume_and_unit(cls, text: str) -> Tuple[Optional[str], Optional[str]]:
        if not text:
            return None, None
        match = cls.VOLUME_REGEX.search(text)
        if match:
            raw_vol = match.group(1).replace(',', '.')
            unit = match.group(2).lower()
            if unit in ('l', 'litro', 'litros'):
                unit = 'L'
            elif unit in ('ml',):
                unit = 'ml'
            elif unit in ('g', 'gr'):
                unit = 'g'
            elif unit in ('kg',):
                unit = 'kg'
            return f"{raw_vol} {unit}", unit
        return None, None

    @staticmethod
    def clean_code(raw_code: str) -> Optional[str]:
        if not raw_code:
            return None
        match = re.search(r'\b(\d{4,7})\b', str(raw_code))
        return match.group(1) if match else None

    @staticmethod
    def parse_price(price_str: str) -> Optional[float]:
        if not price_str:
            return None
        # Example: 'R$ 106,90' or '106.90' or 'R$ 1.250,50'
        cleaned = re.sub(r'[^\d,\.]', '', price_str)
        if not cleaned:
            return None
        if ',' in cleaned and '.' in cleaned:
            # e.g. 1.250,50
            cleaned = cleaned.replace('.', '').replace(',', '.')
        elif ',' in cleaned:
            # e.g. 106,90
            cleaned = cleaned.replace(',', '.')
        try:
            return float(cleaned)
        except ValueError:
            return None
