"""Compatibility import for callers of the original Claude service module."""

from app.services.anthropic_service import (
    get_complete_the_look as get_complete_the_look,
)
from app.services.anthropic_service import (
    get_style_advice as get_style_advice,
)
