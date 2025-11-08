import { useState } from "react";
import MidiController from "./components/MidiController";
import EtherBackground from "./components/EtherBackground";
import GithubButton from "./components/GithubButton";

export default function App() {
  const [zenMode, setZenMode] = useState(false);
  const [noteTriggered, setNoteTriggered] = useState(false);

  return (
    <div className="relative min-h-screen">
      <EtherBackground zenMode={zenMode} noteTriggered={noteTriggered} />
      
      <div className="relative z-10">
        <MidiController 
          onZenModeChange={setZenMode}
          onNoteTriggered={setNoteTriggered}
        />
      </div>

      <GithubButton />
    </div>
  );
}