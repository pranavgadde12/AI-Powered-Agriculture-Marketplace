"""AI Routes - AI assistant endpoints"""

import anthropic
from fastapi import APIRouter, HTTPException
from app.database import get_supabase
from app.models import AIMessage, AIResponse
from app.config import settings

router = APIRouter()

FARMER_PROMPT = """You are an expert agriculture advisor.
Help farmers with: crop selection, soil health, pest control, irrigation, and livestock care.
Give practical, clear, step-by-step advice. Keep responses concise and actionable."""

CUSTOMER_PROMPT = """You are a food transparency assistant.
Given product data (location, farming method, harvest date),
explain how the product was grown and why it's trustworthy.
Build confidence in the customer. Keep responses concise."""

# Max listings passed to Claude as prompt context, so the prompt stays bounded.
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
    """Fetch the current marketplace products for the Claude prompt.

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
    passed to Claude as prompt context."""
    product_context, product_count = await _fetch_product_context()

    if not settings.anthropic_api_key:
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY not set in .env")

    try:
        client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

        system_prompt = FARMER_PROMPT if message.mode == "farmer" else CUSTOMER_PROMPT
        if product_context:
            system_prompt += product_context

        response = client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=1024,
            system=system_prompt,
            messages=[{"role": "user", "content": message.message}],
        )

        return AIResponse(
            response=response.content[0].text,
            tokens_used=response.usage.input_tokens + response.usage.output_tokens,
            products_in_context=product_count,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
