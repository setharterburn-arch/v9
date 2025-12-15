'use client';

import { useState } from 'react';
import Scanner from '@/components/Scanner';
import axios from 'axios';
import Link from 'next/link';

interface CardData {
  id: string; // justtcg id
  name: string;
  price: number | null;
  image: string | null;
  setName: string | null;
}

export default function Home() {
  const [scannedCard, setScannedCard] = useState<CardData | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userScans, setUserScans] = useState(0);
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize User
  useState(() => {
    const initUser = async () => {
      let storedId = localStorage.getItem('tcg_user_uuid');
      let storedEmail = localStorage.getItem('tcg_user_email');

      const email = storedEmail || `user_${Date.now()}@example.com`;

      try {
        // Create or Get user
        // If we have an ID, we could verify it, but for now just post email ensures we get fresh state
        const res = await axios.post('/api/user', { email });
        if (res.data) {
          setUserId(res.data.id);
          setIsPremium(res.data.isPremium);
          setUserScans(res.data.scansUsed);
          localStorage.setItem('tcg_user_email', res.data.email);
          localStorage.setItem('tcg_user_uuid', res.data.id);
        }
      } catch (e) {
        console.error("Auth error", e);
      }
    };
    if (typeof window !== 'undefined') initUser();
  });

  const handleSubscribe = async () => {
    if (!userId) return;
    // Mock payment
    if (confirm('Confirm subscription for $4.99/mo?')) {
      await prismaUpdatesMock(); // Needs API endpoint
      setIsPremium(true);
      setError(null);
      alert('Subscribed! Unlimited scans active.');
    }
  };

  // Helper to update sub status via API
  const prismaUpdatesMock = async () => {
    // Create endpoint for this or just assume success if we had one
    // I'll add an endpoint for subscription update
    await axios.post('/api/user/subscribe', { userId });
  };

  const handleScan = async (imageSrc: string) => {
    if (loading) return;
    if (!userId) {
      alert("System Initializing... Please wait 5 seconds and try again. If this persists, the Database connection failed.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await axios.post('/api/identify', {
        image: imageSrc,
        userId
      });

      const data = res.data;
      // Handle both old array format and new object format with debug info
      const matches = data.matches || (Array.isArray(data) ? data : []);
      const debugInfo = data.debug || {};

      if (matches && matches.length > 0) {
        const card = matches[0];

        // Robust extraction logic
        const price = card.price ?? card.variants?.[0]?.price ?? null;
        let image = card.image || card.imageUrl || null;

        // Fallback: Construct TCGPlayer image if ID exists
        if (!image && card.tcgplayerId) {
          image = `https://product-images.tcgplayer.com/fit-in/437x437/${card.tcgplayerId}.jpg`;
        }

        setScannedCard({
          id: card.id,
          name: card.name,
          price: price,
          image: image,
          // API returns 'set_name' (e.g. "Boundaries Crossed") and 'set' (id like "boundaries-crossed")
          setName: card.set_name || card.set || null,
          // Store raw debug data for display
          ...debugInfo
        });
        // Update local scan count estimate
        if (!isPremium) setUserScans(prev => prev + 1);
      } else {
        setError(`No card identified.`);
      }
    } catch (err: any) {
      if (err.response) {
        // Show the actual error from server
        const msg = err.response.data?.details?.message || err.response.data?.error || 'Server Error';
        setError(msg);
      } else {
        console.error(err);
        setError('Error identifying card');
      }
    } finally {
      // Don't auto-hide loading immediately, let UI settle
      setLoading(false);
    }
  };

  const addToCollection = async () => {
    if (!scannedCard || !userId) return;
    try {
      await axios.post('/api/collection', { userId, card: scannedCard });
      alert('Added to collection!');
      setScannedCard(null); // Reset
    } catch (e) {
      alert('Failed to add');
    }
  };

  return (
    <main className="min-h-screen bg-gray-100 p-4 font-sans text-gray-900">
      <header className="mb-6 text-center">
        <h1 className="text-3xl font-bold text-blue-600">TCG Scanner</h1>
        <p className="text-xs text-gray-400">v2.3 (Precision)</p>
        <p className="text-gray-500 text-sm">Take a photo of the card</p>
      </header>

      <div className="max-w-md mx-auto space-y-6">
        <div className="shadow-xl rounded-xl overflow-hidden bg-white">
          <Scanner onScan={handleScan} />
        </div>

        {error && (
          <div className="bg-red-100 text-red-700 p-3 rounded-lg text-center text-sm">
            {error}
          </div>
        )}

        {loading && !scannedCard && (
          <div className="text-center py-4 text-blue-500 animate-pulse">
            Analyzing Card...
          </div>
        )}

        {scannedCard && (
          <div className="bg-white p-6 rounded-xl shadow-lg border border-blue-50">
            <h2 className="text-xl font-bold mb-1">{scannedCard.name}</h2>
            {scannedCard.setName && (
              <p className="text-sm text-gray-500 mb-3 px-2 py-0.5 bg-gray-100 rounded inline-block">{scannedCard.setName}</p>
            )}

            {scannedCard.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={scannedCard.image} alt={scannedCard.name} className="w-full h-64 object-contain mb-4 rounded bg-gray-50" />
            )}

            <div className="flex justify-between items-center mb-6 p-4 bg-gray-50 rounded-lg">
              <span className="text-gray-600 font-medium">Market Value</span>
              <span className="text-3xl font-bold text-green-600">
                {scannedCard.price ? `$${scannedCard.price.toFixed(2)}` : 'N/A'}
              </span>
            </div>

            {/* DEBUG SECTION - REMOVE LATER */}
            <details className="mb-4 text-xs text-gray-400">
              <summary>Debug Info</summary>
              <pre className="bg-gray-100 p-2 rounded mt-2 overflow-auto">
                {JSON.stringify(scannedCard, null, 2)}
              </pre>
            </details>

            <button
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition shadow-md"
              onClick={addToCollection}
            >
              Add to Collection
            </button>

            <button
              className="w-full mt-3 py-2 text-gray-500 text-sm hover:text-gray-700 font-medium"
              onClick={() => setScannedCard(null)}
            >
              Scan Another Card
            </button>
          </div>
        )}

        {/* Subscription Info */}
        <div className="bg-white p-4 rounded-xl shadow text-center">
          <p className="text-gray-600 mb-2">
            Status: <span className="font-bold">{isPremium ? 'Premium (Unlimited)' : 'Free Plan'}</span>
          </p>
          {!isPremium && (
            <>
              <p className="text-sm text-gray-500 mb-3">{20 - userScans} scans remaining</p>
              <button
                onClick={handleSubscribe}
                className="bg-yellow-500 text-white px-6 py-2 rounded-full font-bold hover:bg-yellow-600 transition"
              >
                Subscribe $4.99/mo
              </button>
            </>
          )}
        </div>

        <div className="text-center">
          <Link href="/collection" className="text-blue-600 font-semibold hover:underline">
            View My Collection
          </Link>
        </div>
      </div>
    </main>
  );
}
