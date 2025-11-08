import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

export interface SoundPreset {
  name: string;
  volume: number;
  attack: number;
  release: number;
  filterFreq: number;
  reverb: number;
}

export const presets: Record<string, SoundPreset> = {
  'soft-piano': {
    name: 'Soft Piano',
    volume: 0.4,
    attack: 0.01,
    release: 2.5,
    filterFreq: 4000,
    reverb: 0.4
  },
  'bright-piano': {
    name: 'Bright Piano',
    volume: 0.6,
    attack: 0.005,
    release: 1.5,
    filterFreq: 8000,
    reverb: 0.2
  },
  'space-synth': {
    name: 'Space Synth',
    volume: 0.5,
    attack: 0.3,
    release: 2.0,
    filterFreq: 2000,
    reverb: 0.7
  },
  'lofi-pad': {
    name: 'Lo-Fi Pad',
    volume: 0.45,
    attack: 0.2,
    release: 1.8,
    filterFreq: 1500,
    reverb: 0.5
  },
  'electric-piano': {
    name: 'Electric Piano',
    volume: 0.55,
    attack: 0.01,
    release: 1.0,
    filterFreq: 5000,
    reverb: 0.3
  },
  'custom': {
    name: 'Custom',
    volume: 0.5,
    attack: 0.01,
    release: 1.5,
    filterFreq: 1000,
    reverb: 0.2
  }
};

interface PresetSelectorProps {
  currentPreset: string;
  onPresetChange: (presetId: string) => void;
}

const PresetSelector: React.FC<PresetSelectorProps> = ({ currentPreset, onPresetChange }) => {
  return (
    <div className="flex items-center gap-3">
      <label className="text-sm" style={{ color: '#E0E0E0' }}>Preset:</label>
      <Select value={currentPreset} onValueChange={onPresetChange}>
        <SelectTrigger 
          className="w-48 border-white/15 text-white"
          style={{
            background: 'rgba(255, 255, 255, 0.06)',
            backdropFilter: 'blur(12px)',
            borderColor: 'rgba(255, 255, 255, 0.15)'
          }}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent 
          className="border-white/15"
          style={{
            background: 'rgba(13, 17, 23, 0.95)',
            backdropFilter: 'blur(12px)',
            borderColor: 'rgba(255, 255, 255, 0.15)'
          }}
        >
          {Object.entries(presets).map(([id, preset]) => (
            <SelectItem 
              key={id} 
              value={id}
              className="text-white hover:bg-white/10 focus:bg-white/10"
            >
              {preset.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default PresetSelector;
