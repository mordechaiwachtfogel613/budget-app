import { useState, useEffect } from 'react'
import './App.css'

const DEFAULT_CATEGORIES = ['מזון', 'תחבורה', 'בידור', 'קניות', 'בריאות', 'חשבונות', 'אחר']
const STORAGE_KEY = 'budget_data'

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return JSON.parse(saved)
  } catch {}
  return { transactions: [], categories: DEFAULT_CATEGORIES }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
    maximumFractionDigits: 2,
  }).format(amount)
}

export default function App() {
  const [data, setData] = useState(loadData)
  const [modal, setModal] = useState(null) // 'income' | 'expense' | 'history' | 'addCategory'
  const [form, setForm] = useState({ amount: '', description: '', category: '' })
  const [newCategory, setNewCategory] = useState('')
  const [notification, setNotification] = useState(null)

  useEffect(() => {
    saveData(data)
  }, [data])

  const balance = data.transactions.reduce(
    (sum, t) => (t.type === 'income' ? sum + t.amount : sum - t.amount),
    0
  )

  const totalIncome = data.transactions
    .filter(t => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0)

  const totalExpense = data.transactions
    .filter(t => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0)

  const showNotification = (msg, type = 'success') => {
    setNotification({ msg, type })
    setTimeout(() => setNotification(null), 2500)
  }

  const openModal = (type) => {
    setForm({ amount: '', description: '', category: data.categories[0] || '' })
    setModal(type)
  }

  const closeModal = () => {
    setModal(null)
    setNewCategory('')
  }

  const submitIncome = (e) => {
    e.preventDefault()
    const amount = parseFloat(form.amount)
    if (!amount || amount <= 0) return
    const tx = {
      id: Date.now(),
      type: 'income',
      amount,
      description: form.description || 'הכנסה',
      date: new Date().toISOString(),
    }
    setData(d => ({ ...d, transactions: [tx, ...d.transactions] }))
    showNotification(`נוספה הכנסה של ${formatCurrency(amount)}`)
    closeModal()
  }

  const submitExpense = (e) => {
    e.preventDefault()
    const amount = parseFloat(form.amount)
    if (!amount || amount <= 0) return
    if (!form.category) return
    const tx = {
      id: Date.now(),
      type: 'expense',
      amount,
      category: form.category,
      description: form.description || form.category,
      date: new Date().toISOString(),
    }
    setData(d => ({ ...d, transactions: [tx, ...d.transactions] }))
    showNotification(`נוספה הוצאה של ${formatCurrency(amount)}`)
    closeModal()
  }

  const addCategory = (e) => {
    e.preventDefault()
    const cat = newCategory.trim()
    if (!cat || data.categories.includes(cat)) return
    setData(d => ({ ...d, categories: [...d.categories, cat] }))
    setNewCategory('')
    showNotification(`הקטגוריה "${cat}" נוספה`)
  }

  const deleteCategory = (cat) => {
    setData(d => ({ ...d, categories: d.categories.filter(c => c !== cat) }))
  }

  const deleteTransaction = (id) => {
    setData(d => ({ ...d, transactions: d.transactions.filter(t => t.id !== id) }))
  }

  const formatDate = (iso) => {
    const d = new Date(iso)
    return d.toLocaleDateString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const balanceColor = balance > 0 ? '#22c55e' : balance < 0 ? '#ef4444' : '#94a3b8'

  return (
    <div className="app">
      {notification && (
        <div className={`notification ${notification.type}`}>{notification.msg}</div>
      )}

      <div className="header">
        <h1 className="app-title">ניהול תקציב</h1>

        <div className="balance-card">
          <div className="balance-label">יתרה נוכחית</div>
          <div className="balance-amount" style={{ color: balanceColor }}>
            {formatCurrency(balance)}
          </div>
          <div className="balance-stats">
            <span className="stat income-stat">↑ {formatCurrency(totalIncome)}</span>
            <span className="stat expense-stat">↓ {formatCurrency(totalExpense)}</span>
          </div>
        </div>
      </div>

      <div className="main-buttons">
        <button className="big-btn income-btn" onClick={() => openModal('income')}>
          <span className="btn-icon">+</span>
          <span className="btn-label">הכנסה</span>
        </button>
        <button className="big-btn expense-btn" onClick={() => openModal('expense')}>
          <span className="btn-icon">−</span>
          <span className="btn-label">הוצאה</span>
        </button>
      </div>

      <div className="history-section">
        <button className="history-btn" onClick={() => setModal('history')}>
          היסטוריית עסקאות ({data.transactions.length})
        </button>
      </div>

      {/* INCOME MODAL */}
      {modal === 'income' && (
        <div className="overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header income-header">
              <h2>הוסף הכנסה</h2>
              <button className="close-btn" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={submitIncome} className="modal-form">
              <div className="field">
                <label>סכום (₪)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  autoFocus
                  required
                />
              </div>
              <div className="field">
                <label>פירוט</label>
                <input
                  type="text"
                  placeholder="מה מקור ההכנסה?"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <button type="submit" className="submit-btn income-submit">הוסף הכנסה</button>
            </form>
          </div>
        </div>
      )}

      {/* EXPENSE MODAL */}
      {modal === 'expense' && (
        <div className="overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header expense-header">
              <h2>הוסף הוצאה</h2>
              <button className="close-btn" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={submitExpense} className="modal-form">
              <div className="field">
                <label>סכום (₪)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  autoFocus
                  required
                />
              </div>
              <div className="field">
                <label>קטגוריה</label>
                <div className="categories-grid">
                  {data.categories.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      className={`cat-chip ${form.category === cat ? 'selected' : ''}`}
                      onClick={() => setForm(f => ({ ...f, category: cat }))}
                    >
                      {cat}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="cat-chip add-cat-chip"
                    onClick={() => setModal('addCategory')}
                  >
                    + קטגוריה
                  </button>
                </div>
              </div>
              <div className="field">
                <label>פירוט (אופציונלי)</label>
                <input
                  type="text"
                  placeholder="הוסף פירוט..."
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <button type="submit" className="submit-btn expense-submit" disabled={!form.category}>
                הוסף הוצאה
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD CATEGORY MODAL */}
      {modal === 'addCategory' && (
        <div className="overlay" onClick={() => setModal('expense')}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>ניהול קטגוריות</h2>
              <button className="close-btn" onClick={() => setModal('expense')}>✕</button>
            </div>
            <div className="modal-form">
              <form onSubmit={addCategory} className="add-cat-form">
                <input
                  type="text"
                  placeholder="שם קטגוריה חדשה"
                  value={newCategory}
                  onChange={e => setNewCategory(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="submit-btn">הוסף</button>
              </form>
              <div className="categories-list">
                {data.categories.map(cat => (
                  <div key={cat} className="cat-row">
                    <span>{cat}</span>
                    <button className="del-cat-btn" onClick={() => deleteCategory(cat)}>✕</button>
                  </div>
                ))}
              </div>
              <button className="submit-btn back-btn" onClick={() => setModal('expense')}>
                חזור להוצאה
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HISTORY MODAL */}
      {modal === 'history' && (
        <div className="overlay" onClick={closeModal}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>היסטוריית עסקאות</h2>
              <button className="close-btn" onClick={closeModal}>✕</button>
            </div>
            <div className="history-list">
              {data.transactions.length === 0 ? (
                <div className="empty-state">אין עסקאות עדיין</div>
              ) : (
                data.transactions.map(tx => (
                  <div key={tx.id} className={`tx-row ${tx.type}`}>
                    <div className="tx-info">
                      <div className="tx-desc">{tx.description}</div>
                      {tx.category && <div className="tx-cat">{tx.category}</div>}
                      <div className="tx-date">{formatDate(tx.date)}</div>
                    </div>
                    <div className="tx-right">
                      <div className={`tx-amount ${tx.type}`}>
                        {tx.type === 'income' ? '+' : '−'}{formatCurrency(tx.amount)}
                      </div>
                      <button className="del-tx-btn" onClick={() => deleteTransaction(tx.id)}>🗑</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
