import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import db from '@/lib/db';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-task-management';

const authenticate = (request) => {
    const token = request.cookies.get('token');
    if (!token) return null;
    try {
        return jwt.verify(token.value, JWT_SECRET);
    } catch {
        return null;
    }
};

export async function PUT(request, { params }) {
    const user = authenticate(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;

    try {
        const body = await request.json();
        const { title, description, status } = body;

        // Check ownership
        const [tasks] = await db.query('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [id, user.userId]);
        if (tasks.length === 0) {
            return NextResponse.json({ error: 'Task not found or unauthorized' }, { status: 404 });
        }

        await db.query(
            'UPDATE tasks SET title = ?, description = ?, status = ? WHERE id = ?',
            [title, description, status, id]
        );

        return NextResponse.json({ message: 'Task updated successfully' }, { status: 200 });
    } catch (error) {
        console.error('Update task error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function DELETE(request, { params }) {
    const user = authenticate(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;

    try {
        // Check ownership
        const [tasks] = await db.query('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [id, user.userId]);
        if (tasks.length === 0) {
            return NextResponse.json({ error: 'Task not found or unauthorized' }, { status: 404 });
        }

        await db.query('DELETE FROM tasks WHERE id = ?', [id]);

        return NextResponse.json({ message: 'Task deleted successfully' }, { status: 200 });
    } catch (error) {
        console.error('Delete task error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
