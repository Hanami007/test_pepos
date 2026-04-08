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

export async function DELETE(request, { params }) {
    const user = authenticate(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;

    try {
        const [expenses] = await db.query('SELECT * FROM expenses WHERE id = ? AND user_id = ?', [id, user.userId]);
        if (expenses.length === 0) {
            return NextResponse.json({ error: 'Expense not found or unauthorized' }, { status: 404 });
        }

        await db.query('DELETE FROM expenses WHERE id = ?', [id]);

        return NextResponse.json({ message: 'Expense deleted successfully' }, { status: 200 });
    } catch (error) {
        console.error('Delete expense error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
