import React, { useRef, useState } from 'react';
import { Camera, AlertCircle, Loader2, Cpu, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PortraitUploaderProps {
  onImageSelected: (file: File) => void;
  error?: string;
  isProcessing?: boolean;
  initialImage?: string | null;
}

export function PortraitUploader({ onImageSelected, error, isProcessing, initialImage }: PortraitUploaderProps) {
  const [preview, setPreview] = useState<string | null>(initialImage || null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | undefined>(error);
  const [localProcessing, setLocalProcessing] = useState<boolean>(isProcessing || false);

  const validatePortrait = (file: File) => {
    setLocalProcessing(true);
    setLocalError(undefined);
    // Wait until validation finishes before passing to parent

    const img = new Image();
    img.onload = () => {
      // 1. Check aspect ratio (allow 3x4 to 3x6)
      const ratio = img.width / img.height;
      if (ratio > 0.85 || ratio < 0.45) {
        setLocalError("Ảnh tải lên không đúng tỷ lệ (Hỗ trợ từ 3x4 đến 3x6).");
        setLocalProcessing(false);
        return;
      }
      
      // 2. Check background color (blue)
      const canvas = document.createElement('canvas');
      canvas.width = 100; // scale down for performance
      canvas.height = 133;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 100, 133);
        const imgData = ctx.getImageData(0, 0, 100, 133).data;
        let blueCount = 0;
        let totalSampled = 0;
        
        // Sample the top 20% and left/right 10% edges which should be mostly background
        for (let y = 0; y < 133; y += 2) {
          for (let x = 0; x < 100; x += 2) {
            if (y < 26 || x < 10 || x > 90) {
              const i = (y * 100 + x) * 4;
              const r = imgData[i];
              const g = imgData[i+1];
              const b = imgData[i+2];
              totalSampled++;
              
              // Blue background condition: B is dominant
              if (b > r + 30 && b > g && b > 80) {
                blueCount++;
              }
            }
          }
        }
        
        const blueRatio = blueCount / totalSampled;
        if (blueRatio < 0.4) {
          setLocalError("Ảnh tải lên không đạt chuẩn phông nền xanh dương. Vui lòng thử lại.");
        } else {
          onImageSelected(file); // Validation passed
        }
      }
      setLocalProcessing(false);
    };
    img.src = URL.createObjectURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPreview(URL.createObjectURL(file));
      validatePortrait(file);
    }
  };

  return (
    <div className="mb-6">
      <label className="font-label-md text-[14px] font-medium text-[#4a4a4a] mb-2 block">Ảnh chân dung 3x4</label>
      <div className="flex gap-6 items-start">
        <div 
          className="w-32 h-40 border-[2px] border-dashed border-[#d9d9d9] rounded-lg flex flex-col items-center justify-center bg-white hover:bg-gray-50 transition-colors cursor-pointer relative group overflow-hidden"
          onClick={() => fileInputRef.current?.click()}
        >
          {preview ? (
            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
          ) : (
            <>
              <Camera className="text-[#a0a0a0] group-hover:text-primary transition-colors w-8 h-8 mb-2" />
              <span className="font-label-sm text-[12px] text-[#a0a0a0] text-center px-2">Tải ảnh lên<br/>(Max 5MB)</span>
            </>
          )}
          {localProcessing && (
            <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#1967d2]" />
            </div>
          )}
          <input 
            ref={fileInputRef}
            type="file" 
            accept="image/jpeg, image/png" 
            className="hidden" 
            onChange={handleFileChange}
          />
        </div>
        
        <div className="flex-1 space-y-3">
          <div className="bg-[#e8f0fe] rounded p-4 text-sm">
            <p className="font-label-md text-[14px] font-semibold text-[#1967d2] mb-2 flex items-center gap-2">
              <Cpu size={18} />
              Hệ thống AI tự động kiểm tra ảnh thẻ
            </p>
            <ul className="space-y-2 mt-2">
              <li className="flex items-center gap-2 font-body-md text-[13px] text-[#6b7280]">
                <Minus size={16} className="opacity-50 shrink-0" />
                <span>Đúng tỷ lệ (Từ 3x4 đến 3x6)</span>
              </li>
              <li className={cn("flex items-center gap-2 font-body-md text-[13px]", localError ? "text-[#d32f2f]" : "text-[#6b7280]")}>
                {localError ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <Minus size={16} className="opacity-50 shrink-0" />
                )}
                <span>{localError ? "Phát hiện sai phông nền (Yêu cầu nền xanh dương)" : "Phông nền chuẩn xanh dương"}</span>
              </li>
              <li className="flex items-center gap-2 font-body-md text-[13px] text-[#6b7280]">
                <Minus size={16} className="opacity-50 shrink-0" />
                <span>Mặt nhìn thẳng, rõ nét, không đeo kính</span>
              </li>
            </ul>
          </div>
          {localError && (
            <div className="bg-[#fdeded] border border-[#f5c2c7] rounded p-3 flex gap-2 items-start">
              <AlertCircle className="text-[#d32f2f] w-5 h-5 mt-0.5" />
              <p className="font-body-md text-[13px] text-[#d32f2f]">{localError}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
