'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';

interface Card {
    id: string; // internal DB id
    justtcgId: string;
    name: string;
    imageUrl: string | null;
    priceAtAdd: number | null;
    condition: string | null;
    createdAt: string;
}

export default function CollectionPage() {
    const [cards, setCards] = useState<Card[]>([]);
    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState<string | null>(null);

    useEffect(() => {
        // Client-side auth check (same as homepage)
        const storedEmail = localStorage.getItem('tcg_user_id');
        // We need the actual ID, not email, but for this demo we rely on what page was doing.
        // Wait, page.tsx was fetching ID based on email or creating new.
        // We should probably share that logic or store the ID.
        // Let's assume for now we re-fetch user by email or handle it better.

        // BETTER FIX: Store the UUID in localStorage in page.tsx? 
        // Currently page.tsx does: localStorage.setItem('tcg_user_id', res.data.email); 
        // It should probably store the ID too for easier API calls.
        // I will update page.tsx to store ID as well.

        // For now, let's try to get ID from localstorage if updated, or fetch user again.
        const run = async () => {
            // quick hack: fetch user by email again to get ID
            if (storedEmail) {
                try {
                    const res = await axios.post('/api/user', { email: storedEmail });
                    setUserId(res.data.id);
                    fetchCollection(res.data.id);
                } catch (e) {
                    console.error(e);
                    setLoading(false);
                }
            } else {
                setLoading(false);
            }
        };
        run();
    }, []);

    const fetchCollection = async (uid: string) => {
        try {
            const res = await axios.get(`/api/collection?userId=${uid}`);
            setCards(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen bg-gray-100 p-4 font-sans text-gray-900">
            <header className="mb-6 flex justify-between items-center">
                <h1 className="text-3xl font-bold text-blue-600">My Collection</h1>
                <Link href="/" className="bg-white text-blue-600 px-4 py-2 rounded-lg font-semibold border border-blue-200 hover:bg-blue-50">
                    ← Scan More
                </Link>
            </header>

            {loading ? (
                <div className="text-center py-10">Loading collection...</div>
            ) : (
                <>
                    {cards.length === 0 ? (
                        <div className="text-center py-20 text-gray-500">
                            <p>No cards scanned yet.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {cards.map(card => (
                                <div key={card.id} className="bg-white p-4 rounded-xl shadow border border-gray-100 flex space-x-4">
                                    {card.imageUrl && (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={card.imageUrl} alt={card.name} className="w-20 h-28 object-contain rounded bg-gray-50" />
                                    )}
                                    <div className="flex-1">
                                        <h3 className="font-bold text-lg leading-tight">{card.name}</h3>
                                        <p className="text-sm text-gray-500 mt-1">Added: {new Date(card.createdAt).toLocaleDateString()}</p>
                                        <div className="mt-2 text-green-600 font-bold">
                                            ${card.priceAtAdd?.toFixed(2) || 'N/A'}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {cards.length > 0 && (
                        <div className="mt-8 bg-blue-600 text-white p-4 rounded-xl text-center">
                            <p className="text-lg">Total Value</p>
                            <p className="text-3xl font-bold">
                                ${cards.reduce((acc, c) => acc + (c.priceAtAdd || 0), 0).toFixed(2)}
                            </p>
                        </div>
                    )}
                </>
            )}
        </main>
    );
}
