# Smart Package Selection Manager

A full-stack logistics optimization and algorithm benchmarking web application that solves the **Cargo / Package Selection Problem**: given a set of delivery packages (each with a weight and priority score) and a vehicle's maximum carrying capacity, select the subset of packages that maximizes total priority without exceeding capacity.

The application implements, runs, and benchmarks two classic algorithms side-by-side on identical real data:
1. **0/1 Knapsack Dynamic Programming** (exact optimal solution using a 2D DP table and backtracking)
2. **Greedy Algorithm** (fast heuristic sorted by priority-to-weight ratio)

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React.js 18, Vite 6, Tailwind CSS 3, Recharts, Lucide React |
| **Backend** | Python 3, Flask 3, Flask-CORS (REST API) |
| **Database** | MongoDB using PyMongo |
| **Algorithms** | Pure Python standard library (`time.perf_counter_ns`, `tracemalloc`) — completely decoupled from Flask & MongoDB |

No login, signup, or authentication is required — the application opens directly to the dashboard.

---

## Project Structure

```text
package_manager_2/
├── backend/
│   ├── algorithms/                 # Standalone, independently testable modules
│   │   ├── __init__.py             # Exports solve_knapsack_dp, solve_greedy, run_benchmark
│   │   ├── knapsack_dp.py          # 0/1 Knapsack 2D DP table + backtracking
│   │   ├── greedy.py               # Priority-to-weight ratio Greedy heuristic
│   │   └── benchmark.py            # Timing (perf_counter_ns) + memory (tracemalloc) harness
│   ├── tests/
│   │   └── test_algorithms.py      # Unit tests for DP, Greedy, and Benchmark modules
│   ├── app.py                      # Flask REST API routes & validation
│   ├── config.py                   # Environment-based configuration (MONGO_URI, PORT, etc.)
│   ├── db.py                       # PyMongo connection, index creation, auto-seeding
│   ├── seed_data.py                # 14 realistic sample logistics packages
│   ├── requirements.txt            # Python dependencies
│   ├── .env.example                # Sample environment variables
│   └── venv/                       # Local Python virtual environment
├── frontend/
│   ├── index.html                  # HTML entry point (loads Inter font)
│   ├── package.json                # Node dependencies & scripts
│   ├── vite.config.js              # Vite config with /api proxy → http://127.0.0.1:5000
│   ├── tailwind.config.js          # Tailwind configuration
│   ├── postcss.config.js           # PostCSS configuration
│   └── src/
│       ├── main.jsx                # React mount point
│       ├── index.css               # Tailwind directives & scrollbar styling
│       ├── api.js                  # REST client wrapping all Flask endpoints
│       ├── App.jsx                 # App shell, navigation state, global capacity & data loader
│       ├── components/
│       │   ├── Sidebar.jsx         # Responsive navigation sidebar & MongoDB status badge
│       │   ├── StatCard.jsx        # Reusable KPI card
│       │   ├── StatusBadge.jsx     # Category & algorithm pill badges
│       │   ├── CapacityControl.jsx # Header input to update vehicle capacity in MongoDB
│       │   └── PackageModal.jsx    # Add/Edit package modal with validation
│       └── pages/
│           ├── Dashboard.jsx           # KPIs, category chart, latest benchmark snapshot
│           ├── PackageManagement.jsx   # Full CRUD table, search, filter, sort, sample reset
│           ├── Optimization.jsx        # Run DP, Greedy, or both; inspect selected/rejected items
│           ├── BenchmarkAnalysis.jsx   # Live benchmarking + 4 Recharts visualizations
│           └── OptimizationHistory.jsx # Filterable MongoDB run history with details
└── README.md
```

---

## How the System Works (Architecture)

