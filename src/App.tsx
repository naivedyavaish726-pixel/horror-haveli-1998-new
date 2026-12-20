import { useState } from 'react';
import { GameView } from './components/GameView';
import { PortalView } from './components/PortalView';

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const autoLaunch = params.get('autostart') === '1' || params.get('play') === '1';

  const [mode, setMode] = useState<'portal' | 'game'>(autoLaunch ? 'game' : 'portal');
  const [audioPref, setAudioPref] = useState(false);

  if (mode === 'game') {
    return (
      <GameView
        autostart={true}
        initialAudioOn={audioPref}
        onExitToPortal={() => setMode('portal')}
      />
    );
  }

  return (
    <PortalView
      onPlayGame={(audioEnabled) => {
        setAudioPref(audioEnabled);
        setMode('game');
      }}
    />
  );
}
