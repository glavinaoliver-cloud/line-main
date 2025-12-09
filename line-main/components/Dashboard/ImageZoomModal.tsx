import React from 'react';
import { ZoomIn, ZoomOut, RotateCcw, X } from 'lucide-react';

interface ImageZoomModalProps {
    selectedImage: string | null;
    zoomLevel: number;
    onClose: () => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onResetZoom: () => void;
    onWheel: (e: React.WheelEvent) => void;
}

const ImageZoomModal: React.FC<ImageZoomModalProps> = ({
    selectedImage,
    zoomLevel,
    onClose,
    onZoomIn,
    onZoomOut,
    onResetZoom,
    onWheel
}) => {
    if (!selectedImage) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/95 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onClose}
        >
            {/* Controls */}
            <div
                className="absolute top-6 right-6 flex gap-2"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="bg-white/10 backdrop-blur-md rounded-full p-1 flex gap-1 border border-white/10">
                    <button onClick={onZoomOut} className="p-2 hover:bg-white/20 text-white rounded-full transition-colors">
                        <ZoomOut size={20} />
                    </button>
                    <button onClick={onResetZoom} className="p-2 hover:bg-white/20 text-white rounded-full transition-colors">
                        <RotateCcw size={20} />
                    </button>
                    <button onClick={onZoomIn} className="p-2 hover:bg-white/20 text-white rounded-full transition-colors">
                        <ZoomIn size={20} />
                    </button>
                </div>
                <button onClick={onClose} className="p-3 bg-white/10 hover:bg-red-500/80 text-white rounded-full transition-colors border border-white/10 ml-2">
                    <X size={20} />
                </button>
            </div>

            {/* Image Container */}
            <div
                className="w-full h-full flex items-center justify-center overflow-hidden p-4 md:p-12"
                onWheel={onWheel}
            >
                <img
                    src={selectedImage}
                    alt="Zoomed"
                    className="max-w-full max-h-full object-contain transition-transform duration-200 ease-out cursor-move shadow-2xl rounded-lg"
                    style={{ transform: `scale(${zoomLevel})` }}
                    onClick={(e) => e.stopPropagation()}
                />
            </div>

            {/* Zoom Indicator */}
            <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 bg-white/10 backdrop-blur-md border border-white/10 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg">
                {Math.round(zoomLevel * 100)}%
            </div>
        </div>
    );
};

export default ImageZoomModal;
