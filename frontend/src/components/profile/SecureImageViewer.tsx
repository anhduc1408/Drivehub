import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Shield, RefreshCw, ZoomIn, X } from 'lucide-react';

interface SecureImageViewerProps {
  title: string;
  src?: string | null;
  alt: string;
  allowRotate?: boolean;
  orientation?: 'horizontal' | 'vertical';
}

export function SecureImageViewer({ 
  title, 
  src, 
  alt, 
  allowRotate = true,
  orientation = 'horizontal'
}: SecureImageViewerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rotation, setRotation] = useState(0);

  const handleRotate = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRotation((prev) => prev + 90);
  };

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-lg p-3 relative group overflow-hidden">
        <div className="flex justify-between items-center mb-3 px-1">
          <span className="text-sm font-medium text-gray-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-600" />
            {title}
          </span>
          {allowRotate && (
            <button 
              className="text-gray-500 hover:bg-gray-100 hover:text-blue-600 rounded-full p-1.5 transition-colors" 
              title="Xoay ảnh"
              onClick={handleRotate}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>
        <div 
          className={`relative bg-gray-50 border border-gray-100 ${orientation === 'vertical' ? 'aspect-[5/8]' : 'aspect-[8/5]'} rounded-md flex items-center justify-center overflow-hidden cursor-pointer group`} 
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => {
            if (src) setIsModalOpen(true);
          }}
        >
          {src && (
            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
              <ZoomIn className="text-white w-8 h-8" />
            </div>
          )}
          {src ? (
            <img 
              alt={alt} 
              src={src} 
              className="absolute object-contain pointer-events-none select-none transition-all duration-300"
              style={{ 
                top: '50%',
                left: '50%',
                transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
                width: rotation % 180 !== 0 ? (orientation === 'vertical' ? '160%' : '62.5%') : '100%',
                height: rotation % 180 !== 0 ? (orientation === 'vertical' ? '62.5%' : '160%') : '100%'
              }}
              draggable={false}
            />
          ) : (
            <span className="text-on-surface-variant font-body-md">Không có ảnh</span>
          )}
          <div className="absolute inset-0 pointer-events-none flex flex-wrap opacity-10 -rotate-12 items-center justify-center overflow-hidden select-none">
            <span className="text-xl font-bold text-on-surface whitespace-nowrap p-4">CONFIDENTIAL - DRIVEHUB</span>
          </div>
        </div>
        <p className="text-[10px] text-center text-on-surface-variant mt-1 italic">Nhấp vào ảnh để phóng to</p>
      </div>

      {isModalOpen && src && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div className="relative max-w-5xl max-h-screen w-full h-full flex flex-col items-center justify-center">
            <button 
              className="absolute top-4 right-4 text-white hover:text-gray-300 bg-black/50 hover:bg-black/70 rounded-full p-2 transition-all z-10 flex gap-2"
              onClick={(e) => {
                e.stopPropagation();
                setIsModalOpen(false);
              }}
            >
              <X className="w-6 h-6" />
            </button>
            
            {/* Rotate button also in modal */}
            {allowRotate && (
              <button 
                className="absolute top-4 right-16 text-white hover:text-gray-300 bg-black/50 hover:bg-black/70 rounded-full p-2 transition-all z-10"
                title="Xoay ảnh"
                onClick={handleRotate}
              >
                <RefreshCw className="w-6 h-6" />
              </button>
            )}

            <img 
              src={src} 
              alt={alt} 
              className="object-contain rounded-lg shadow-2xl transition-transform duration-300"
              style={{ 
                transform: `rotate(${rotation}deg)`,
                maxHeight: rotation % 180 !== 0 ? '90vw' : '90vh',
                maxWidth: rotation % 180 !== 0 ? '90vh' : '100%',
              }}
              onClick={(e) => e.stopPropagation()} 
            />
            <p className="text-white mt-4 font-medium bg-black/50 px-4 py-2 rounded-full">{title}</p>
          </div>
        </div>
      )}
    </>
  );
}
