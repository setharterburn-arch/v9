'use client';

import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';

interface ScannerProps {
    onScan: (imageSrc: string) => void;
}

const Scanner: React.FC<ScannerProps> = ({ onScan }) => {
    const webcamRef = useRef<Webcam>(null);
    const [torchOn, setTorchOn] = useState(false);

    const videoConstraints = {
        facingMode: { ideal: 'environment' },
        // advanced: [{ torch: torchOn }] // Torch support depends on browser/device
    };

    const toggleTorch = useCallback(() => {
        const stream = webcamRef.current?.video?.srcObject as MediaStream;
        const track = stream?.getVideoTracks()[0];
        if (track) {
            // @ts-ignore - torch is not in standard types yet
            const capabilities = track.getCapabilities();
            // @ts-ignore
            if (capabilities.torch) {
                track
                    .applyConstraints({
                        // @ts-ignore
                        advanced: [{ torch: !torchOn }],
                    })
                    .then(() => setTorchOn(!torchOn))
                    .catch((e) => console.error('Torch error:', e));
            } else {
                alert('Flashlight not supported on this device');
            }
        }
    }, [torchOn]);

    const capture = useCallback(() => {
        alert("Debug: CLICK RECEIVED! (Step 1/3)"); // Trace Step 1
        try {
            const imageSrc = webcamRef.current?.getScreenshot();
            if (imageSrc) {
                alert("Debug: Image Generated! (Step 2/3)"); // Trace Step 2
                onScan(imageSrc);
            } else {
                alert("Debug Error: Camera returned NULL image. (Camera might be blocked or starting up)");
            }
        } catch (e: any) {
            alert("Debug Critical Error: " + e.message);
        }
    }, [webcamRef, onScan]);

    // ... (error handling remains same)

    return (
        <div className="relative w-full h-[500px] bg-black overflow-hidden rounded-xl">
            {/* ... error UI ... */}
            {error ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white bg-gray-900 z-50">
                    <div className="text-4xl mb-4">🚫📷</div>
                    <h3 className="text-xl font-bold mb-2">Camera Blocked</h3>
                    <p className="text-gray-300 mb-4">{error}</p>
                    <p className="text-sm text-gray-500">
                        Note: iOS/Android requires <strong>HTTPS</strong> for camera access (or localhost).
                        If testing on local network (192.168.x.x), camera is often blocked by the browser.
                    </p>
                </div>
            ) : (
                <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    videoConstraints={videoConstraints}
                    className="absolute inset-0 w-full h-full object-cover"
                    onUserMediaError={onUserMediaError}
                />
            )}

            {/* Viewfinder Overlay - Explicitly Lower Z */}
            {!error && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                    <div className="w-64 h-96 border-2 border-white/50 rounded-lg relative">
                        {/* ... markers ... */}
                        <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-blue-500 -mt-0.5 -ml-0.5"></div>
                        <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-blue-500 -mt-0.5 -mr-0.5"></div>
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-blue-500 -mb-0.5 -ml-0.5"></div>
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-blue-500 -mb-0.5 -mr-0.5"></div>

                        <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-white/70 text-sm bg-black/50 px-2 py-1 rounded">Align Card Here</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Controls - EXTREME Z-INDEX and Higher Position */}
            {!error && (
                <div className="absolute bottom-10 left-0 right-0 flex justify-center items-center space-x-6 z-[9999]">
                    <button
                        onClick={toggleTorch}
                        className="bg-white/20 backdrop-blur-md p-4 rounded-full hover:bg-white/30 transition shadow-lg text-white cursor-pointer active:scale-90"
                        title="Toggle Flashlight"
                    >
                        {torchOn ? '⚡' : '🔦'}
                    </button>

                    <div className="flex flex-col items-center cursor-pointer active:scale-95 transition" onClick={capture}>
                        <div
                            className="w-20 h-20 bg-white rounded-full border-4 border-blue-500 flex items-center justify-center shadow-xl"
                        >
                            <div className="w-16 h-16 bg-blue-500 rounded-full"></div>
                        </div>
                        <span className="text-white text-xs mt-1 font-semibold shadow-black drop-shadow-md">TAP TO SCAN</span>
                    </div>

                    {/* Empty div for spacing balance */}
                    <div className="w-12"></div>
                </div>
            )}
        </div>
    );
};

export default Scanner;
