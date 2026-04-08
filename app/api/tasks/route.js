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

export async function GET(request) {
    const user = authenticate(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('q') || '';
    const status = searchParams.get('status') || '';

    try {
        let query = 'SELECT * FROM tasks WHERE user_id = ?';
        const params = [user.userId];

        if (search) {
            query += ' AND (title LIKE ? OR description LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }

        if (status) {
            query += ' AND status = ?';
            params.push(status);
        }

        query += ' ORDER BY created_at DESC';

        const [tasks] = await db.query(query, params);
        return NextResponse.json({ tasks }, { status: 200 });
    } catch (error) {
        console.error('Fetch tasks error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(request) {
    const user = authenticate(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const body = await request.json();
        const { title, description, status } = body;

        if (!title) {
            return NextResponse.json({ error: 'Title is required' }, { status: 400 });
        }

        const [result] = await db.query(
            'INSERT INTO tasks (user_id, title, description, status) VALUES (?, ?, ?, ?)',
            [user.userId, title, description || '', status || 'To Do']
        );

        return NextResponse.json({ message: 'Task created', taskId: result.insertId }, { status: 201 });
    } catch (error) {
        console.error('Create task error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
