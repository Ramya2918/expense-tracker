import React, { useState, useEffect } from "react";

const CATEGORIES = [
  "Food",
  "Rent",
  "Bills",
  "Transport",
  "Shopping",
  "Health",
  "Education",
  "Others",
];

const USERS_KEY = "home-tracker-users";
const CURRENT_USER_KEY = "home-tracker-current-user";

function getCurrentMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

// ---------- helpers for localStorage ----------

function getStoredUsers() {
  if (typeof window === "undefined") return [];
  const saved = localStorage.getItem(USERS_KEY);
  return saved ? JSON.parse(saved) : [];
}

function saveStoredUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function loadUserData(username) {
  if (typeof window === "undefined" || !username) {
    return { expenses: [], incomes: [] };
  }
  const raw = localStorage.getItem(`home-tracker-data-${username}`);
  if (!raw) return { expenses: [], incomes: [] };

  try {
    const parsed = JSON.parse(raw);
    return {
      expenses: parsed.expenses || [],
      incomes: parsed.incomes || [],
    };
  } catch {
    return { expenses: [], incomes: [] };
  }
}

function saveUserData(username, expenses, incomes) {
  if (!username || typeof window === "undefined") return;
  const payload = { expenses, incomes };
  localStorage.setItem(
    `home-tracker-data-${username}`,
    JSON.stringify(payload)
  );
}

// ---------- main component ----------

