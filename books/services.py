import logging

from django.conf import settings
from google import genai
from google.genai import errors, types

logger = logging.getLogger(__name__)

# Fallback order handles temporary capacity spikes (503), timeouts (504), or rate limits (429).
FALLBACK_GEMINI_MODELS = (
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.6-flash",
)
# Only retry transient/model-availability errors; fail fast on auth errors like 401/403.
RETRYABLE_STATUS_CODES = {404, 429, 500, 503, 504}
# Cap each model attempt at 10s so fallback finishes well within Gunicorn's 30s timeout.
PER_MODEL_TIMEOUT_MS = 10000


def get_gemini_recommendations(prompt: str) -> str:
    """Request book recommendations from the Google Gemini API with model fallback."""
    api_key = settings.GEMINI_API_KEY
    if not api_key:
        raise ValueError("GEMINI_API_KEY is not set in environment variables")

    primary_model = getattr(settings, "GEMINI_MODEL", "gemini-3.8-flash")
    # Preserve order while deduplicating if GEMINI_MODEL is already in FALLBACK_GEMINI_MODELS.
    candidate_models = list(dict.fromkeys([primary_model, *FALLBACK_GEMINI_MODELS]))

    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=PER_MODEL_TIMEOUT_MS),
    )
    last_error = None

    for model_name in candidate_models:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                # 4096 tokens accommodates thinking overhead plus 5 full book entries.
                config=types.GenerateContentConfig(max_output_tokens=4096),
            )
            return (response.text or "").strip() or "No response"
        except errors.APIError as exc:
            last_error = exc
            if exc.code not in RETRYABLE_STATUS_CODES:
                raise
            logger.warning(
                "Gemini model %s returned %s; trying next fallback model",
                model_name,
                exc.code,
            )
        except TimeoutError as exc:
            last_error = exc
            logger.warning(
                "Gemini model %s timed out; trying next fallback model",
                model_name,
            )

    raise last_error
