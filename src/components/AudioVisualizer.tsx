import React, { useRef, useEffect } from 'react';

interface AudioVisualizerProps {
  audioData: Uint8Array | null;
  isRecording: boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ audioData, isRecording }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Fix: The `useRef` hook requires an initial value when a type is provided.
  const animationFrameIdRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    }

    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) return;

    const width = canvas.width;
    const height = canvas.height;
    
    const draw = () => {
      animationFrameIdRef.current = requestAnimationFrame(draw);

      canvasCtx.clearRect(0, 0, width, height);
      
      const color = '#22d3ee'; // cyan-400
      
      if (!isRecording) {
        canvasCtx.lineWidth = 2;
        canvasCtx.strokeStyle = '#4A5568'; // gray-700
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, height / 2);
        canvasCtx.lineTo(width, height / 2);
        canvasCtx.stroke();
        return;
      }

      if (!audioData || audioData.length === 0) {
          const time = Date.now() * 0.005;
          const radius = 5 + Math.sin(time) * 2;
          canvasCtx.fillStyle = color;
          canvasCtx.beginPath();
          canvasCtx.arc(width / 2, height / 2, radius, 0, 2 * Math.PI);
          canvasCtx.fill();
          return;
      }
      
      const dataArray = audioData;
      const bufferLength = dataArray.length;

      canvasCtx.lineWidth = 2;
      canvasCtx.strokeStyle = color;
      canvasCtx.beginPath();

      const sliceWidth = width * 1.0 / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0 - 1.0; // normalize to -1 to 1
        const y = (height / 2) - (v * height / 2);

        if (i === 0) {
          canvasCtx.moveTo(x, y);
        } else {
          canvasCtx.lineTo(x, y);
        }

        x += sliceWidth;
      }
      
      canvasCtx.stroke();
    };

    draw();

    return () => {
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, [audioData, isRecording]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
};
