import React from 'react';
import { Button } from './ui/button';
import { Circle, Square, Play, Trash2 } from 'lucide-react';

export interface RecordedNote {
  note: string;
  frequency: number;
  timestamp: number;
  duration: number;
}

interface RecordingControlsProps {
  isRecording: boolean;
  hasRecording: boolean;
  isPlaying: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onPlayRecording: () => void;
  onClearRecording: () => void;
}

const RecordingControls: React.FC<RecordingControlsProps> = ({
  isRecording,
  hasRecording,
  isPlaying,
  onStartRecording,
  onStopRecording,
  onPlayRecording,
  onClearRecording
}) => {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-sm mr-2" style={{ color: '#E0E0E0' }}>Recording:</span>
      
      {!isRecording ? (
        <Button
          size="sm"
          onClick={onStartRecording}
          className="gap-2"
          style={{
            background: 'linear-gradient(135deg, #3D5AFE, #00E5FF)',
            color: 'white',
            border: 'none'
          }}
        >
          <Circle className="w-4 h-4" />
          Record
        </Button>
      ) : (
        <Button
          size="sm"
          onClick={onStopRecording}
          className="gap-2"
          style={{
            background: '#FF1744',
            color: 'white',
            border: 'none'
          }}
        >
          <Square className="w-4 h-4 fill-current" />
          Stop
        </Button>
      )}

      {hasRecording && !isRecording && (
        <>
          <Button
            size="sm"
            onClick={onPlayRecording}
            disabled={isPlaying}
            className="gap-2"
            style={{
              background: isPlaying 
                ? 'rgba(255, 255, 255, 0.1)' 
                : 'rgba(0, 229, 255, 0.2)',
              color: '#00E5FF',
              border: '1px solid rgba(0, 229, 255, 0.3)'
            }}
          >
            <Play className="w-4 h-4" />
            {isPlaying ? 'Playing...' : 'Play'}
          </Button>
          
          <Button
            size="sm"
            onClick={onClearRecording}
            disabled={isPlaying}
            className="gap-2"
            style={{
              background: 'rgba(255, 23, 68, 0.1)',
              color: '#FF1744',
              border: '1px solid rgba(255, 23, 68, 0.3)'
            }}
          >
            <Trash2 className="w-4 h-4" />
            Clear
          </Button>
        </>
      )}
      
      {isRecording && (
        <div className="flex items-center gap-2 ml-2">
          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
          <span className="text-xs text-red-400">Recording in progress...</span>
        </div>
      )}
    </div>
  );
};

export default RecordingControls;
