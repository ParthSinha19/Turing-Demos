import React, { useCallback, useEffect, useState } from 'react';
import { BotStoreProvider } from './context/BotStoreContext.jsx';
import { CalmProvider } from './hooks/useCalmMode.jsx';
import { useSound } from './hooks/useSound.js';
import NavBar from './components/NavBar.jsx';
import Backdrop from './components/Backdrop.jsx';
import WelcomeScreen from './components/WelcomeScreen.jsx';
import GameArena from './components/GameArena.jsx';
import BotWorkshop from './components/BotWorkshop.jsx';
import TrainingArena from './components/TrainingArena.jsx';
import PerformanceComparison from './components/PerformanceComparison.jsx';
import CurriculumMissions from './components/CurriculumMissions.jsx';

export default function App() {
  const [screen, setScreen] = useState('welcome');
  const sound = useSound();

  const navigate = useCallback(
    (next) => {
      setScreen(next);
      sound.play('whoosh');
    },
    [sound]
  );

  // Every new screen starts at the top.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screen]);

  return (
    <CalmProvider>
      <BotStoreProvider>
        <Backdrop />
        {screen !== 'welcome' && <NavBar screen={screen} onNavigate={navigate} muted={sound.muted} onToggleMuted={sound.toggleMuted} />}

        <main key={screen} className={`page-enter ${screen === 'welcome' ? '' : 'pb-28 md:pb-12'}`}>
          {screen === 'welcome' && <WelcomeScreen onStart={navigate} />}
          {screen === 'arena' && <GameArena sound={sound} />}
          {screen === 'workshop' && <BotWorkshop sound={sound} />}
          {screen === 'training' && <TrainingArena sound={sound} onNavigate={navigate} />}
          {screen === 'performance' && <PerformanceComparison sound={sound} />}
          {screen === 'missions' && <CurriculumMissions onNavigate={navigate} sound={sound} />}
        </main>
      </BotStoreProvider>
    </CalmProvider>
  );
}