```text
┌───────────────────────────┐       HTTP/JSON (/api/*)       ┌──────────────────────────┐
│   React + Vite Frontend   │ ─────────────────────────────▶ │    Flask REST API        │
│   (http://localhost:5173) │ ◀───────────────────────────── │  (http://127.0.0.1:5000) │
│   Tailwind + Recharts     │                                │                          │
└───────────────────────────┘                                └────────────┬─────────────┘
                                                                          │
                                                    ┌─────────────────────┴─────────────────────┐
                                                    ▼                                           ▼
                                      ┌──────────────────────────┐               ┌──────────────────────────┐
                                      │   MongoDB (PyMongo)      │               │  Standalone Algorithms   │
                                      │  - packages              │               │  - knapsack_dp.py        │
                                      │  - settings              │               │  - greedy.py             │
                                      │  - optimization_history  │               │  - benchmark.py          │
                                      └──────────────────────────┘               └──────────────────────────┘
```

During development, Vite proxies all requests starting with `/api` directly to `http://127.0.0.1:5000`, so the frontend talks to Flask seamlessly without CORS issues.

---

## Core Algorithms Explained

### 1. 0/1 Knapsack Dynamic Programming (`backend/algorithms/knapsack_dp.py`)
- **Idea:** Every package can either be **included (1)** or **excluded (0)**. It builds a 2D table `dp[i][w]` storing the maximum priority achievable using the first `i` packages with capacity `w`.
- **Recurrence:**
  - If `weight[i] > w`: `dp[i][w] = dp[i-1][w]`
  - Otherwise: `dp[i][w] = max(dp[i-1][w], priority[i] + dp[i-1][w - weight[i]])`
- **Backtracking:** Walks backwards from `dp[n][capacity]` to `dp[0][*]`. Whenever `dp[i][w] != dp[i-1][w]`, package `i` was selected, and `w` decreases by `weight[i]`.
- **Returns:** Selected packages, rejected packages, total weight, total priority, remaining capacity, capacity utilization (%), and DP table dimensions (`(n+1) × (capacity+1)`).
- **Complexity:**
  - Time: `O(n × W)` (where `n` = number of packages, `W` = integer vehicle capacity)
  - Space: `O(n × W)` for the 2D table
- **Strength:** Always guarantees the mathematically optimal total priority.

### 2. Greedy Algorithm (`backend/algorithms/greedy.py`)
- **Idea:** Computes the priority-to-weight ratio (`priority_score / weight`) for every package and sorts them in descending order (tie-breakers: higher priority, then lighter weight).
- **Selection:** Iterates through the sorted list; adds each package if it fits within the remaining capacity, otherwise skips it.
- **Returns:** Selected packages (with `ratio`), rejected packages (with `ratio`), total weight, total priority, remaining capacity, and capacity utilization (%).
- **Complexity:**
  - Time: `O(n log n)` due to sorting
  - Space: `O(n)`
- **Strength:** Very fast and low memory usage, though **not guaranteed to be optimal** for 0/1 (non-splittable) packages.

### Example Why Greedy Can Miss the Optimum
Given capacity `50 kg` and 3 packages:
- `A`: weight `10`, priority `60` (ratio `6.0`)
- `B`: weight `20`, priority `100` (ratio `5.0`)
- `C`: weight `30`, priority `120` (ratio `4.0`)

| Algorithm | Selected | Total Weight | Total Priority |
|---|---|---|---|
| **Greedy** | `A + B` | `30 kg` | `160` |
| **0/1 Knapsack DP** | `B + C` | `50 kg` | **`220`** (Optimal) |

---

## Benchmarking Methodology (`backend/algorithms/benchmark.py`)

Both algorithms are executed on **identical deep-copied inputs**:

1. **Execution Time (`time.perf_counter_ns()`)**
   - Performs configurable **warm-up runs** (default: `3`) to stabilize CPU caches and Python interpreter state.
   - Performs configurable **measured runs** (default: `10`) and reports the **average**, **min**, and **max** execution times in nanoseconds (`ns`), microseconds (`µs`), and milliseconds (`ms`).
2. **Memory Consumption (`tracemalloc`)**
   - Measured in **separate isolated `tracemalloc` sessions** for DP and Greedy.
   - Reports current and peak Python heap allocations in bytes and KB.
   - **Important Caveat:** `tracemalloc` tracks Python heap allocations only and excludes C-level interpreter overhead and OS RSS memory — values are **approximate** and meant for relative comparison.
3. **Solution Quality Metrics**
   - Total priority score, total selected weight, remaining capacity, capacity utilization (%), and **optimality gap** (both absolute points and percentage below DP).

