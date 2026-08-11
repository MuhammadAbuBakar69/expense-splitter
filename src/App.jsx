import './App.css';
import React, { useState, useEffect } from 'react';

// Initial sample state for quick preview
const INITIAL_FRIENDS = [
  { id: '1', name: 'Alice' },
  { id: '2', name: 'Bob' },
  { id: '3', name: 'Charlie' },
  { id: '4', name: 'Diana' },
];

const INITIAL_EXPENSES = [
  {
    id: 'e1',
    description: 'Group Dinner',
    amount: 120.0,
    paidBy: '1', // Alice
    splitWith: ['1', '2', '3', '4'],
    date: '2026-08-08',
    category: 'Food'
  },
  {
    id: 'e2',
    description: 'Taxi Ride',
    amount: 35.0,
    paidBy: '2', // Bob
    splitWith: ['1', '2', '3'],
    date: '2026-08-09',
    category: 'Transport'
  },
  {
    id: 'e3',
    description: 'Groceries & Drinks',
    amount: 60.0,
    paidBy: '3', // Charlie
    splitWith: ['1', '2', '3', '4'],
    date: '2026-08-10',
    category: 'Groceries'
  }
];

export default function App() {
  const [friends, setFriends] = useState(() => {
    const saved = localStorage.getItem('es_friends');
    return saved ? JSON.parse(saved) : INITIAL_FRIENDS;
  });

  const [expenses, setExpenses] = useState(() => {
    const saved = localStorage.getItem('es_expenses');
    return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
  });

  const [newFriendName, setNewFriendName] = useState('');
  const [activeTab, setActiveTab] = useState('summary');

  // New Expense Form State
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [splitWith, setSplitWith] = useState([]);
  const [category, setCategory] = useState('Food');
  const [errorMsg, setErrorMsg] = useState('');

  // Persist data
  useEffect(() => {
    localStorage.setItem('es_friends', JSON.stringify(friends));
  }, [friends]);

  useEffect(() => {
    localStorage.setItem('es_expenses', JSON.stringify(expenses));
  }, [expenses]);

  // Set default paidBy and splitWith when friends list updates
  useEffect(() => {
    if (friends.length > 0) {
      if (!paidBy || !friends.some(f => f.id === paidBy)) {
        setPaidBy(friends[0].id);
      }
      if (splitWith.length === 0) {
        setSplitWith(friends.map(f => f.id));
      }
    }
  }, [friends]);

  // Helper to get friend name
  const getFriendName = (id) => {
    const found = friends.find((f) => f.id === id);
    return found ? found.name : 'Unknown';
  };

  // Add friend
  const handleAddFriend = (e) => {
    e.preventDefault();
    if (!newFriendName.trim()) return;
    const newFriend = {
      id: Date.now().toString(),
      name: newFriendName.trim()
    };
    const updated = [...friends, newFriend];
    setFriends(updated);
    setSplitWith([...splitWith, newFriend.id]);
    setNewFriendName('');
  };

  // Delete friend
  const handleDeleteFriend = (id) => {
    if (friends.length <= 2) {
      alert('You need at least 2 friends to split expenses.');
      return;
    }
    setFriends(friends.filter((f) => f.id !== id));
    setExpenses(expenses.map(e => ({
      ...e,
      splitWith: e.splitWith.filter(fId => fId !== id)
    })).filter(e => e.paidBy !== id && e.splitWith.length > 0));
  };

  // Toggle friend selection for expense split
  const toggleSplitFriend = (id) => {
    if (splitWith.includes(id)) {
      if (splitWith.length === 1) return; // Must split with at least 1 person
      setSplitWith(splitWith.filter((fId) => fId !== id));
    } else {
      setSplitWith([...splitWith, id]);
    }
  };

  // Select all or deselect all
  const selectAllFriends = () => setSplitWith(friends.map(f => f.id));

  // Add Expense
  const handleAddExpense = (e) => {
    e.preventDefault();
    setErrorMsg('');

    const parsedAmount = parseFloat(amount);
    if (!description.trim()) {
      setErrorMsg('Please enter a description.');
      return;
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Please enter a valid positive amount.');
      return;
    }
    if (!paidBy) {
      setErrorMsg('Please select who paid.');
      return;
    }
    if (splitWith.length === 0) {
      setErrorMsg('Select at least one person to split with.');
      return;
    }

    const newExpense = {
      id: Date.now().toString(),
      description: description.trim(),
      amount: Math.round(parsedAmount * 100) / 100,
      paidBy,
      splitWith,
      date: new Date().toISOString().split('T')[0],
      category
    };

    setExpenses([newExpense, ...expenses]);
    setDescription('');
    setAmount('');
    setErrorMsg('');
  };

  // Delete Expense
  const handleDeleteExpense = (id) => {
    setExpenses(expenses.filter((e) => e.id !== id));
  };

  // Clear all data
  const handleResetData = () => {
    if (window.confirm('Reset all friends and expenses to default sample data?')) {
      setFriends(INITIAL_FRIENDS);
      setExpenses(INITIAL_EXPENSES);
      localStorage.removeItem('es_friends');
      localStorage.removeItem('es_expenses');
    }
  };

  // Calculation Logic
  // 1. Compute Net Balances
  const calculateBalances = () => {
    const balances = {};
    friends.forEach((f) => {
      balances[f.id] = 0;
    });

    expenses.forEach((exp) => {
      const payer = exp.paidBy;
      const total = exp.amount;
      const numPeople = exp.splitWith.length;
      if (numPeople === 0) return;

      const share = total / numPeople;

      // Payer spent total amount
      if (balances[payer] !== undefined) {
        balances[payer] += total;
      }

      // Everyone in splitWith owes their share
      exp.splitWith.forEach((personId) => {
        if (balances[personId] !== undefined) {
          balances[personId] -= share;
        }
      });
    });

    return balances;
  };

  const balances = calculateBalances();

  // 2. Greedy Debt Settlement Algorithm
  const calculateSettlements = () => {
    const b = { ...balances };
    const debtors = []; // owes money (negative)
    const creditors = []; // is owed money (positive)

    Object.keys(b).forEach((id) => {
      const val = Math.round(b[id] * 100) / 100;
      if (val < -0.01) {
        debtors.push({ id, amount: -val });
      } else if (val > 0.01) {
        creditors.push({ id, amount: val });
      }
    });

    const settlements = [];

    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];

      const settledAmount = Math.min(debtor.amount, creditor.amount);

      settlements.push({
        from: debtor.id,
        to: creditor.id,
        amount: Math.round(settledAmount * 100) / 100
      });

      debtor.amount -= settledAmount;
      creditor.amount -= settledAmount;

      if (debtor.amount < 0.01) i++;
      if (creditor.amount < 0.01) j++;
    }

    return settlements;
  };

  const settlements = calculateSettlements();
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);

  const copySettlements = async () => {
    const text = settlements.length
      ? settlements.map(s => `${getFriendName(s.from)} pays ${getFriendName(s.to)} $${s.amount.toFixed(2)}`).join('\n')
      : 'Everyone is settled up!';
    try {
      await navigator.clipboard.writeText(text);
      setErrorMsg('Settlement summary copied to clipboard.');
      setTimeout(() => setErrorMsg(''), 2500);
    } catch {
      setErrorMsg('Could not copy the settlement summary.');
    }
  };

  return (
    <div className="es-container">
      <header className="es-header">
        <div className="es-header-content">
          <h1>💸 Expense Splitter</h1>
          <p>Split bills effortlessly among friends & track balances</p>
        </div>
        <button className="es-btn-secondary" onClick={handleResetData}>
          Reset Data
        </button>
      </header>

      {/* Navigation Tabs */}
      <nav className="es-tabs">
        <button
          className={activeTab === 'summary' ? 'active' : ''}
          onClick={() => setActiveTab('summary')}
        >
          📊 Summary & Debts
        </button>
        <button
          className={activeTab === 'add' ? 'active' : ''}
          onClick={() => setActiveTab('add')}
        >
          ➕ Add Expense
        </button>
        <button
          className={activeTab === 'expenses' ? 'active' : ''}
          onClick={() => setActiveTab('expenses')}
        >
          📜 Expenses ({expenses.length})
        </button>
        <button
          className={activeTab === 'friends' ? 'active' : ''}
          onClick={() => setActiveTab('friends')}
        >
          👥 Friends ({friends.length})
        </button>
      </nav>

      {/* TAB 1: SUMMARY & SETTLEMENTS */}
      {activeTab === 'summary' && (
        <div className="es-grid">
          {/* Total Overview Card */}
          <div className="es-card es-overview-card">
            <h3>Overview</h3>
            <div className="es-stats-row">
              <div className="es-stat">
                <span className="es-stat-label">Total Expenses</span>
                <span className="es-stat-value">${totalSpent.toFixed(2)}</span>
              </div>
              <div className="es-stat">
                <span className="es-stat-label">Total Friends</span>
                <span className="es-stat-value">{friends.length}</span>
              </div>
              <div className="es-stat">
                <span className="es-stat-label">Active Settlements</span>
                <span className="es-stat-value">{settlements.length}</span>
              </div>
            </div>
          </div>

          {/* Individual Balances */}
          <div className="es-card">
            <h3>Individual Balances</h3>
            <p className="es-subtext">Positive means owed money, negative means owes money.</p>
            <div className="es-balance-list">
              {friends.map((friend) => {
                const bal = balances[friend.id] || 0;
                const isPositive = bal > 0.01;
                const isNegative = bal < -0.01;
                const statusClass = isPositive
                  ? 'positive'
                  : isNegative
                  ? 'negative'
                  : 'settled';

                return (
                  <div key={friend.id} className="es-balance-item">
                    <div className="es-avatar">{friend.name[0]}</div>
                    <div className="es-friend-info">
                      <span className="es-friend-name">{friend.name}</span>
                      <span className={`es-balance-status ${statusClass}`}>
                        {isPositive && `Is owed $${bal.toFixed(2)}`}
                        {isNegative && `Owes $${Math.abs(bal).toFixed(2)}`}
                        {!isPositive && !isNegative && 'Settled up'}
                      </span>
                    </div>
                    <div className={`es-balance-badge ${statusClass}`}>
                      {bal >= 0 ? `+$${bal.toFixed(2)}` : `-$${Math.abs(bal).toFixed(2)}`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* How to Settle Debts */}
          <div className="es-card es-settlement-card">
            <div className="es-card-heading-row"><h3>Suggested Settlement Payments</h3><button className="es-btn-link" onClick={copySettlements}>📋 Copy Summary</button></div>
            {settlements.length === 0 ? (
              <div className="es-empty-state">
                <span>🎉</span>
                <p>Everyone is all settled up! No payments needed.</p>
              </div>
            ) : (
              <ul className="es-settlement-list">
                {settlements.map((s, idx) => (
                  <li key={idx} className="es-settlement-item">
                    <div className="es-settlement-flow">
                      <span className="es-debtor">{getFriendName(s.from)}</span>
                      <span className="es-arrow">pays ➔</span>
                      <span className="es-creditor">{getFriendName(s.to)}</span>
                    </div>
                    <span className="es-settlement-amount">${s.amount.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ADD EXPENSE */}
      {activeTab === 'add' && (
        <div className="es-card es-form-card">
          <h3>Add New Expense</h3>
          {errorMsg && <div className="es-error-banner">{errorMsg}</div>}
          <form onSubmit={handleAddExpense}>
            <div className="es-form-group">
              <label>Description / Title</label>
              <input
                type="text"
                placeholder="e.g. Dinner, Hotel, Uber..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="es-form-row">
              <div className="es-form-group">
                <label>Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              <div className="es-form-group">
                <label>Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="Food">🍽️ Food & Dining</option>
                  <option value="Transport">🚗 Transport</option>
                  <option value="Groceries">🛒 Groceries</option>
                  <option value="Entertainment">🎟️ Entertainment</option>
                  <option value="Utilities">💡 Utilities</option>
                  <option value="Other">📦 Other</option>
                </select>
              </div>
            </div>

            <div className="es-form-group">
              <label>Paid by</label>
              <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
                {friends.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="es-form-group">
              <div className="es-split-header">
                <label>Split between ({splitWith.length} selected)</label>
                <button type="button" className="es-btn-link" onClick={selectAllFriends}>
                  Select All
                </button>
              </div>
              <div className="es-checkbox-grid">
                {friends.map((f) => {
                  const isChecked = splitWith.includes(f.id);
                  return (
                    <button
                      type="button"
                      key={f.id}
                      className={`es-chip ${isChecked ? 'selected' : ''}`}
                      onClick={() => toggleSplitFriend(f.id)}
                    >
                      {isChecked ? '✓ ' : '+ '}{f.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="submit" className="es-btn-primary">
              Add Expense
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: EXPENSE HISTORY */}
      {activeTab === 'expenses' && (
        <div className="es-card">
          <h3>Expense History</h3>
          {expenses.length === 0 ? (
            <div className="es-empty-state">
              <p>No expenses added yet.</p>
            </div>
          ) : (
            <div className="es-expense-list">
              {expenses.map((exp) => {
                const payerName = getFriendName(exp.paidBy);
                const perPerson = exp.splitWith.length > 0 ? exp.amount / exp.splitWith.length : 0;

                return (
                  <div key={exp.id} className="es-expense-item">
                    <div className="es-expense-left">
                      <span className="es-cat-icon">
                        {exp.category === 'Food' && '🍽️'}
                        {exp.category === 'Transport' && '🚗'}
                        {exp.category === 'Groceries' && '🛒'}
                        {exp.category === 'Entertainment' && '🎟️'}
                        {exp.category === 'Utilities' && '💡'}
                        {exp.category === 'Other' && '📦'}
                      </span>
                      <div>
                        <h4 className="es-expense-title">{exp.description}</h4>
                        <p className="es-expense-meta">
                          Paid by <strong>{payerName}</strong> • {exp.date} • Split among{' '}
                          {exp.splitWith.length} people (${perPerson.toFixed(2)}/each)
                        </p>
                      </div>
                    </div>
                    <div className="es-expense-right">
                      <span className="es-expense-amount">${exp.amount.toFixed(2)}</span>
                      <button
                        className="es-btn-icon-danger"
                        onClick={() => handleDeleteExpense(exp.id)}
                        title="Delete Expense"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FRIENDS MANAGEMENT */}
      {activeTab === 'friends' && (
        <div className="es-card">
          <h3>Manage Friends</h3>
          <form onSubmit={handleAddFriend} className="es-add-friend-form">
            <input
              type="text"
              placeholder="Enter friend's name..."
              value={newFriendName}
              onChange={(e) => setNewFriendName(e.target.value)}
            />
            <button type="submit" className="es-btn-primary">
              Add Friend
            </button>
          </form>

          <div className="es-friend-list-manage">
            {friends.map((f) => (
              <div key={f.id} className="es-friend-manage-item">
                <div className="es-avatar">{f.name[0]}</div>
                <span className="es-friend-manage-name">{f.name}</span>
                <button
                  className="es-btn-secondary-danger"
                  onClick={() => handleDeleteFriend(f.id)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
