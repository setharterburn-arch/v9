import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { email } = body;

        // Simple find or create for demo purposes
        // in real app, would use auth provider
        let user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            user = await prisma.user.create({
                data: {
                    email,
                    passwordHash: 'placeholder', // In real app, hash password
                    isPremium: true, // Default to premium for dev
                    scansUsed: 0,
                },
            });
        }

        return NextResponse.json(user);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to create/get user' }, { status: 500 });
    }
}
