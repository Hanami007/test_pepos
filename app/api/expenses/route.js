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

    try {
        const query = 'SELECT * FROM expenses WHERE user_id = ? ORDER BY created_at DESC';
        const [expenses] = await db.query(query, [user.userId]);
        return NextResponse.json({ expenses }, { status: 200 });
    } catch (error) {
        console.error('Fetch expenses error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(request) {
    const user = authenticate(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const body = await request.json();
        const { amount, category, description } = body;

        if (!amount || isNaN(amount) || !category) {
            return NextResponse.json({ error: 'Valid amount and category are required' }, { status: 400 });
        }

        const [result] = await db.query(
            'INSERT INTO expenses (user_id, amount, category, description) VALUES (?, ?, ?, ?)',
            [user.userId, parseFloat(amount), category, description || '']
        );

        return NextResponse.json({ message: 'Expense added', expenseId: result.insertId }, { status: 201 });
    } catch (error) {
        console.error('Add expense error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
