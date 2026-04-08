'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

export default function FinancePage() {
    const [expenses, setExpenses] = useState([]);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    
    // Form state
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('Food');
    const [description, setDescription] = useState('');

    const router = useRouter();
    const categories = ['Food', 'Transport', 'Entertainment', 'Bills', 'Other'];
    const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

    const fetchData = async () => {
        try {
            const [userRes, expRes] = await Promise.all([
                fetch('/api/auth/me'),
                fetch('/api/expenses')
            ]);
            
            if (userRes.ok && expRes.ok) {
                const userData = await userRes.json();
                const expData = await expRes.json();
                setUser(userData.user);
                setExpenses(expData.expenses);
            } else {
                router.push('/');
            }
        } catch (err) {
            console.error('Fetch error', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAddExpense = async (e) => {
        e.preventDefault();
        if (!amount || isNaN(amount)) return alert('Please enter a valid amount');
        
        const res = await fetch('/api/expenses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount, category, description })
        });
        
        if (res.ok) {
            setAmount('');
            setDescription('');
            fetchData();
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this expense?')) return;
        await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
        fetchData();
    };

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/');
    };

    // Calculate chart data
    const chartData = categories.map(cat => ({
        name: cat,
        value: expenses.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0)
    })).filter(data => data.value > 0);

    const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);

    if (loading && !user) return <div style={{padding: '2rem'}}>Loading...</div>;

    return (
        <div className="dashboard-container">
            <header className="header">
                <h1>Financial Tracking</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Link href="/dashboard" className="btn-primary" style={{ background: '#4f46e5' }}>
                        View Tasks
                    </Link>
                    <span>Hello, {user?.username}</span>
                    <button className="btn-danger" onClick={handleLogout}>Logout</button>
                </div>
            </header>

            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                {/* Add Expense Form */}
                <div className="glass-panel" style={{ flex: '1 1 300px', padding: '2rem' }}>
                    <h2 style={{ marginBottom: '1rem' }}>Add Expense</h2>
                    <form onSubmit={handleAddExpense} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div className="form-group">
                            <label>Amount (฿)</label>
                            <input 
                                type="number" 
                                required 
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                            />
                        </div>
                        <div className="form-group">
                            <label>Category</label>
                            <select value={category} onChange={e => setCategory(e.target.value)}>
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Description</label>
                            <input 
                                type="text" 
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                            />
                        </div>
                        <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }}>Add Expense</button>
                    </form>
                </div>

                {/* Summary Chart */}
                <div className="glass-panel" style={{ flex: '2 1 400px', padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <h2 style={{ marginBottom: '1rem', width: '100%' }}>Expense Summary: ฿{totalExpense.toLocaleString()}</h2>
                    {chartData.length > 0 ? (
                        <div style={{ width: '100%', height: '300px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={100}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[categories.indexOf(entry.name)]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => `฿${value}`} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div style={{ padding: '3rem', color: 'var(--text-secondary)' }}>No expenses recorded yet.</div>
                    )}
                </div>
            </div>

            {/* Expense List */}
            <div className="glass-panel" style={{ marginTop: '2rem', padding: '2rem' }}>
                <h2 style={{ marginBottom: '1rem' }}>Recent Expenses</h2>
                <div style={{ display: 'grid', gap: '1rem' }}>
                    {expenses.map(expense => (
                        <div key={expense.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem' }}>
                            <div>
                                <div style={{ fontWeight: '600', fontSize: '1.1rem' }}>฿{expense.amount.toLocaleString()} <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginLeft: '0.5rem' }}>{expense.category}</span></div>
                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>{expense.description || '-'}</div>
                            </div>
                            <button className="btn-icon" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(expense.id)}>Delete</button>
                        </div>
                    ))}
                    {expenses.length === 0 && <div style={{ color: 'var(--text-secondary)' }}>No expenses found.</div>}
                </div>
            </div>
        </div>
    );
}