---

## MongoDB Collections

Database name: `smart_package_manager` (configurable via `MONGO_DB_NAME`)

| Collection | Purpose |
|---|---|
| `packages` | Stores delivery packages with unique index on `package_id`, plus `name`, `weight`, `priority_score`, `destination`, `deadline`, `category`, timestamps |
| `settings` | Stores global configuration (`key: "vehicle"`, `capacity: 100`) |
| `optimization_history` | Stores every DP, Greedy, and Benchmark comparison run with full summaries and timestamps |

On first startup, if `packages` is empty, `backend/db.py` automatically seeds **14 sample logistics packages** across Medical, Electronics, Industrial, Perishable, Documents, and Retail categories.

---

## REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check and live MongoDB connectivity status |
| `GET` | `/api/settings` | Retrieve current vehicle carrying capacity |
| `PUT` | `/api/settings` | Update vehicle capacity (`{ "capacity": 120 }`) |
| `GET` | `/api/packages` | List all packages sorted by `package_id` |
| `GET` | `/api/packages/:package_id` | Fetch a single package |
| `POST` | `/api/packages` | Create a new package (validated) |
| `PUT` | `/api/packages/:package_id` | Update an existing package |
| `DELETE` | `/api/packages/:package_id` | Delete a package |
| `POST` | `/api/packages/seed` | Reset packages collection to the 14 sample packages |
| `POST` | `/api/optimize/dp` | Run 0/1 Knapsack DP & log to history |
| `POST` | `/api/optimize/greedy` | Run Greedy ratio selection & log to history |
| `POST` | `/api/compare` | Run benchmark (`capacity`, `warmup_runs`, `measured_runs`) & log to history |
| `GET` | `/api/history?limit=50` | Retrieve optimization & benchmark history (newest first) |
| `DELETE` | `/api/history/:id` | Delete one history entry |
| `DELETE` | `/api/history` | Clear all history |

---

## Dashboard Pages

1. **Dashboard** — KPI summary cards, category priority & weight bar chart, latest benchmark snapshot, recent optimization runs, and top priority-to-weight packages.
2. **Package Management** — Add, edit, delete, search, filter by category, sort by any column, and reset to the 14 sample packages.
3. **Optimization** — Run **0/1 Knapsack DP**, **Greedy**, or both side-by-side. Displays total priority, weight, remaining capacity, utilization progress bar, DP table dimensions, and tables of selected vs. rejected packages.
4. **Benchmark Analysis** — Configure warm-up and measured runs, run live comparisons, and view 4 real-data Recharts charts:
   - Priority Score Comparison
   - Execution Time Comparison (`µs`)
   - Approximate Memory Comparison (`KB`)
   - Capacity Utilization Comparison (`%`)
5. **Optimization History** — Browse past DP, Greedy, and Benchmark runs saved in MongoDB, filter by type, expand details, delete single entries, or clear all history.

---

## How to Run (in VS Code or Terminal)

Always run commands from the **project root**: `C:\Users\SRIHARI\package_manager_2`

### Prerequisites
- Python 3.10+ (already set up with `backend/venv`)
- Node.js 18+ and npm
- MongoDB running locally on `mongodb://localhost:27017/`

### Terminal 1 — Start Flask Backend
```powershell
cd C:\Users\SRIHARI\package_manager_2
backend\venv\Scripts\python.exe backend\app.py
```
Runs at **http://127.0.0.1:5000**

### Terminal 2 — Start React Vite Frontend
```powershell
cd C:\Users\SRIHARI\package_manager_2
npm run dev --prefix frontend
```
Open **http://localhost:5173** in your browser.

### Run Standalone Algorithm Unit Tests
```powershell
cd C:\Users\SRIHARI\package_manager_2
backend\venv\Scripts\python.exe -m unittest discover -s backend/tests -v
```

### Build Frontend for Production
```powershell
npm run build --prefix frontend
```

---

## Environment Variables (Optional)

Copy `backend/.env.example` to `backend/.env` if you need to customize defaults:

```env
MONGO_URI=mongodb://localhost:27017/
MONGO_DB_NAME=smart_package_manager
PORT=5000
FLASK_DEBUG=true
```
