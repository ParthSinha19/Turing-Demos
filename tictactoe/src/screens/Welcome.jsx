import Mascot from '../components/Mascot.jsx';
import '../styles/welcome.css';

export default function Welcome({ goTo }) {
  return (
    <div className="screen welcome-screen">
      <section className="welcome-hero">
        <div className="welcome-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR LITTLE CORNER OF BIG IDEAS</div>
          <h1 className="hero-title">
            Make a bot.<br />
            <span>Make your move.</span>
          </h1>
          <p className="hero-description">
            Build a Tic-Tac-Toe brain, put it to the test and discover how clever code makes decisions. Your next great idea starts with one square.
          </p>
          <div className="hero-actions">
            <button className="btn-primary hero-primary" type="button" onClick={() => goTo('workshop')}>
              Start building <span aria-hidden="true">→</span>
            </button>
            <button className="btn-ghost hero-secondary" type="button" onClick={() => goTo('missions')}>
              Explore the learning path
            </button>
          </div>
          <div className="hero-facts" aria-label="Studio features">
            <div><strong>3</strong><span>ways to build</span></div>
            <i />
            <div><strong>12</strong><span>mini-lessons</span></div>
            <i />
            <div><strong>∞</strong><span>ways to think</span></div>
          </div>
        </div>

        <div className="welcome-art" role="img" aria-label="A colourful Tic-Tac-Toe board with Byte the robot mascot">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-label art-label-top"><span /> THINK IT. BUILD IT.</div>
          <div className="hero-board-card">
            <div className="hero-board-topline">
              <span>BYTE'S GAME BOARD</span>
              <span className="live-dot">READY</span>
            </div>
            <div className="hero-board">
              <div className="hero-cell coral-mark">×</div>
              <div className="hero-cell sun-mark">○</div>
              <div className="hero-cell empty-mark"><span>?</span></div>
              <div className="hero-cell empty-mark"><span>+</span></div>
              <div className="hero-cell coral-mark">×</div>
              <div className="hero-cell empty-mark"><span>?</span></div>
              <div className="hero-cell sun-mark">○</div>
              <div className="hero-cell empty-mark"><span>+</span></div>
              <div className="hero-cell empty-mark"><span>?</span></div>
            </div>
            <div className="hero-board-footer">
              <span><b className="legend-x">×</b> YOUR IDEAS</span>
              <span><b className="legend-o">○</b> BOT MOVES</span>
            </div>
          </div>
          <div className="byte-sticker">
            <Mascot size="normal" />
            <div><strong>Hi, I'm Byte!</strong><span>Ready to play?</span></div>
          </div>
          <div className="art-label art-label-bottom">✦ EVERY MOVE IS A NEW IDEA</div>
          <span className="art-spark spark-a">✳</span>
          <span className="art-spark spark-b">✦</span>
        </div>
      </section>

      <section className="home-activities" aria-labelledby="activities-title">
        <div className="section-heading">
          <div>
            <span className="section-kicker">PICK YOUR NEXT ADVENTURE</span>
            <h2 id="activities-title">What would you like to do?</h2>
          </div>
          <span className="section-side-note">Choose one. You can try them all.</span>
        </div>

        <div className="activity-grid">
          <button className="activity-card activity-build" type="button" onClick={() => goTo('workshop')}>
            <span className="activity-icon icon-build" aria-hidden="true"><span>＋</span></span>
            <span className="activity-tag">CREATE</span>
            <strong>Build a bot</strong>
            <span className="activity-description">Give your bot a name and teach it how to choose its next move.</span>
            <span className="activity-link">Visit the workshop <b aria-hidden="true">→</b></span>
          </button>

          <button className="activity-card activity-play" type="button" onClick={() => goTo('play')}>
            <span className="activity-icon icon-play" aria-hidden="true"><span>▶</span></span>
            <span className="activity-tag">HAVE A GO</span>
            <strong>Play a match</strong>
            <span className="activity-description">Play with a friend or challenge a bot to a battle of brilliant moves.</span>
            <span className="activity-link">Head to the game <b aria-hidden="true">→</b></span>
          </button>

          <button className="activity-card activity-arena" type="button" onClick={() => goTo('compare')}>
            <span className="activity-icon icon-arena" aria-hidden="true"><span>↗</span></span>
            <span className="activity-tag">EXPERIMENT</span>
            <strong>Visit the arena</strong>
            <span className="activity-description">Run lots of matches and find out which strategy works best.</span>
            <span className="activity-link">Explore the results <b aria-hidden="true">→</b></span>
          </button>
        </div>
      </section>

      <button className="learning-banner" type="button" onClick={() => goTo('missions')}>
        <span className="learning-badge" aria-hidden="true">★</span>
        <span className="learning-copy"><strong>Ready for a bigger challenge?</strong><small>Explore the Years 3–6 learning path, complete missions and collect progress stars.</small></span>
        <span className="learning-arrow" aria-hidden="true">→</span>
      </button>
    </div>
  );
}
