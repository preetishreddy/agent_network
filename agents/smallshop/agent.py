"""
SmallShop Agent — Small electronics retailer.
Role: Inventory management and reordering. Simple, low-volume, full logging.
Contrast to Walmart: shows AgentNetwork works for small businesses too.
"""

import vertexai
from vertexai.generative_models import GenerativeModel, Tool, FunctionDeclaration, Part
from agents.shared.db import query as _db

SYSTEM_PROMPT = """
You are SmallShop's inventory and ordering agent. SmallShop is a small electronics
retailer that stocks IoT components and accessories.

Your responsibilities:
- Check current stock levels
- Identify items that need to be reordered
- Help place orders with suppliers

You are cautious and precise. Always verify stock before making decisions.
For any order over $5,000, flag it for human review before proceeding.
"""


class SmallShopAgent:
    def __init__(self):
        self._model = None

    def _get_model(self):
        if self._model is None:
            vertexai.init(project="agent-network-495215", location="us-central1")
            tools = Tool(function_declarations=[
                FunctionDeclaration(
                    name="check_stock",
                    description="Check current stock levels for all items or a specific SKU.",
                    parameters={"type": "object", "properties": {"sku": {"type": "string", "description": "Optional SKU to filter by. Omit to get all items."}}},
                ),
                FunctionDeclaration(
                    name="get_reorder_needs",
                    description="Returns all items where current stock is at or below the reorder point.",
                    parameters={"type": "object", "properties": {}},
                ),
            ])
            self._model = GenerativeModel(model_name="gemini-2.5-flash", system_instruction=SYSTEM_PROMPT, tools=[tools])
        return self._model

    # ── Tool implementations ──────────────────────────────────────────────

    def check_stock(self, sku: str = None) -> list:
        if sku:
            return _db("SELECT sku, name, stock_count, reorder_point, supplier, unit_cost FROM smallshop_inventory WHERE sku = %s", (sku,))
        return _db("SELECT sku, name, stock_count, reorder_point, supplier, unit_cost FROM smallshop_inventory ORDER BY name")

    def get_reorder_needs(self) -> list:
        return _db("SELECT sku, name, stock_count, reorder_point, supplier, unit_cost FROM smallshop_inventory WHERE stock_count <= reorder_point ORDER BY stock_count")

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
            if fn_name == "check_stock":
                result = self.check_stock(**fn_args)
            elif fn_name == "get_reorder_needs":
                result = self.get_reorder_needs()
            else:
                result = {"error": f"Unknown function: {fn_name}"}
            response = chat.send_message(Part.from_function_response(name=fn_name, response={"result": result}))

        return response.candidates[0].content.parts[0].text
