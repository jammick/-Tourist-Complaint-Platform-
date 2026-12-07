import { useEffect, useRef, useState } from 'react';
import { PenLine, RotateCcw } from 'lucide-react';

interface SignaturePadProps {
  onChange: (dataUrl: string | null) => void;
}

export function SignaturePad({ onChange }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 340;
    const height = canvas.clientHeight || 150;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#202124';
  }, []);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasStroke) {
      setHasStroke(true);
    }
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && hasStroke) {
      onChange(canvas.toDataURL('image/png'));
    } else if (canvas) {
      // Single tap or very short stroke
      setHasStroke(true);
      onChange(canvas.toDataURL('image/png'));
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
    onChange(null);
  };

  const handleDemoSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.strokeStyle = '#202124';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    // Draw a neat stylized cursive stroke representing "林"
    ctx.moveTo(78, 56);
    ctx.lineTo(116, 54);
    ctx.moveTo(97, 36);
    ctx.lineTo(96, 108);
    ctx.moveTo(96, 62);
    ctx.quadraticCurveTo(84, 84, 72, 98);
    ctx.moveTo(98, 66);
    ctx.quadraticCurveTo(108, 82, 118, 92);

    ctx.moveTo(132, 54);
    ctx.lineTo(176, 51);
    ctx.moveTo(154, 34);
    ctx.lineTo(152, 110);
    ctx.moveTo(152, 60);
    ctx.quadraticCurveTo(138, 86, 126, 100);
    ctx.moveTo(154, 62);
    ctx.quadraticCurveTo(170, 86, 192, 102);

    ctx.moveTo(206, 86);
    ctx.quadraticCurveTo(226, 76, 250, 84);
    ctx.stroke();
    ctx.restore();

    setHasStroke(true);
    onChange(canvas.toDataURL('image/png'));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[14px] font-medium text-[#202124]">
          手写确认签字（模拟）
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDemoSignature}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-[13px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE]"
          >
            <PenLine className="h-3.5 w-3.5" />
            <span>示例签字</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-[13px] font-medium text-[#5F6368] hover:bg-[#F1F3F4]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>清除</span>
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-[#DADCE0] bg-[#F8F9FA]">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-[148px] w-full touch-none cursor-crosshair"
        />
        {!hasStroke && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-[#5F6368]">
            <span className="text-[14px]">请在此区域手写签名</span>
            <span className="mt-0.5 text-[12px]">演示样例 · 不构成法律意见</span>
          </div>
        )}
      </div>
    </div>
  );
}
