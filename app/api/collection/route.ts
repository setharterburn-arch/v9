import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { userId, card } = body;

        if (!userId || !card) {
            return NextResponse.json({ error: 'Missing data' }, { status: 400 });
        }

        const newCard = await prisma.card.create({
            data: {
                userId,
                justtcgId: card.id,
                name: card.name,
                imageUrl: card.image,
                priceAtAdd: card.price,
            },
        });

        return NextResponse.json(newCard);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to add card' }, { status: 500 });
    }
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) return NextResponse.json({ error: 'User ID required' }, { status: 400 });

    const cards = await prisma.card.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(cards);
}
