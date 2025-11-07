import React, { useRef, useEffect } from 'react';

interface AudioVisualizerProps {
  audioData: Uint8Array | null;
  isRecording: boolean;
  isFreak: boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ audioData, isRecording, isFreak }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
      
      const color = isFreak ? '#d946ef' : '#22d3ee'; // fuchsia-500 or cyan-400
      
      if (!isRecording) {
        canvasCtx.lineWidth = 2;
        canvasCtx.strokeStyle = isFreak ? 'rgba(217, 70, 239, 0.2)' : 'rgba(34, 211, 238, 0.2)';
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, height / 2);
        canvasCtx.lineTo(width, height / 2);
        canvasCtx.stroke();
        return;
      }

      // 'Listening' state
      if (!audioData || audioData.length === 0) {
          const time = Date.now() * 0.01;
          canvasCtx.lineWidth = 2;
          canvasCtx.strokeStyle = color;
          canvasCtx.beginPath();
          
          for(let x = 0; x < width; x++) {
            const y = height / 2 + Math.sin(x * 0.05 + time) * 2;
            canvasCtx.lineTo(x, y);
          }
          canvasCtx.stroke();
          return;
      }
      
      // 'Speaking' state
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
  }, [audioData, isRecording, isFreak]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
};
