import React, { useEffect, useState } from "react";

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

function getCurrentMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`; // format: 2025-11
}

// Helpers to manage users in localStorage
function getStoredUsers() {
  if (typeof window === "undefined") return [];
  const saved = localStorage.getItem("home-tracker-users");
  return saved ? JSON.parse(saved) : [];
}

function saveStoredUsers(users) {
  localStorage.setItem("home-tracker-users", JSON.stringify(users));
}

function App() {
  // ===== AUTH STATE =====
  const [currentUser, setCurrentUser] = useState(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("home-tracker-current-user") || null;
  });
  const [authMode, setAuthMode] = useState("login"); // "login" | "register"
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // ===== MONEY STATE =====
  const [expenses, setExpenses] = useState([]);
  const [incomes, setIncomes] = useState([]);

  const [date, setDate] = useState(() => {
    const now = new Date().toISOString().slice(0, 10);
    return now;
  });
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");

  const [incomeDate, setIncomeDate] = useState(() => {
    const now = new Date().toISOString().slice(0, 10);
    return now;
  });
  const [incomeSource, setIncomeSource] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [searchText, setSearchText] = useState("");

  // ===== LOAD DATA WHEN USER CHANGES =====
  useEffect(() => {
    if (!currentUser || typeof window === "undefined") {
      setExpenses([]);
      setIncomes([]);
      return;
    }

    const stored = localStorage.getItem(`home-tracker-data-${currentUser}`);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setExpenses(parsed.expenses || []);
        setIncomes(parsed.incomes || []);
      } catch (err) {
        console.error("Failed to parse stored data", err);
        setExpenses([]);
        setIncomes([]);
      }
    } else {
      setExpenses([]);
      setIncomes([]);
    }
  }, [currentUser]);

  // ===== SAVE DATA WHEN EXPENSES / INCOMES CHANGE =====
  useEffect(() => {
    if (!currentUser || typeof window === "undefined") return;
    const payload = {
      expenses,
      incomes,
    };
    localStorage.setItem(
      `home-tracker-data-${currentUser}`,
      JSON.stringify(payload)
    );
  }, [currentUser, expenses, incomes]);

  // ===== AUTH HANDLERS =====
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
    const exists = users.find((u) => u.username === username);
    if (exists) {
      setAuthError("User already exists. Please login instead.");
      return;
    }

    const updatedUsers = [...users, { username, password }];
    saveStoredUsers(updatedUsers);

    localStorage.setItem("home-tracker-current-user", username);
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

    localStorage.setItem("home-tracker-current-user", username);
    setCurrentUser(username);
    resetAuthForm();
  }

  function handleLogout() {
    localStorage.removeItem("home-tracker-current-user");
    setCurrentUser(null);
  }

  // ===== MONEY HANDLERS =====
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

    setExpenses((prev) => [newExpense, ...prev]);
    setDescription("");
    setAmount("");
  }

  function handleDeleteExpense(id) {
    const ok = window.confirm("Delete this expense?");
    if (!ok) return;
    setExpenses((prev) => prev.filter((exp) => exp.id !== id));
  }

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

    setIncomes((prev) => [newIncome, ...prev]);
    setIncomeSource("");
    setIncomeAmount("");
  }

  function handleDeleteIncome(id) {
    const ok = window.confirm("Delete this income?");
    if (!ok) return;
    setIncomes((prev) => prev.filter((inc) => inc.id !== id));
  }

  // ===== FILTERS & TOTALS =====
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

  // ===== IF NO USER: SHOW LOGIN / REGISTER PAGE =====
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

  // ===== MAIN APP WHEN LOGGED IN =====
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
          {/* Overview card */}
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

          {/* Expense category summary */}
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

        {/* Add income form */}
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

        {/* Add expense form */}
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
