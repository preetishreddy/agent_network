import sqlite3
import json
import uuid
import os

DB_PATH = "agent_network_local.db"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def seed():
    conn = get_db()
    cur = conn.cursor()

    # ─────────────────────────────────────────────
    # 1. COMPANIES
    # ─────────────────────────────────────────────
    print("Seeding companies...")
    companies = [
        ("AcmeCo", {"name": "AcmeCo", "industry": "IoT Manufacturing", "size": "mid-market", "contact": "ops@acmeco.demo"}),
        ("Walmart", {"name": "Walmart", "industry": "Retail", "size": "enterprise", "contact": "procurement@walmart.demo"}),
        ("SmallShop", {"name": "SmallShop", "industry": "Electronics Retail", "size": "small-business", "contact": "orders@smallshop.demo"}),
        ("FreightCo", {"name": "FreightCo", "industry": "Logistics", "size": "mid-market", "contact": "dispatch@freightco.demo"}),
    ]

    company_ids = {}
    for name, profile in companies:
        company_id = str(uuid.uuid4())
        cur.execute(
            "INSERT INTO companies (company_id, profile, onboarding_status) VALUES (?, ?, ?)",
            (company_id, json.dumps(profile), "pending")
        )
        company_ids[name] = company_id
        print(f"  {name}: {company_id}")

    # ─────────────────────────────────────────────
    # 2. ACMECO products
    # ─────────────────────────────────────────────
    print("\nSeeding AcmeCo products...")
    acmeco_products = [
        ("ACM-TEMP-001", "Industrial Temperature Sensor", "Sensors", 89.99, 1200, 10, [{"min_qty": 100, "unit_price": 79.99}, {"min_qty": 500, "unit_price": 69.99}]),
        ("ACM-PRES-002", "High-Pressure Sensor", "Sensors", 149.99, 800, 5, [{"min_qty": 50, "unit_price": 134.99}, {"min_qty": 200, "unit_price": 119.99}]),
        ("ACM-HUB-003", "SmartSite IoT Hub", "Networking", 1800.00, 300, 1, [{"min_qty": 10, "unit_price": 1650.00}, {"min_qty": 50, "unit_price": 1500.00}]),
        ("ACM-CAB-004", "Industrial Sensor Cable 10m", "Accessories", 24.99, 5000, 20, [{"min_qty": 200, "unit_price": 19.99}, {"min_qty": 1000, "unit_price": 14.99}]),
        ("ACM-GATE-005", "Edge Gateway Module", "Networking", 549.99, 450, 2, [{"min_qty": 20, "unit_price": 499.99}, {"min_qty": 100, "unit_price": 449.99}]),
        ("ACM-PWR-006", "Industrial Power Supply Unit", "Power", 199.99, 600, 5, [{"min_qty": 30, "unit_price": 179.99}, {"min_qty": 100, "unit_price": 159.99}]),
    ]
    for sku, name, category, unit_price, inventory, min_qty, tiers in acmeco_products:
        cur.execute(
            "INSERT INTO acmeco_products (product_id, sku, name, category, unit_price, inventory_count, min_order_qty, pricing_tiers) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), sku, name, category, unit_price, inventory, min_qty, json.dumps(tiers))
        )

    # ─────────────────────────────────────────────
    # 3. WALMART
    # ─────────────────────────────────────────────
    print("\nSeeding Walmart vendors and POs...")
    walmart_vendors = [
        ("AcmeCo", "IoT Components", 200000.00, True, "Preferred IoT supplier for smart store rollout"),
        ("TechSupply Ltd", "Networking Hardware", 150000.00, True, "Secondary networking vendor"),
        ("FastParts Inc", "Accessories", 50000.00, True, "Cable and accessory supplier"),
        ("OldVendorCo", "Legacy Hardware", None, False, "Suspended — quality issues Q3 2025"),
    ]
    for vendor_name, category, max_po, active, notes in walmart_vendors:
        cur.execute(
            "INSERT INTO walmart_approved_vendors (vendor_id, vendor_name, category, max_po_value, active, notes) VALUES (?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), vendor_name, category, max_po, active, notes)
        )

    walmart_pos = [
        ("WMT-PO-2025-001", "AcmeCo", [{"sku": "ACM-TEMP-001", "qty": 200, "unit_price": 79.99, "subtotal": 15998.00}], 15998.00, 50000.00, "approved", "2026-06-15"),
        ("WMT-PO-2025-002", "AcmeCo", [{"sku": "ACM-CAB-004", "qty": 500, "unit_price": 19.99, "subtotal": 9995.00}, {"sku": "ACM-PWR-006", "qty": 50, "unit_price": 179.99, "subtotal": 8999.50}], 18994.50, 50000.00, "fulfilled", "2026-05-30"),
        ("WMT-PO-2025-003", "AcmeCo", [{"sku": "ACM-HUB-003", "qty": 45, "unit_price": 1800.00, "subtotal": 81000.00}], 81000.00, 50000.00, "pending_approval", "2026-07-01"),
    ]
    for po_number, vendor, items, total, limit, status, deadline in walmart_pos:
        cur.execute(
            "INSERT INTO walmart_purchase_orders (po_id, po_number, vendor_name, items, total_value, autonomy_limit, status, delivery_deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), po_number, vendor, json.dumps(items), total, limit, status, deadline)
        )

    # ─────────────────────────────────────────────
    # 4. SMALLSHOP
    # ─────────────────────────────────────────────
    print("\nSeeding SmallShop inventory...")
    smallshop_items = [
        ("SS-HUB-001", "SmartSite IoT Hub", 8, 3, "AcmeCo", 1500.00),
        ("SS-TEMP-001", "Temperature Sensor", 45, 10, "AcmeCo", 72.00),
        ("SS-CAB-001", "Sensor Cable 10m", 120, 20, "AcmeCo", 18.00),
        ("SS-GATE-001", "Edge Gateway Module", 12, 5, "AcmeCo", 449.00),
        ("SS-MISC-001", "USB Power Adapter", 200, 30, "Various", 9.99),
    ]
    for sku, name, stock, reorder, supplier, cost in smallshop_items:
        cur.execute(
            "INSERT INTO smallshop_inventory (item_id, sku, name, stock_count, reorder_point, supplier, unit_cost) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), sku, name, stock, reorder, supplier, cost)
        )

    # ─────────────────────────────────────────────
    # 5. FREIGHTCO
    # ─────────────────────────────────────────────
    print("\nSeeding FreightCo routes...")
    routes = [
        ("FCO-RT-001", "Chicago, IL", "Dallas, TX", 3, 5000.0, 0.85),
        ("FCO-RT-002", "Chicago, IL", "Los Angeles, CA", 5, 8000.0, 0.92),
        ("FCO-RT-003", "Dallas, TX", "New York, NY", 4, 6000.0, 0.88),
        ("FCO-RT-004", "Chicago, IL", "Atlanta, GA", 2, 4500.0, 0.79),
        ("FCO-RT-005", "Los Angeles, CA", "Seattle, WA", 2, 3500.0, 0.75),
    ]
    route_ids = {}
    for code, origin, dest, days, cap, rate in routes:
        route_id = str(uuid.uuid4())
        cur.execute(
            "INSERT INTO freightco_routes (route_id, route_code, origin, destination, transit_days, capacity_kg, rate_per_kg) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (route_id, code, origin, dest, days, cap, rate)
        )
        route_ids[code] = route_id

    shipments = [
        ("FCO-TRK-10042", "FCO-RT-001", "AcmeCo", "IoT components — temperature sensors", 320.5, "in_transit", "2026-05-01", "2026-05-04", None),
        ("FCO-TRK-10043", "FCO-RT-004", "Walmart", "SmartSite IoT Hubs — bulk shipment", 890.0, "scheduled", "2026-05-10", "2026-05-12", None),
        ("FCO-TRK-10044", "FCO-RT-002", "SmallShop", "Mixed IoT accessories", 145.0, "delivered", "2026-04-20", "2026-04-25", "2026-04-24"),
        ("FCO-TRK-10045", "FCO-RT-003", "AcmeCo", "Return: damaged power supply units", 80.0, "in_transit", "2026-05-02", "2026-05-06", None),
    ]
    for tracking, route_code, client, cargo, weight, status, sched, est, actual in shipments:
        cur.execute(
            "INSERT INTO freightco_shipments (shipment_id, tracking_number, route_id, client_name, cargo_description, weight_kg, status, scheduled_date, estimated_delivery, actual_delivery) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), tracking, route_ids[route_code], client, cargo, weight, status, sched, est, actual)
        )

    conn.commit()
    conn.close()
    print("\nAll demo data seeded successfully to local SQLite.")

if __name__ == "__main__":
    seed()
