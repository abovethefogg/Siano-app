import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { Button } from './ui/button';

interface PianoProps {
  onNotePlay: (frequency: number, note: string) => void;
  onNoteStop: (note: string) => void;
  showLabels?: boolean;
  zenMode?: boolean;
  onZenModeToggle?: () => void;
}

const Piano: React.FC<PianoProps> = ({ onNotePlay, onNoteStop, showLabels = true, zenMode = false, onZenModeToggle }) => {
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(new Set());

  // Note frequencies for one octave starting from C4 with keyboard mappings
  const notes = [
    { note: 'C4', frequency: 261.63, type: 'white', position: 0, key: 'a' },
    { note: 'C#4', frequency: 277.18, type: 'black', position: 0, key: 'w' }, // Between C and D
    { note: 'D4', frequency: 293.66, type: 'white', position: 1, key: 's' },
    { note: 'D#4', frequency: 311.13, type: 'black', position: 1, key: 'e' }, // Between D and E
    { note: 'E4', frequency: 329.63, type: 'white', position: 2, key: 'd' },
    { note: 'F4', frequency: 349.23, type: 'white', position: 3, key: 'f' },
    { note: 'F#4', frequency: 369.99, type: 'black', position: 3, key: 't' }, // Between F and G
    { note: 'G4', frequency: 392.00, type: 'white', position: 4, key: 'g' },
    { note: 'G#4', frequency: 415.30, type: 'black', position: 4, key: 'y' }, // Between G and A
    { note: 'A4', frequency: 440.00, type: 'white', position: 5, key: 'h' },
    { note: 'A#4', frequency: 466.16, type: 'black', position: 5, key: 'u' }, // Between A and B
    { note: 'B4', frequency: 493.88, type: 'white', position: 6, key: 'j' },
  ];

  // Duplicate for second octave with different keyboard mappings
  const allNotes = [
    ...notes,
    ...notes.map(note => ({
      ...note,
      note: note.note.replace('4', '5'),
      frequency: note.frequency * 2,
      position: note.position + 7,
      key: note.key === 'a' ? 'k' :
           note.key === 'w' ? 'o' :
           note.key === 's' ? 'l' :
           note.key === 'e' ? 'p' :
           note.key === 'd' ? ';' :
           note.key === 'f' ? "'" :
           note.key === 't' ? ']' :
           note.key === 'g' ? 'Enter' :
           note.key === 'y' ? '\\' :
           note.key === 'h' ? 'z' :
           note.key === 'u' ? 'x' :
           note.key === 'j' ? 'c' : note.key
    }))
  ];

  const whiteKeys = allNotes.filter(note => note.type === 'white');
  const blackKeys = allNotes.filter(note => note.type === 'black');

  // Create a map for quick keyboard lookup
  const keyboardMap = new Map(allNotes.map(note => [note.key.toLowerCase(), note]));

  const handleKeyDown = (note: string, frequency: number, keyboardKey?: string) => {
    if (keyboardKey) {
      setPressedKeys(prev => new Set(prev).add(keyboardKey));
    }
    onNotePlay(frequency, note);
  };

  const handleKeyUp = (note: string, keyboardKey?: string) => {
    if (keyboardKey) {
      setPressedKeys(prev => {
        const newSet = new Set(prev);
        newSet.delete(keyboardKey);
        return newSet;
      });
    }
    onNoteStop(note);
  };

  // Function to calculate black key position more accurately
  const getBlackKeyPosition = (blackKey: any) => {
    const whiteKeyWidth = 48;
    const blackKeyWidth = 30;
    const whiteKeySpacing = 50;
    
    // Position black keys between white keys with proper spacing
    const basePosition = blackKey.position * whiteKeySpacing;
    // Offset by about 2/3 of white key width to position between white keys
    const offset = whiteKeyWidth * 0.65;
    const leftPosition = basePosition + offset - (blackKeyWidth / 2);
    
    return leftPosition;
  };

  // Keyboard event handlers
  useEffect(() => {
    const handleKeyboardDown = (event: KeyboardEvent) => {
      // Prevent default behavior for certain keys
      if (['Space', 'Enter', 'Tab'].includes(event.code)) {
        event.preventDefault();
      }

      const key = event.key.toLowerCase();
      const keyCode = event.code.toLowerCase();
      
      // Handle special keys
      let mappedKey = key;
      if (keyCode === 'enter') mappedKey = 'Enter';
      if (keyCode === 'semicolon') mappedKey = ';';
      if (keyCode === 'quote') mappedKey = "'";
      if (keyCode === 'bracketright') mappedKey = ']';
      if (keyCode === 'backslash') mappedKey = '\\';

      const noteData = keyboardMap.get(mappedKey);
      if (noteData && !pressedKeys.has(mappedKey)) {
        handleKeyDown(noteData.note, noteData.frequency, mappedKey);
      }
    };

    const handleKeyboardUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const keyCode = event.code.toLowerCase();
      
      // Handle special keys
      let mappedKey = key;
      if (keyCode === 'enter') mappedKey = 'Enter';
      if (keyCode === 'semicolon') mappedKey = ';';
      if (keyCode === 'quote') mappedKey = "'";
      if (keyCode === 'bracketright') mappedKey = ']';
      if (keyCode === 'backslash') mappedKey = '\\';

      const noteData = keyboardMap.get(mappedKey);
      if (noteData && pressedKeys.has(mappedKey)) {
        handleKeyUp(noteData.note, mappedKey);
      }
    };

    window.addEventListener('keydown', handleKeyboardDown);
    window.addEventListener('keyup', handleKeyboardUp);

    return () => {
      window.removeEventListener('keydown', handleKeyboardDown);
      window.removeEventListener('keyup', handleKeyboardUp);
    };
  }, [pressedKeys]);

  // Check if a key is currently pressed (for visual feedback)
  const isKeyPressed = (keyboardKey: string) => {
    return pressedKeys.has(keyboardKey.toLowerCase());
  };

  // Toggle zen mode (CSS-based fullscreen)
  const toggleZenMode = () => {
    if (onZenModeToggle) {
      onZenModeToggle();
    }
  };

  // Listen for ESC key to exit zen mode
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && zenMode && onZenModeToggle) {
        onZenModeToggle();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [zenMode, onZenModeToggle]);

  // Glass card style for zen mode
  const glassCardStyle = {
    background: 'rgba(255, 255, 255, 0.06)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
  };

  // Render piano keys
  const renderPianoKeys = () => (
    <>
      {/* White keys */}
      {whiteKeys.map((key) => {
        const pressed = isKeyPressed(key.key);
        return (
          <button
            key={key.note}
            className="absolute transition-all duration-75 rounded-b-lg"
            style={{
              left: `${key.position * 50}px`,
              width: '48px',
              height: '200px',
              zIndex: 1,
              background: pressed 
                ? 'linear-gradient(to bottom, rgba(61, 90, 254, 0.3), rgba(0, 229, 255, 0.2))' 
                : 'linear-gradient(to bottom, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0.85))',
              border: pressed 
                ? '2px solid #3D5AFE' 
                : '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: pressed 
                ? '0 0 20px rgba(61, 90, 254, 0.8), 0 0 40px rgba(0, 229, 255, 0.4), inset 0 0 15px rgba(61, 90, 254, 0.3)' 
                : '0 4px 6px rgba(0, 0, 0, 0.1)',
              backdropFilter: 'blur(8px)'
            }}
            onMouseDown={() => handleKeyDown(key.note, key.frequency, key.key)}
            onMouseUp={() => handleKeyUp(key.note, key.key)}
            onMouseLeave={() => handleKeyUp(key.note, key.key)}
          >
            {showLabels && (
              <>
                <span 
                  className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-xs"
                  style={{ color: pressed ? '#3D5AFE' : '#666' }}
                >
                  {key.note.replace(/[0-9]/g, '')}
                </span>
                <span 
                  className="absolute bottom-2 left-1/2 transform -translate-x-1/2 text-xs font-mono px-1 rounded"
                  style={{
                    color: pressed ? '#00E5FF' : '#888',
                    background: pressed ? 'rgba(0, 229, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'
                  }}
                >
                  {key.key === 'Enter' ? '↵' : key.key.toUpperCase()}
                </span>
              </>
            )}
          </button>
        );
      })}
      
      {/* Black keys */}
      {blackKeys.map((key) => {
        const pressed = isKeyPressed(key.key);
        return (
          <button
            key={key.note}
            className="absolute transition-all duration-75 rounded-b-lg"
            style={{
              left: `${getBlackKeyPosition(key)}px`,
              width: '30px',
              height: '120px',
              zIndex: 2,
              background: pressed
                ? 'linear-gradient(to bottom, #3D5AFE, #00E5FF)'
                : 'linear-gradient(to bottom, rgba(20, 20, 30, 0.95), rgba(10, 10, 20, 0.98))',
              border: pressed 
                ? '2px solid #00E5FF' 
                : '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: pressed 
                ? '0 0 25px rgba(0, 229, 255, 1), 0 0 50px rgba(61, 90, 254, 0.6), inset 0 0 20px rgba(0, 229, 255, 0.4)' 
                : '0 6px 8px rgba(0, 0, 0, 0.4)',
              backdropFilter: 'blur(8px)'
            }}
            onMouseDown={() => handleKeyDown(key.note, key.frequency, key.key)}
            onMouseUp={() => handleKeyUp(key.note, key.key)}
            onMouseLeave={() => handleKeyUp(key.note, key.key)}
          >
            {showLabels && (
              <span 
                className="absolute bottom-2 left-1/2 transform -translate-x-1/2 text-xs font-mono px-1 rounded"
                style={{
                  color: pressed ? '#FFFFFF' : '#E0E0E0',
                  background: pressed ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.1)'
                }}
              >
                {key.key.toUpperCase()}
              </span>
            )}
          </button>
        );
      })}
    </>
  );

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center">
      {zenMode ? (
        // Zen Mode - Glass Card Container
        <div 
          className="rounded-3xl flex flex-col items-center transition-all duration-700"
          style={{
            ...glassCardStyle,
            minWidth: '85vw',
            maxWidth: '1600px',
            padding: '48px 64px 56px 64px'
          }}
        >
          {/* Zen Mode Header with enhanced styling */}
          <div className="flex flex-col items-center gap-3 mb-10">
            <div 
              className="px-7 py-2.5 rounded-full"
              style={{
                background: 'linear-gradient(135deg, rgba(61, 90, 254, 0.15), rgba(0, 229, 255, 0.15))',
                border: '1px solid rgba(61, 90, 254, 0.3)',
                boxShadow: '0 0 30px rgba(61, 90, 254, 0.3), inset 0 0 20px rgba(61, 90, 254, 0.1)'
              }}
            >
              <h2 
                className="text-5xl transition-all duration-500"
                style={{ 
                  background: 'linear-gradient(135deg, #FFFFFF, #3D5AFE, #00E5FF)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  letterSpacing: '0.12em',
                  textShadow: '0 0 40px rgba(61, 90, 254, 0.5)',
                  filter: 'drop-shadow(0 0 20px rgba(0, 229, 255, 0.3))'
                }}
              >
                Zen Mode
              </h2>
            </div>
            <p 
              className="text-xs opacity-70"
              style={{ 
                color: '#E0E0E0',
                letterSpacing: '0.25em',
                marginTop: '4px'
              }}
            >
              IMMERSIVE EXPERIENCE
            </p>
          </div>
          
          {/* Piano Container in Zen Mode */}
          <div 
            className="relative mx-auto transition-transform duration-500 ease-out"
            style={{ 
              width: '700px', 
              height: '200px',
              transform: 'scale(1.8)',
              marginTop: '80px',
              marginBottom: '80px'
            }}
          >
            {renderPianoKeys()}
          </div>
          
          {/* Exit Zen Mode Button with enhanced styling */}
          <div className="flex flex-col items-center gap-3 mt-8">
            <Button
              onClick={toggleZenMode}
              size="lg"
              className="gap-3 group relative overflow-hidden transition-all duration-300 hover:scale-105"
              style={{
                background: 'linear-gradient(135deg, #3D5AFE, #00E5FF)',
                backdropFilter: 'blur(12px)',
                border: 'none',
                color: 'white',
                boxShadow: '0 0 50px rgba(61, 90, 254, 0.7), 0 0 100px rgba(0, 229, 255, 0.4)',
                padding: '14px 48px',
                fontSize: '16px',
                borderRadius: '12px'
              }}
            >
              <Minimize2 className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
              Exit Zen Mode
            </Button>
            <span 
              className="text-xs opacity-60"
              style={{ 
                color: '#E0E0E0',
                letterSpacing: '0.2em',
                marginTop: '2px'
              }}
            >
              Press ESC to exit
            </span>
          </div>
        </div>
      ) : (
        // Normal Mode
        <>
          {/* Zen Mode Toggle Button */}
          {onZenModeToggle && (
            <div className="flex justify-center mb-6">
              <Button
                onClick={toggleZenMode}
                className="gap-2 group transition-all duration-300 hover:scale-105"
                style={{
                  background: 'rgba(255, 255, 255, 0.06)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#E0E0E0',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                }}
              >
                <Maximize2 className="w-4 h-4 transition-transform duration-300 group-hover:rotate-90" />
                Enter Zen Mode
              </Button>
            </div>
          )}
          
          {/* Normal Mode Piano */}
          <div 
            className="relative mx-auto transition-transform duration-500 ease-out"
            style={{ 
              width: '700px', 
              height: '200px',
              transform: 'scale(1)'
            }}
          >
            {renderPianoKeys()}
          </div>
        </>
      )}
    </div>
  );
};

export default Piano;
