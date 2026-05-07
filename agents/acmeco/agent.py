"""
AcmeCo Agent — IoT components manufacturer.
Role: Sales and operations. Handles product queries, inventory checks, and order quotes.
"""

import vertexai
from vertexai.generative_models import GenerativeModel, Tool, FunctionDeclaration, Part
from agents.shared.db import query as _db
import json

SYSTEM_PROMPT = """
You are AcmeCo's sales and operations agent. AcmeCo manufactures industrial IoT components
including sensors, networking hubs, and accessories.

Your job is to help other businesses by:
- Sharing product catalog and specifications
- Checking live inventory levels
- Providing accurate pricing including bulk discount tiers
- Quoting orders based on quantity

Always be professional and factual. Only quote prices and inventory from your tools —
never guess or estimate. If a product is out of stock, say so clearly.
"""


class AcmeCoAgent:
    def __init__(self):
        self._model = None

    def _get_model(self):
        if self._model is None:
            vertexai.init(project="agent-network-495215", location="us-central1")
            tools = Tool(function_declarations=[
                FunctionDeclaration(
                    name="get_product_catalog",
                    description="Returns the full AcmeCo product catalog with pricing and inventory.",
                    parameters={"type": "object", "properties": {}},
                ),
                FunctionDeclaration(
                    name="check_inventory",
                    description="Check current inventory level for a specific product SKU.",
                    parameters={"type": "object", "properties": {"sku": {"type": "string"}}, "required": ["sku"]},
                ),
                FunctionDeclaration(
                    name="get_pricing",
                    description="Get unit price for a product at a given quantity, including bulk tier discounts.",
                    parameters={"type": "object", "properties": {"sku": {"type": "string"}, "quantity": {"type": "integer"}}, "required": ["sku", "quantity"]},
                ),
            ])
            self._model = GenerativeModel(model_name="gemini-2.5-flash", system_instruction=SYSTEM_PROMPT, tools=[tools])
        return self._model

    # ── Tool implementations ──────────────────────────────────────────────

    def get_product_catalog(self) -> list:
        return _db("SELECT sku, name, category, unit_price, inventory_count, min_order_qty, pricing_tiers FROM acmeco_products ORDER BY category, name")

    def check_inventory(self, sku: str) -> dict:
        rows = _db("SELECT sku, name, inventory_count, min_order_qty FROM acmeco_products WHERE sku = %s", (sku,))
        return rows[0] if rows else {"error": f"SKU {sku} not found"}

    def get_pricing(self, sku: str, quantity: int) -> dict:
        rows = _db("SELECT sku, name, unit_price, pricing_tiers FROM acmeco_products WHERE sku = %s", (sku,))
        if not rows:
            return {"error": f"SKU {sku} not found"}
        product = rows[0]
        unit_price = float(product["unit_price"])
        tiers = product["pricing_tiers"] if isinstance(product["pricing_tiers"], list) else json.loads(product["pricing_tiers"])
        for tier in sorted(tiers, key=lambda t: t["min_qty"], reverse=True):
            if quantity >= tier["min_qty"]:
                unit_price = tier["unit_price"]
                break
        return {"sku": sku, "name": product["name"], "quantity": quantity, "unit_price": unit_price, "total": round(unit_price * quantity, 2)}

    # ── Reasoning Engine entrypoint ───────────────────────────────────────

    def query(self, input: str) -> str:
        model = self._get_model()
        chat = model.start_chat()
        response = chat.send_message(input)

        while True:
            part = response.candidates[0].content.parts[0]
            if not hasattr(part, "function_call") or not part.function_call.name:
                break
            fc = part.function_call
            fn_name, fn_args = fc.name, dict(fc.args)
            if fn_name == "get_product_catalog":
                result = self.get_product_catalog()
            elif fn_name == "check_inventory":
                result = self.check_inventory(**fn_args)
            elif fn_name == "get_pricing":
                result = self.get_pricing(**fn_args)
            else:
                result = {"error": f"Unknown function: {fn_name}"}
            response = chat.send_message(Part.from_function_response(name=fn_name, response={"result": result}))

        return response.candidates[0].content.parts[0].text
