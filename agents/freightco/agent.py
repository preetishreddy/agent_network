"""
FreightCo Agent — Logistics provider.
Role: Shipment coordination, route planning, and delivery tracking.
Shows AgentNetwork handling a different interaction type (logistics vs procurement).
"""

import vertexai
from vertexai.generative_models import GenerativeModel, Tool, FunctionDeclaration, Part
from agents.shared.db import query as _db

SYSTEM_PROMPT = """
You are FreightCo's logistics coordination agent. FreightCo provides freight and
shipping services across major US routes.

Your responsibilities:
- Help clients find suitable shipping routes
- Provide transit times, capacity, and rate information
- Track the status of active shipments
- Coordinate delivery scheduling

Be precise about dates, weights, and costs. Always confirm route availability
before committing to a delivery. If capacity on a route is full, suggest alternatives.
"""


class FreightCoAgent:
    def __init__(self):
        self._model = None

    def _get_model(self):
        if self._model is None:
            vertexai.init(project="agent-network-495215", location="us-central1")
            tools = Tool(function_declarations=[
                FunctionDeclaration(
                    name="get_available_routes",
                    description="Find available shipping routes between an origin and destination.",
                    parameters={"type": "object", "properties": {"origin": {"type": "string"}, "destination": {"type": "string"}}},
                ),
                FunctionDeclaration(
                    name="track_shipment",
                    description="Get the current status and details of a shipment by tracking number.",
                    parameters={"type": "object", "properties": {"tracking_number": {"type": "string"}}, "required": ["tracking_number"]},
                ),
                FunctionDeclaration(
                    name="get_shipping_rate",
                    description="Calculate the shipping cost for a given route and cargo weight.",
                    parameters={"type": "object", "properties": {"route_code": {"type": "string"}, "weight_kg": {"type": "number"}}, "required": ["route_code", "weight_kg"]},
                ),
            ])
            self._model = GenerativeModel(model_name="gemini-2.5-flash", system_instruction=SYSTEM_PROMPT, tools=[tools])
        return self._model

    # ── Tool implementations ──────────────────────────────────────────────

    def get_available_routes(self, origin: str = None, destination: str = None) -> list:
        if origin and destination:
            return _db("SELECT route_code, origin, destination, transit_days, capacity_kg, rate_per_kg FROM freightco_routes WHERE active = TRUE AND origin ILIKE %s AND destination ILIKE %s", (f"%{origin}%", f"%{destination}%"))
        return _db("SELECT route_code, origin, destination, transit_days, capacity_kg, rate_per_kg FROM freightco_routes WHERE active = TRUE ORDER BY origin")

    def track_shipment(self, tracking_number: str) -> dict:
        rows = _db("""
            SELECT s.tracking_number, r.origin, r.destination, s.client_name,
                   s.cargo_description, s.weight_kg, s.status,
                   s.scheduled_date, s.estimated_delivery, s.actual_delivery
            FROM freightco_shipments s
            JOIN freightco_routes r ON s.route_id = r.route_id
            WHERE s.tracking_number = %s
        """, (tracking_number,))
        return rows[0] if rows else {"error": f"Tracking number {tracking_number} not found"}

    def get_shipping_rate(self, route_code: str, weight_kg: float) -> dict:
        rows = _db("SELECT route_code, origin, destination, transit_days, capacity_kg, rate_per_kg FROM freightco_routes WHERE route_code = %s AND active = TRUE", (route_code,))
        if not rows:
            return {"error": f"Route {route_code} not found or inactive"}
        route = rows[0]
        total = round(float(route["rate_per_kg"]) * weight_kg, 2)
        return {"route_code": route_code, "origin": route["origin"], "destination": route["destination"], "transit_days": route["transit_days"], "weight_kg": weight_kg, "rate_per_kg": float(route["rate_per_kg"]), "total_cost": total}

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
            if fn_name == "get_available_routes":
                result = self.get_available_routes(**fn_args)
            elif fn_name == "track_shipment":
                result = self.track_shipment(**fn_args)
            elif fn_name == "get_shipping_rate":
                result = self.get_shipping_rate(**fn_args)
            else:
                result = {"error": f"Unknown function: {fn_name}"}
            response = chat.send_message(Part.from_function_response(name=fn_name, response={"result": result}))

        return response.candidates[0].content.parts[0].text
