# AgentNetwork - Project Context

## Architecture & Design
- **Core Goal:** A platform for AI agents to connect securely across company boundaries.
- **Components:**
  - **Onboarding API:** Handles company registration and AI-generated "Agent Cards".
  - **Connections API:** Manages bilateral links, negotiation, and Capability Contracts.
  - **Enforcement Proxy:** Intercepts agent messages to enforce contract rules (deterministic and semantic).
  - **Demo Agents:** Specialized agents (AcmeCo, Walmart, etc.) for testing interactions.

## Local Development Setup
The project is configured to run entirely on a local machine using SQLite and in-memory session stores.

### 1. Database Initialization
```powershell
# Initialize schema and seed demo data
python platform/shared/db_local.py
python db/seeds/seed_demo_data_local.py
```

### 2. Running API Servers
Start these in separate terminals:
```powershell
# Onboarding API
python -m uvicorn platform.onboarding.main:app --port 8000

# Connections API
python -m uvicorn platform.connections.main:app --port 8001
```

### 3. Running the Demo
```powershell
# Full end-to-end simulation
python scripts/run_full_demo.py
```

### 4. Inspection
Use the local inspection tool to view DB state:
```powershell
python scripts/inspect_db_local.py
```

## Conventions
- **Database:** Use `platform.shared.db_local` for all SQLite operations. Use `?` placeholders for SQL queries.
- **AI Models:** Gemini 2.5 Flash is used for contract generation and semantic enforcement.
- **Security:** Unknown actions not explicitly defined in a Capability Contract are blocked by default.
