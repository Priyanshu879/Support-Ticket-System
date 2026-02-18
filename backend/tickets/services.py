import json
import logging

import google.generativeai as genai
from django.conf import settings

logger = logging.getLogger(__name__)

# Valid values — must match model choices exactly
VALID_CATEGORIES = {'billing', 'technical', 'account', 'general'}
VALID_PRIORITIES = {'low', 'medium', 'high', 'critical'}

CLASSIFICATION_PROMPT = """
You are a support ticket classifier for a software company.

Given a support ticket description, return exactly one category and one priority level.

CATEGORIES:
- billing    : Payment issues, invoices, charges, refunds, subscription problems
- technical  : Bugs, errors, crashes, API failures, performance issues, integrations
- account    : Login problems, password resets, permissions, profile, account access
- general    : Anything that does not clearly fit the above categories

PRIORITY LEVELS:
- low      : Minor inconvenience, no urgency, cosmetic issue or general question
- medium   : Moderate impact, a workaround exists, not immediately time-sensitive
- high     : Significant impact on productivity or users, needs prompt attention
- critical : System down, data loss, security breach, or business-critical blocker

Respond ONLY with a valid JSON object in this exact format:
{"category": "<category>", "priority": "<priority>"}

Do not include any explanation, markdown formatting, or extra text.
""".strip()


def classify_ticket(description: str) -> dict:
    """
    Classify a ticket description using Google Gemini.

    Returns a dict with 'suggested_category' and 'suggested_priority'.
    Returns null values on any failure so the ticket system keeps working.
    """
    null_result = {'suggested_category': None, 'suggested_priority': None}

    if not settings.GEMINI_API_KEY:
        logger.warning("GEMINI_API_KEY is not configured. Skipping LLM classification.")
        return null_result

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)

        model = genai.GenerativeModel(
            model_name='gemini-2.0-flash',
            generation_config=genai.types.GenerationConfig(
                response_mime_type='application/json',
                temperature=0,
                max_output_tokens=100,
            ),
        )

        prompt = f"{CLASSIFICATION_PROMPT}\n\nTicket description:\n{description.strip()}"
        response = model.generate_content(prompt)

        text = response.text if response.text else ''
        if not text.strip():
            block_reason = getattr(response.prompt_feedback, 'block_reason', 'unknown')
            logger.warning("Gemini returned empty response. Block reason: %s", block_reason)
            return null_result

        data = json.loads(text)
        category = data.get('category')
        priority = data.get('priority')

        return {
            'suggested_category': category if category in VALID_CATEGORIES else None,
            'suggested_priority': priority if priority in VALID_PRIORITIES else None,
        }

    except Exception:
        logger.exception("LLM classification failed.")
        return null_result
