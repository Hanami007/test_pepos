'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
    const [tasks, setTasks] = useState([]);
    const [user, setUser] = useState(null);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    
    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentTask, setCurrentTask] = useState(null); // null for new task
    
    const router = useRouter();

    const fetchTasks = async (query = '') => {
        try {
            const res = await fetch(`/api/tasks${query ? `?q=${query}` : ''}`);
            if (res.ok) {
                const data = await res.json();
                setTasks(data.tasks);
            } else if (res.status === 401) {
                router.push('/');
            }
        } catch (error) {
            console.error('Fetch error', error);
        }
    };

    const fetchUser = async () => {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
            const data = await res.json();
            setUser(data.user);
        } else {
            router.push('/');
        }
    };

    useEffect(() => {
        fetchUser();
        fetchTasks();
    }, []);

    const handleSearch = (e) => {
        setSearch(e.target.value);
        // Basic debounce
        setTimeout(() => fetchTasks(e.target.value), 300);
    };

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/');
    };

    const openModal = (task = null) => {
        setCurrentTask(task || { title: '', description: '', status: 'To Do' });
        setIsModalOpen(true);
    };

    const saveTask = async (e) => {
        e.preventDefault();
        const method = currentTask.id ? 'PUT' : 'POST';
        const url = currentTask.id ? `/api/tasks/${currentTask.id}` : '/api/tasks';
        
        await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(currentTask)
        });
        setIsModalOpen(false);
        fetchTasks(search);
    };

    const deleteTask = async (id) => {
        if (!confirm('Are you sure you want to delete this task?')) return;
        await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
        fetchTasks(search);
    };

    const changeStatus = async (task, newStatus) => {
        await fetch(`/api/tasks/${task.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...task, status: newStatus })
        });
        fetchTasks(search);
    };

    if (loading && !user) return <div style={{padding: '2rem'}}>Loading...</div>;

    const columns = ['To Do', 'Doing', 'Done'];

    return (
        <div className="dashboard-container">
            <header className="header">
                <h1>Task Management</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button className="btn-primary" style={{ background: '#4f46e5' }} onClick={() => router.push('/finance')}>
                        View Finance
                    </button>
                    <span>Hello, {user?.username}</span>
                    <button className="btn-danger" onClick={handleLogout}>Logout</button>
                </div>
            </header>

            <div className="controls">
                <input 
                    type="text" 
                    className="search-input" 
                    placeholder="Search tasks..." 
                    value={search}
                    onChange={handleSearch}
                />
                <button className="btn-primary" onClick={() => openModal()}>+ Add Task</button>
            </div>

            <main className="kanban-board">
                {columns.map(col => (
                    <div key={col} className="column glass-panel">
                        <div className="column-header">
                            <div>
                                <span className={`status-indicator status-${col.toLowerCase().replace(' ', '')}`}></span>
                                {col}
                            </div>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                {tasks.filter(t => t.status === col).length} Tasks
                            </span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem' }}>
                            {tasks.filter(t => t.status === col).map(task => (
                                <div key={task.id} className="task-card glass-panel" style={{ background: 'rgba(30, 41, 59, 0.9)' }}>
                                    <div className="task-title">{task.title}</div>
                                    <div className="task-desc">{task.description}</div>
                                    <select 
                                        value={task.status} 
                                        onChange={(e) => changeStatus(task, e.target.value)}
                                        style={{ width: '100%', marginBottom: '1rem', padding: '0.4rem', fontSize: '0.85rem' }}
                                    >
                                        <option value="To Do">To Do</option>
                                        <option value="Doing">Doing</option>
                                        <option value="Done">Done</option>
                                    </select>
                                    <div className="task-actions">
                                        <button className="btn-icon" onClick={() => openModal(task)}>Edit</button>
                                        <button className="btn-icon" style={{ color: '#ef4444' }} onClick={() => deleteTask(task.id)}>Delete</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </main>

            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass-panel">
                        <h2 style={{ marginBottom: '1.5rem' }}>{currentTask.id ? 'Edit Task' : 'New Task'}</h2>
                        <form onSubmit={saveTask}>
                            <div className="form-group">
                                <label>Title</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={currentTask.title}
                                    onChange={e => setCurrentTask({...currentTask, title: e.target.value})}
                                />
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <textarea 
                                    rows="4"
                                    value={currentTask.description}
                                    onChange={e => setCurrentTask({...currentTask, description: e.target.value})}
                                ></textarea>
                            </div>
                            <div className="form-group">
                                <label>Status</label>
                                <select 
                                    value={currentTask.status}
                                    onChange={e => setCurrentTask({...currentTask, status: e.target.value})}
                                >
                                    <option value="To Do">To Do</option>
                                    <option value="Doing">Doing</option>
                                    <option value="Done">Done</option>
                                </select>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                                <button type="button" className="btn-icon" onClick={() => setIsModalOpen(false)}>Cancel</button>
                                <button type="submit" className="btn-primary">Save</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
