import React, { useState, useRef, useEffect } from 'react';
import Piano from './Piano';
import ControlKnob from './ControlKnob';
import { PianoSynthesizer } from './PianoSynthesizer';
import PresetSelector, { presets, SoundPreset } from './PresetSelector';
import RecordingControls, { RecordedNote } from './RecordingControls';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { Music, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AudioSettings {
  volume: number;
  attack: number;
  release: number;
  filterFreq: number;
  reverb: number;
}

type SoundMode = 'oscillator' | 'piano';

interface MidiControllerProps {
  onZenModeChange?: (zenMode: boolean) => void;
  onNoteTriggered?: (triggered: boolean) => void;
}

const MidiController: React.FC<MidiControllerProps> = ({ onZenModeChange, onNoteTriggered }) => {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [soundMode, setSoundMode] = useState<SoundMode>('piano');
  const [showLabels, setShowLabels] = useState(true);
  const [currentPreset, setCurrentPreset] = useState('bright-piano');
  const [zenMode, setZenMode] = useState(false);
  const [noteTriggered, setNoteTriggered] = useState(false);

  // Notify parent when zen mode changes
  const handleZenModeToggle = () => {
    const newZenMode = !zenMode;
    setZenMode(newZenMode);
    if (onZenModeChange) {
      onZenModeChange(newZenMode);
    }
  };
  
  // Collapse states
  const [controlsOpen, setControlsOpen] = useState(true);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  
  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordedNotes, setRecordedNotes] = useState<RecordedNote[]>([]);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const recordingStartTime = useRef<number>(0);
  const activeRecordingNotes = useRef<Map<string, number>>(new Map());
  
  // For oscillator mode
  const activeOscillators = useRef<Map<string, { osc: OscillatorNode; gain: GainNode }>>(new Map());
  
  // For piano mode
  const activePianoNotes = useRef<Map<string, { oscillators: OscillatorNode[]; gainNode: GainNode; noiseNode?: AudioBufferSourceNode }>>(new Map());
  const pianoSynthRef = useRef<PianoSynthesizer | null>(null);
  
  const masterGainRef = useRef<GainNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const reverbRef = useRef<ConvolverNode | null>(null);
  const analyzerRef = useRef<AnalyserNode | null>(null);

  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    volume: 0.6,
    attack: 0.005,
    release: 1.5,
    filterFreq: 8000,
    reverb: 0.2
  });

  const [waveform, setWaveform] = useState<OscillatorType>('sine');

  useEffect(() => {
    initializeAudio();
    return () => {
      // Cleanup all active notes before closing audio context
      stopAllNotes();
      if (audioContext) {
        audioContext.close();
      }
    };
  }, []);

  const stopAllNotes = () => {
    // Stop all piano notes
    activePianoNotes.current.forEach((note, noteName) => {
      if (pianoSynthRef.current) {
        pianoSynthRef.current.stopPianoSound(note.oscillators, note.gainNode, note.noiseNode);
      }
    });
    activePianoNotes.current.clear();
    
    // Stop all oscillator notes
    activeOscillators.current.forEach((note, noteName) => {
      try {
        note.gain.gain.setValueAtTime(0, audioContext?.currentTime || 0);
        note.osc.stop();
      } catch (e) {
        // Ignore errors on cleanup
      }
    });
    activeOscillators.current.clear();
  };

  const initializeAudio = async () => {
    try {
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Create analyzer for visualization
      const analyzer = context.createAnalyser();
      analyzer.fftSize = 256;
      
      // Create master gain
      const masterGain = context.createGain();
      masterGain.gain.value = audioSettings.volume;
      
      // Create filter
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = audioSettings.filterFreq;
      filter.Q.value = 1;
      
      // Create reverb (simple delay for demonstration)
      const reverb = context.createConvolver();
      const reverbBuffer = createReverbImpulse(context, 2, 2, false);
      reverb.buffer = reverbBuffer;
      
      // Connect audio graph
      masterGain.connect(filter);
      filter.connect(analyzer);
      analyzer.connect(reverb);
      reverb.connect(context.destination);
      analyzer.connect(context.destination); // Dry signal
      
      masterGainRef.current = masterGain;
      filterRef.current = filter;
      reverbRef.current = reverb;
      analyzerRef.current = analyzer;
      
      // Initialize piano synthesizer
      pianoSynthRef.current = new PianoSynthesizer(context, masterGain, filter);
      
      setAudioContext(context);
    } catch (error) {
      console.error('Failed to initialize audio:', error);
    }
  };

  const createReverbImpulse = (context: AudioContext, duration: number, decay: number, reverse: boolean) => {
    const length = context.sampleRate * duration;
    const impulse = context.createBuffer(2, length, context.sampleRate);
    
    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const n = reverse ? length - i : i;
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - n / length, decay);
      }
    }
    
    return impulse;
  };

  const playNote = (frequency: number, note: string) => {
    if (!audioContext || !masterGainRef.current) return;

    // Trigger background effect
    setNoteTriggered(true);
    if (onNoteTriggered) onNoteTriggered(true);
    setTimeout(() => {
      setNoteTriggered(false);
      if (onNoteTriggered) onNoteTriggered(false);
    }, 50);

    // Recording logic
    if (isRecording) {
      const timestamp = Date.now() - recordingStartTime.current;
      activeRecordingNotes.current.set(note, timestamp);
    }

    // Stop existing note if playing (important for retriggering)
    stopNote(note);

    if (soundMode === 'piano' && pianoSynthRef.current) {
      // Use piano synthesizer
      pianoSynthRef.current.updateSettings({
        volume: audioSettings.volume,
        attack: audioSettings.attack,
        release: audioSettings.release
      });
      
      try {
        const pianoSound = pianoSynthRef.current.createPianoSound(frequency);
        activePianoNotes.current.set(note, pianoSound);
      } catch (error) {
        console.error('Error creating piano sound:', error);
      }
    } else {
      // Use original oscillator mode
      try {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.type = waveform;
        oscillator.frequency.value = frequency;

        // ADSR envelope
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(audioSettings.volume, audioContext.currentTime + audioSettings.attack);

        oscillator.connect(gainNode);
        gainNode.connect(masterGainRef.current);

        oscillator.start();

        activeOscillators.current.set(note, { osc: oscillator, gain: gainNode });
      } catch (error) {
        console.error('Error creating oscillator sound:', error);
      }
    }
  };

  const stopNote = (note: string) => {
    // Recording logic
    if (isRecording && activeRecordingNotes.current.has(note)) {
      const startTime = activeRecordingNotes.current.get(note)!;
      const endTime = Date.now() - recordingStartTime.current;
      const duration = endTime - startTime;
      
      // Find the note data to get frequency
      const noteData = activePianoNotes.current.get(note) || activeOscillators.current.get(note);
      if (noteData) {
        // We need to store the frequency, but we don't have it directly
        // So we'll reconstruct from the note name when playing back
        setRecordedNotes(prev => [...prev, {
          note,
          frequency: 0, // Will be set during playback from note name
          timestamp: startTime,
          duration
        }]);
      }
      activeRecordingNotes.current.delete(note);
    }

    if (soundMode === 'piano' && pianoSynthRef.current) {
      // Stop piano note
      const activePianoNote = activePianoNotes.current.get(note);
      if (activePianoNote) {
        try {
          pianoSynthRef.current.stopPianoSound(
            activePianoNote.oscillators,
            activePianoNote.gainNode,
            activePianoNote.noiseNode
          );
        } catch (error) {
          console.error('Error stopping piano sound:', error);
        } finally {
          // Always remove from the map, even if stopping failed
          activePianoNotes.current.delete(note);
        }
      }
    } else {
      // Stop oscillator note
      const activeNote = activeOscillators.current.get(note);
      if (activeNote && audioContext) {
        try {
          const { osc, gain } = activeNote;
          
          const releaseTime = Math.min(audioSettings.release, 2.0); // Limit release time
          gain.gain.linearRampToValueAtTime(0, audioContext.currentTime + releaseTime);
          osc.stop(audioContext.currentTime + releaseTime);
        } catch (error) {
          console.error('Error stopping oscillator:', error);
        } finally {
          activeOscillators.current.delete(note);
        }
      }
    }
  };

  const updateAudioSetting = (setting: keyof AudioSettings, value: number) => {
    setAudioSettings(prev => ({ ...prev, [setting]: value }));
    
    if (setting === 'volume' && masterGainRef.current) {
      masterGainRef.current.gain.value = value;
    } else if (setting === 'filterFreq' && filterRef.current) {
      filterRef.current.frequency.value = value;
    }
    
    // Set preset to custom if manually adjusted
    if (currentPreset !== 'custom') {
      setCurrentPreset('custom');
    }
  };

  const startAudio = async () => {
    if (audioContext && audioContext.state === 'suspended') {
      await audioContext.resume();
    }
    setIsPlaying(true);
  };

  // Add emergency stop function
  const emergencyStop = () => {
    stopAllNotes();
    if (masterGainRef.current) {
      masterGainRef.current.gain.setValueAtTime(0, audioContext?.currentTime || 0);
      setTimeout(() => {
        if (masterGainRef.current) {
          masterGainRef.current.gain.setValueAtTime(audioSettings.volume, audioContext?.currentTime || 0);
        }
      }, 100);
    }
  };

  // Recording functions
  const startRecording = () => {
    setRecordedNotes([]);
    activeRecordingNotes.current.clear();
    recordingStartTime.current = Date.now();
    setIsRecording(true);
  };

  const stopRecording = () => {
    setIsRecording(false);
    // Stop all currently playing notes and add them to recording
    activeRecordingNotes.current.forEach((startTime, note) => {
      const endTime = Date.now() - recordingStartTime.current;
      const duration = endTime - startTime;
      setRecordedNotes(prev => [...prev, {
        note,
        frequency: 0,
        timestamp: startTime,
        duration
      }]);
    });
    activeRecordingNotes.current.clear();
  };

  const playRecording = () => {
    if (recordedNotes.length === 0 || isPlayingRecording) return;
    
    setIsPlayingRecording(true);
    stopAllNotes();

    // Create a note map from piano component
    const noteFrequencyMap: Record<string, number> = {
      'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63,
      'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00,
      'A#4': 466.16, 'B4': 493.88,
      'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25, 'E5': 659.25,
      'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'A5': 880.00,
      'A#5': 932.33, 'B5': 987.77
    };

    recordedNotes.forEach(recordedNote => {
      const frequency = noteFrequencyMap[recordedNote.note] || 440;
      
      setTimeout(() => {
        playNote(frequency, recordedNote.note);
      }, recordedNote.timestamp);

      setTimeout(() => {
        stopNote(recordedNote.note);
      }, recordedNote.timestamp + recordedNote.duration);
    });

    // Find the longest note to know when recording finishes
    const maxTime = Math.max(...recordedNotes.map(n => n.timestamp + n.duration));
    setTimeout(() => {
      setIsPlayingRecording(false);
    }, maxTime + 500);
  };

  const clearRecording = () => {
    setRecordedNotes([]);
    activeRecordingNotes.current.clear();
  };

  // Preset change handler
  const handlePresetChange = (presetId: string) => {
    setCurrentPreset(presetId);
    const preset = presets[presetId];
    if (preset && presetId !== 'custom') {
      setAudioSettings({
        volume: preset.volume,
        attack: preset.attack,
        release: preset.release,
        filterFreq: preset.filterFreq,
        reverb: preset.reverb
      });
      
      // Update audio nodes
      if (masterGainRef.current) {
        masterGainRef.current.gain.value = preset.volume;
      }
      if (filterRef.current) {
        filterRef.current.frequency.value = preset.filterFreq;
      }
    }
  };

  // Glass card style
  const glassCardStyle = {
    background: 'rgba(255, 255, 255, 0.06)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
  };

  return (
    <div className="min-h-screen p-6 relative overflow-hidden">
      {!zenMode && (
        <div className="max-w-6xl mx-auto space-y-6 relative z-10">
          {/* Header */}
          <div className="text-center space-y-3">
            <div className="flex items-center justify-center gap-3">
              <h1 className="text-5xl font-bold" style={{ color: '#FFFFFF' }}>Siano</h1>
            </div>
            <p style={{ color: '#9CA3AF', fontSize: '14px', letterSpacing: '0.05em' }}>
              Siah (Black in Persian) + Synth + Piano
            </p>
          </div>

          {/* Control Panel */}
          <Collapsible open={controlsOpen} onOpenChange={setControlsOpen}>
          <motion.div
            initial={false}
            animate={{ 
              scale: controlsOpen ? 1 : 0.98,
              opacity: controlsOpen ? 1 : 0.95
            }}
            transition={{ 
              duration: 0.3,
              ease: [0.4, 0, 0.2, 1]
            }}
          >
            <Card style={glassCardStyle} className="border-0 overflow-hidden">
              <CardHeader className="pb-3">
                <CollapsibleTrigger className="w-full flex items-center justify-between group cursor-pointer">
                  <CardTitle style={{ color: '#FFFFFF' }} className="group-hover:text-[#3D5AFE] transition-colors duration-300">
                    Sound Controls
                  </CardTitle>
                  <motion.div
                    animate={{ rotate: controlsOpen ? 180 : 0 }}
                    transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                  >
                    <ChevronDown className="w-6 h-6 group-hover:scale-110 transition-transform duration-300" style={{ color: '#3D5AFE' }} />
                  </motion.div>
                </CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent className="overflow-hidden" forceMount>
                <motion.div
                  initial={false}
                  animate={{
                    height: controlsOpen ? 'auto' : 0,
                    opacity: controlsOpen ? 1 : 0
                  }}
                  transition={{
                    height: { duration: 0.4, ease: [0.4, 0, 0.2, 1] },
                    opacity: { duration: 0.3, ease: [0.4, 0, 0.2, 1] }
                  }}
                >
                  <CardContent className="space-y-6 pt-0">
            {/* Mode and Preset Selection */}
            <div className="flex flex-wrap gap-4 items-center justify-between">
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-sm" style={{ color: '#E0E0E0' }}>Mode:</span>
                <Button
                  variant={soundMode === 'piano' ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    stopAllNotes();
                    setSoundMode('piano');
                  }}
                  style={soundMode === 'piano' ? {
                    background: 'linear-gradient(135deg, #3D5AFE, #00E5FF)',
                    border: 'none',
                    color: 'white'
                  } : {
                    background: 'transparent',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#E0E0E0'
                  }}
                >
                  Piano
                </Button>
                <Button
                  variant={soundMode === 'oscillator' ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    stopAllNotes();
                    setSoundMode('oscillator');
                  }}
                  style={soundMode === 'oscillator' ? {
                    background: 'linear-gradient(135deg, #3D5AFE, #00E5FF)',
                    border: 'none',
                    color: 'white'
                  } : {
                    background: 'transparent',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#E0E0E0'
                  }}
                >
                  Synthesizer
                </Button>
                <Button
                  size="sm"
                  onClick={emergencyStop}
                  style={{
                    background: '#FF1744',
                    color: 'white',
                    border: 'none',
                    boxShadow: '0 0 20px rgba(255, 23, 68, 0.3)'
                  }}
                >
                  Stop All
                </Button>
              </div>

              <PresetSelector 
                currentPreset={currentPreset}
                onPresetChange={handlePresetChange}
              />
            </div>

            {/* Control Knobs */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
              <ControlKnob
                label="Volume"
                value={audioSettings.volume}
                min={0}
                max={1}
                onChange={(value) => updateAudioSetting('volume', value)}
              />
              <ControlKnob
                label="Attack"
                value={audioSettings.attack}
                min={0.001}
                max={1}
                onChange={(value) => updateAudioSetting('attack', value)}
                unit="s"
              />
              <ControlKnob
                label="Release"
                value={audioSettings.release}
                min={0.01}
                max={3}
                onChange={(value) => updateAudioSetting('release', value)}
                unit="s"
              />
              <ControlKnob
                label="Filter"
                value={audioSettings.filterFreq}
                min={100}
                max={8000}
                onChange={(value) => updateAudioSetting('filterFreq', value)}
                unit="Hz"
              />
              <ControlKnob
                label="Reverb"
                value={audioSettings.reverb}
                min={0}
                max={1}
                onChange={(value) => updateAudioSetting('reverb', value)}
              />
            </div>

            {/* Waveform Selection - Only show for oscillator mode */}
            {soundMode === 'oscillator' && (
              <div className="flex flex-wrap gap-2">
                <span className="text-sm" style={{ color: '#E0E0E0' }}>Waveform:</span>
                {(['sine', 'square', 'sawtooth', 'triangle'] as OscillatorType[]).map((wave) => (
                  <Button
                    key={wave}
                    variant={waveform === wave ? "default" : "outline"}
                    size="sm"
                    onClick={() => setWaveform(wave)}
                    style={waveform === wave ? {
                      background: 'linear-gradient(135deg, #3D5AFE, #00E5FF)',
                      border: 'none',
                      color: 'white'
                    } : {
                      background: 'transparent',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      color: '#E0E0E0'
                    }}
                  >
                    {wave}
                  </Button>
                ))}
              </div>
            )}

            {/* Recording Controls */}
            <div 
              className="p-4 rounded-lg"
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.1)'
              }}
            >
              <RecordingControls
                isRecording={isRecording}
                hasRecording={recordedNotes.length > 0}
                isPlaying={isPlayingRecording}
                onStartRecording={startRecording}
                onStopRecording={stopRecording}
                onPlayRecording={playRecording}
                onClearRecording={clearRecording}
              />
            </div>

            {/* Key Labels Toggle */}
            <div className="flex items-center gap-3">
              <Switch
                id="labels-toggle"
                checked={showLabels}
                onCheckedChange={setShowLabels}
              />
              <Label htmlFor="labels-toggle" style={{ color: '#E0E0E0' }}>
                Show keyboard labels
              </Label>
            </div>

            {!isPlaying && (
              <Button 
                onClick={startAudio} 
                className="w-full"
                style={{
                  background: 'linear-gradient(135deg, #3D5AFE, #00E5FF)',
                  color: 'white',
                  border: 'none',
                  boxShadow: '0 0 30px rgba(61, 90, 254, 0.4)'
                }}
              >
                Initialize Audio
              </Button>
            )}
                  </CardContent>
                </motion.div>
              </CollapsibleContent>
            </Card>
          </motion.div>
        </Collapsible>

        {/* Piano */}
        {!zenMode && (
          <Card style={glassCardStyle} className="border-0">
            <CardHeader>
              <CardTitle className="text-center" style={{ color: '#FFFFFF' }}>Piano Keyboard</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Piano 
                onNotePlay={playNote} 
                onNoteStop={stopNote} 
                showLabels={showLabels}
                zenMode={zenMode}
                onZenModeToggle={handleZenModeToggle}
              />
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        <Collapsible open={instructionsOpen} onOpenChange={setInstructionsOpen}>
          <motion.div
            initial={false}
            animate={{ 
              scale: instructionsOpen ? 1 : 0.98,
              opacity: instructionsOpen ? 1 : 0.95
            }}
            transition={{ 
              duration: 0.3,
              ease: [0.4, 0, 0.2, 1]
            }}
          >
            <Card style={glassCardStyle} className="border-0 overflow-hidden">
              <CardHeader className="pb-3">
                <CollapsibleTrigger className="w-full flex items-center justify-between group cursor-pointer">
                  <CardTitle style={{ color: '#FFFFFF' }} className="group-hover:text-[#3D5AFE] transition-colors duration-300">
                    Instructions
                  </CardTitle>
                  <motion.div
                    animate={{ rotate: instructionsOpen ? 180 : 0 }}
                    transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                  >
                    <ChevronDown className="w-6 h-6 group-hover:scale-110 transition-transform duration-300" style={{ color: '#3D5AFE' }} />
                  </motion.div>
                </CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent className="overflow-hidden" forceMount>
                <motion.div
                  initial={false}
                  animate={{
                    height: instructionsOpen ? 'auto' : 0,
                    opacity: instructionsOpen ? 1 : 0
                  }}
                  transition={{
                    height: { duration: 0.4, ease: [0.4, 0, 0.2, 1] },
                    opacity: { duration: 0.3, ease: [0.4, 0, 0.2, 1] }
                  }}
                >
                  <CardContent className="pt-3 space-y-3">
            <p className="text-center" style={{ color: '#E0E0E0' }}>
              Play notes by clicking the piano keys or using your computer keyboard.
              Click "Initialize Audio" first if needed.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div 
                className="p-4 rounded-lg"
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}
              >
                <h4 className="mb-2" style={{ color: '#FFFFFF' }}>Lower Octave (C4-B4):</h4>
                <div style={{ color: '#E0E0E0' }} className="space-y-1">
                  <div>White keys: <span className="font-mono" style={{ color: '#3D5AFE' }}>A S D F G H J</span></div>
                  <div>Black keys: <span className="font-mono" style={{ color: '#00E5FF' }}>W E T Y U</span></div>
                </div>
              </div>
              <div 
                className="p-4 rounded-lg"
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}
              >
                <h4 className="mb-2" style={{ color: '#FFFFFF' }}>Higher Octave (C5-B5):</h4>
                <div style={{ color: '#E0E0E0' }} className="space-y-1">
                  <div>White keys: <span className="font-mono" style={{ color: '#3D5AFE' }}>K L ; ' ↵ Z C</span></div>
                  <div>Black keys: <span className="font-mono" style={{ color: '#00E5FF' }}>O P ] \ X</span></div>
                </div>
              </div>
            </div>
                  </CardContent>
                </motion.div>
              </CollapsibleContent>
            </Card>
          </motion.div>
        </Collapsible>
        </div>
      )}

      {/* Zen Mode Piano - Fullscreen */}
      {zenMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <Piano 
            onNotePlay={playNote} 
            onNoteStop={stopNote} 
            showLabels={showLabels}
            zenMode={zenMode}
            onZenModeToggle={handleZenModeToggle}
          />
        </div>
      )}
    </div>
  );
};

export default MidiController;
