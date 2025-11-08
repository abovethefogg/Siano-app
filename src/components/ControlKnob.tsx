import React, { useState, useRef } from 'react';

interface ControlKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  unit?: string;
}

const ControlKnob: React.FC<ControlKnobProps> = ({ 
  label, 
  value, 
  min, 
  max, 
  onChange, 
  unit = '' 
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const knobRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef(0);
  const startValueRef = useRef(0);

  const normalizedValue = (value - min) / (max - min);
  const rotation = normalizedValue * 270 - 135; // -135 to +135 degrees

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    startYRef.current = e.clientY;
    startValueRef.current = value;
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    
    const deltaY = startYRef.current - e.clientY; // Inverted for natural feel
    const sensitivity = (max - min) / 100; // 100px = full range
    const newValue = Math.min(max, Math.max(min, startValueRef.current + deltaY * sensitivity));
    onChange(newValue);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  React.useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging]);

  return (
    <div className="flex flex-col items-center space-y-2">
      <label className="text-sm" style={{ color: '#E0E0E0' }}>{label}</label>
      <div className="relative">
        <div
          ref={knobRef}
          className="w-16 h-16 rounded-full cursor-pointer select-none transition-all duration-200"
          onMouseDown={handleMouseDown}
          style={{
            transform: `rotate(${rotation}deg)`,
            background: isDragging 
              ? 'linear-gradient(135deg, rgba(61, 90, 254, 0.3), rgba(0, 229, 255, 0.2))'
              : 'linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.05))',
            backdropFilter: 'blur(12px)',
            border: isDragging 
              ? '2px solid rgba(61, 90, 254, 0.6)' 
              : '2px solid rgba(255, 255, 255, 0.15)',
            boxShadow: isDragging 
              ? '0 0 20px rgba(61, 90, 254, 0.4), 0 8px 16px rgba(0, 0, 0, 0.3)' 
              : '0 4px 12px rgba(0, 0, 0, 0.2)'
          }}
        >
          <div 
            className="absolute w-1 h-6 rounded-full left-1/2 top-1 transform -translate-x-1/2"
            style={{
              background: isDragging 
                ? 'linear-gradient(to bottom, #3D5AFE, #00E5FF)' 
                : 'rgba(255, 255, 255, 0.8)',
              boxShadow: isDragging ? '0 0 10px rgba(61, 90, 254, 0.8)' : 'none'
            }}
          />
        </div>
      </div>
      <div 
        className="text-xs font-mono px-2 py-1 rounded"
        style={{
          color: '#E0E0E0',
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.1)'
        }}
      >
        {value.toFixed(1)}{unit}
      </div>
    </div>
  );
};

export default ControlKnob;
