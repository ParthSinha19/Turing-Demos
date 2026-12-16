import { useState } from 'react';
import { AppProvider, useApp } from './store/AppContext.jsx';
import Welcome from './screens/Welcome.jsx';
import Play from './screens/Play.jsx';
import Workshop from './screens/Workshop.jsx';
import Comparison from './screens/Comparison.jsx';
import Missions from './screens/Missions.jsx';
import './styles/theme.css';

const NAV = [
  { id: 'welcome', label: 'Home', short: '01' },
  { id: 'workshop', label: 'Build', short: '02' },
  { id: 'play', label: 'Play', short: '03' },
  { id: 'compare', label: 'Arena', short: '04' },
  { id: 'missions', label: 'Learn', short: '05' },
];

function Shell() {
  const [screen, setScreen] = useState('welcome');
  const [workshopMode, setWorkshopMode] = useState('assisted');
  const { muted, setMuted, toast } = useApp();

  function navigate(nextScreen, mode) {
    if (mode) setWorkshopMode(mode);
    setScreen(nextScreen);
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="top-nav">
          <button className="brand-lockup" type="button" onClick={() => setScreen('welcome')} aria-label="Bot Builders home">
            <span className="brand-mark" aria-hidden="true">
              <span className="brand-mark-x">X</span>
              <span className="brand-mark-o">O</span>
            </span>
            <span className="brand-copy">
              <strong>Bot Builders</strong>
              <small>TIC-TAC-TOE STUDIO</small>
            </span>
          </button>

          <nav className="nav-links" aria-label="Main navigation">
            {NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${screen === item.id ? 'active' : ''}`}
                aria-current={screen === item.id ? 'page' : undefined}
                onClick={() => setScreen(item.id)}
              >
                <span className="nav-index" aria-hidden="true">{item.short}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <button
            className="mute-btn"
            type="button"
            onClick={() => setMuted((value) => !value)}
            title={muted ? 'Turn sounds on' : 'Turn sounds off'}
            aria-label={muted ? 'Turn sounds on' : 'Turn sounds off'}
          >
            <span aria-hidden="true">{muted ? '♫̸' : '♫'}</span>
            <small>{muted ? 'Sound off' : 'Sound on'}</small>
          </button>
        </div>
      </header>

      <main className="app-main">
        {screen === 'welcome' && <Welcome goTo={navigate} />}
        {screen === 'workshop' && <Workshop initialMode={workshopMode} />}
        {screen === 'play' && <Play />}
        {screen === 'compare' && <Comparison />}
        {screen === 'missions' && <Missions goTo={navigate} />}
      </main>

      <footer className="app-footer">
        <span className="footer-spark" aria-hidden="true">✦</span>
        Make a move. Try an idea. See what happens.
        <span className="footer-note">A little logic goes a long way.</span>
      </footer>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
