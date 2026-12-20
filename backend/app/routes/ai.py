"""AI Routes - AI assistant endpoints"""

from fastapi import APIRouter, HTTPException
from google import genai
from google.genai import types
from app.database import get_supabase
from app.models import AIMessage, AIResponse
from app.config import settings

router = APIRouter()

# Free-tier Gemini model for the AI chat.
GEMINI_MODEL = "gemini-2.0-flash"

FARMER_PROMPT = """You are an expert agriculture advisor.
Help farmers with: crop selection, soil health, pest control, irrigation, and livestock care.
Give practical, clear, step-by-step advice. Keep responses concise and actionable."""

CUSTOMER_PROMPT = """You are a food transparency assistant.
Given product data (location, farming method, harvest date),
explain how the product was grown and why it's trustworthy.
Build confidence in the customer. Keep responses concise."""

# Max listings passed to Gemini as prompt context, so the prompt stays bounded.
MAX_CONTEXT_PRODUCTS = 30

PRODUCT_CONTEXT_TEMPLATE = """
Current marketplace listings (prompt context, not RAG — these are the
products actually listed right now; only name products from this list, with
their listed prices. If asked about a product that is not listed, say it is
not currently available in the marketplace):
{products}
"""


def _format_product_context(products) -> str:
    """One short line per product: name, price, category, location, method, harvest."""
    lines = []
    for p in products:
        lines.append(
            f"- {p.get('name')}: ${float(p.get('price', 0)):.2f}, "
            f"{p.get('category')}, {p.get('location')}, "
            f"{p.get('farming_method')}, harvested {p.get('harvest_date')}"
        )
    return "\n".join(lines)


async def _fetch_product_context():
    """Fetch the current marketplace products for the Gemini prompt.

    Returns (context_block, product_count). Returns ("", 0) when the
    marketplace is empty or unreachable, so a product-fetch failure never
    blocks the AI answer — the chat just falls back to generic advice.
    """
    try:
        supabase = get_supabase()
        response = supabase.table("products").select("*").execute()
        products = (response.data or [])[:MAX_CONTEXT_PRODUCTS]
    except Exception:
        return "", 0
    if not products:
        return "", 0
    return (
        PRODUCT_CONTEXT_TEMPLATE.format(products=_format_product_context(products)),
        len(products),
    )


@router.post("/ai/chat", response_model=AIResponse)
async def chat_with_ai(message: AIMessage):
    """Chat with AI farming advisor, with the current marketplace listings
    passed to Gemini as prompt context."""
    product_context, product_count = await _fetch_product_context()

    if not settings.gemini_api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not set in .env")

    try:
        client = genai.Client(api_key=settings.gemini_api_key)

        system_prompt = FARMER_PROMPT if message.mode == "farmer" else CUSTOMER_PROMPT
        if product_context:
            system_prompt += product_context

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=message.message,
            config=types.GenerateContentConfig(system_instruction=system_prompt),
        )

        tokens_used = 0
        if response.usage_metadata is not None:
            tokens_used = response.usage_metadata.total_token_count or 0

        return AIResponse(
            response=response.text or "",
            tokens_used=tokens_used,
            products_in_context=product_count,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