function App() {
  // AUTH
  const [currentUser, setCurrentUser] = useState(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(CURRENT_USER_KEY) || null;
  });
  const [authMode, setAuthMode] = useState("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // DATA
  const [expenses, setExpenses] = useState([]);
  const [incomes, setIncomes] = useState([]);

  // FORMS
  const [date, setDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");

  const [incomeDate, setIncomeDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [incomeSource, setIncomeSource] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [searchText, setSearchText] = useState("");

  // load user data whenever currentUser changes
  useEffect(() => {
    if (!currentUser) {
      setExpenses([]);
      setIncomes([]);
      return;
    }
    const data = loadUserData(currentUser);
    setExpenses(data.expenses);
    setIncomes(data.incomes);
  }, [currentUser]);

  // ---------- auth handlers ----------

  function resetAuthForm() {
    setAuthUsername("");
    setAuthPassword("");
    setAuthError("");
  }

  function handleRegister(e) {
    e.preventDefault();
    setAuthError("");

    const username = authUsername.trim();
    const password = authPassword.trim();

    if (!username || !password) {
      setAuthError("Please enter both username and password.");
      return;
    }

    const users = getStoredUsers();
    if (users.find((u) => u.username === username)) {
      setAuthError("User already exists. Please login instead.");
      return;
    }

    const updated = [...users, { username, password }];
    saveStoredUsers(updated);

    localStorage.setItem(CURRENT_USER_KEY, username);
    setCurrentUser(username);
    resetAuthForm();
  }

  function handleLogin(e) {
    e.preventDefault();
    setAuthError("");

    const username = authUsername.trim();
    const password = authPassword.trim();

    if (!username || !password) {
      setAuthError("Please enter both username and password.");
      return;
    }

    const users = getStoredUsers();
    const user = users.find((u) => u.username === username);

    if (!user || user.password !== password) {
      setAuthError("Invalid username or password.");
      return;
    }

    localStorage.setItem(CURRENT_USER_KEY, username);
    setCurrentUser(username);
    resetAuthForm();
  }

  function handleLogout() {
    // IMPORTANT: we ONLY remove the "current user" key.
    // We do NOT delete that user's data.
    localStorage.removeItem(CURRENT_USER_KEY);
    setCurrentUser(null);
  }

  // ---------- money handlers ----------

  function handleAddIncome(e) {
    e.preventDefault();

    if (!incomeAmount || Number(incomeAmount) <= 0) {
      alert("Please enter a valid income amount");
      return;
    }

    const newIncome = {
      id: Date.now(),
      date: incomeDate,
      source: incomeSource || "Income",
      amount: Number(incomeAmount),
    };

    setIncomes((prev) => {
      const updated = [newIncome, ...prev];
      saveUserData(currentUser, expenses, updated);
      return updated;
    });

    setIncomeSource("");
    setIncomeAmount("");
  }

  function handleDeleteIncome(id) {
    const ok = window.confirm("Delete this income?");
    if (!ok) return;

    setIncomes((prev) => {
      const updated = prev.filter((inc) => inc.id !== id);
      saveUserData(currentUser, expenses, updated);
      return updated;
    });
  }

  function handleAddExpense(e) {
    e.preventDefault();

    if (!amount || Number(amount) <= 0) {
      alert("Please enter a valid expense amount");
      return;
    }

    const newExpense = {
      id: Date.now(),
      date,
      category,
      description,
      amount: Number(amount),
    };

    setExpenses((prev) => {
      const updated = [newExpense, ...prev];
      saveUserData(currentUser, updated, incomes);
      return updated;
    });

    setDescription("");
    setAmount("");
  }

  function handleDeleteExpense(id) {
    const ok = window.confirm("Delete this expense?");
    if (!ok) return;

    setExpenses((prev) => {
      const updated = prev.filter((exp) => exp.id !== id);
      saveUserData(currentUser, updated, incomes);
      return updated;
    });
  }

  // ---------- filters & totals ----------

  const expensesThisMonth = expenses.filter((exp) => {
    const expMonth = exp.date.slice(0, 7);
    return expMonth === selectedMonth;
  });

  const incomesThisMonth = incomes.filter((inc) => {
    const incMonth = inc.date.slice(0, 7);
    return incMonth === selectedMonth;
  });

  const filteredExpenses = expensesThisMonth.filter((exp) => {
    if (!searchText.trim()) return true;
    const text = searchText.toLowerCase();
    return (
      exp.description.toLowerCase().includes(text) ||
      exp.category.toLowerCase().includes(text)
    );
  });

  const totalExpensesThisMonth = filteredExpenses.reduce(
    (sum, exp) => sum + exp.amount,
    0
  );
  const totalIncomeThisMonth = incomesThisMonth.reduce(
    (sum, inc) => sum + inc.amount,
    0
  );
  const balanceThisMonth = totalIncomeThisMonth - totalExpensesThisMonth;

  const totalByCategory = filteredExpenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {});

  // ---------- auth screen ----------

  if (!currentUser) {
    return (
      <div className="app-root">
        <div className="app-card auth-card">
          <h1 className="app-title">🏠 Home Money Tracker</h1>
          <p className="app-subtitle">
            Login or create an account to save your incomes and expenses.
          </p>

          <div className="auth-toggle">
            <button
              type="button"
              className={
                authMode === "login" ? "auth-tab auth-tab-active" : "auth-tab"
              }
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
              }}
            >
              Login
            </button>
            <button
              type="button"
              className={
                authMode === "register"
                  ? "auth-tab auth-tab-active"
                  : "auth-tab"
              }
              onClick={() => {
                setAuthMode("register");
                setAuthError("");
              }}
            >
              Register
            </button>
          </div>

          <form
            className="auth-form"
            onSubmit={authMode === "login" ? handleLogin : handleRegister}
          >
            <div>
              <label className="field-label">Username</label>
              <input
                type="text"
                className="input"
                value={authUsername}
                onChange={(e) => setAuthUsername(e.target.value)}
                placeholder="e.g. mom, dad, ramya"
              />
            </div>

            <div>
              <label className="field-label">Password</label>
              <input
                type="password"
                className="input"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Enter a simple password"
              />
            </div>

            {authError && <p className="auth-error">{authError}</p>}

            <button type="submit" className="btn-add auth-btn">
              {authMode === "login" ? "Login" : "Create Account"}
            </button>
          </form>

          <p className="auth-helper">
            👉 Data is saved only on this browser (localStorage). If you clear
            browser data, it will be removed.
          </p>
        </div>
      </div>
    );
  }

  // ---------- main app when logged in ----------

  return (
    <div className="app-root">
      <div className="app-card">
        {/* Header */}
        <header className="app-header">
          <div>
            <h1 className="app-title">🏠 Home Money Tracker</h1>
            <p className="app-subtitle">
              Track daily income, expenses and monthly balance.
            </p>
          </div>
          <div className="header-right">
            <div className="user-chip">
              <span className="user-avatar">
                {currentUser.charAt(0).toUpperCase()}
              </span>
              <span className="user-name">{currentUser}</span>
            </div>
            <div className="month-wrapper">
              <label className="field-label">Month</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="input"
              />
            </div>
            <button type="button" className="btn-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        {/* Top summary */}
        <section className="summary-grid">
          <div className="total-card">
            <p className="total-label">This month overview</p>
            <div className="summary-line">
              <span>Income</span>
              <span>₹{totalIncomeThisMonth.toFixed(2)}</span>
            </div>
            <div className="summary-line">
              <span>Expenses</span>
              <span>₹{totalExpensesThisMonth.toFixed(2)}</span>
            </div>
            <div className="summary-line summary-balance">
              <span>Balance</span>
              <span
                className={
                  balanceThisMonth >= 0
                    ? "balance-positive"
                    : "balance-negative"
                }
              >
                ₹{balanceThisMonth.toFixed(2)}
              </span>
            </div>
            <p className="total-month">
              Month: {selectedMonth || "Select a month"}
            </p>
          </div>

          <div className="category-card">
            <p className="category-title">Expenses by category</p>
            {Object.keys(totalByCategory).length === 0 ? (
              <p className="empty-text">No expenses yet for this month.</p>
            ) : (
              <ul className="category-list">
                {Object.entries(totalByCategory).map(([cat, value]) => (
                  <li key={cat} className="category-row">
                    <span>{cat}</span>
                    <span>₹{value.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Add income */}
        <section className="section-card">
          <h2 className="section-title">Add Income (Money Coming In)</h2>
          <form onSubmit={handleAddIncome} className="form-grid">
            <div>
              <label className="field-label">Date</label>
              <input
                type="date"
                value={incomeDate}
                onChange={(e) => setIncomeDate(e.target.value)}
                required
                className="input"
              />
            </div>
            <div>
              <label className="field-label">Source</label>
              <input
                type="text"
                placeholder="e.g. Mom salary, Dad, Pocket money"
                value={incomeSource}
                onChange={(e) => setIncomeSource(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="field-label">Amount (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={incomeAmount}
                onChange={(e) => setIncomeAmount(e.target.value)}
                required
                className="input"
              />
            </div>
            <button type="submit" className="btn-add">
              + Add Income
            </button>
          </form>
        </section>

        {/* Income list */}
        <section className="section-card">
          <h2 className="section-title">Income for this month</h2>
          {incomesThisMonth.length === 0 ? (
            <p className="empty-text">No income added for this month yet.</p>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Source</th>
                    <th>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {incomesThisMonth.map((inc) => (
                    <tr key={inc.id}>
                      <td>{inc.date}</td>
                      <td>{inc.source}</td>
                      <td>₹{inc.amount.toFixed(2)}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleDeleteIncome(inc.id)}
                          className="btn-delete"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Add expense */}
        <section className="section-card">
          <h2 className="section-title">Add Expense (Money Going Out)</h2>
          <form onSubmit={handleAddExpense} className="form-grid">
            <div>
              <label className="field-label">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="input"
              />
            </div>
            <div>
              <label className="field-label">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Description</label>
              <input
                type="text"
                placeholder="e.g. Vegetables, Bus pass"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="field-label">Amount (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="input"
              />
            </div>
            <button type="submit" className="btn-add">
              + Add Expense
            </button>
          </form>
        </section>

        {/* Expense list */}
        <section className="section-card">
          <div className="list-header">
            <h2 className="section-title">Expenses for this month</h2>
            <input
              type="text"
              placeholder="Search by description or category"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="input input-search"
            />
          </div>

          {filteredExpenses.length === 0 ? (
            <p className="empty-text">No expenses found for this month.</p>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.map((exp) => (
                    <tr key={exp.id}>
                      <td>{exp.date}</td>
                      <td>{exp.category}</td>
                      <td>
                        {exp.description || (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>₹{exp.amount.toFixed(2)}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="btn-delete"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default App;
