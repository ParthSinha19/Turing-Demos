import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass, Flag, Globe2, HelpCircle, Home, Layers, LockKeyhole, Map, MapPin, Mountain, Network, Pause, Play, Plus, Minus, RotateCcw, Settings2, SkipForward, Sparkles, Telescope, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import type { CurriculumPort, FrontendPort, LevelConfig, WorldId } from './contracts';
import { consumeEvent, initialVisualState } from './adapters/events';
import { validateCurriculum } from './adapters/curriculum';
import { mockCurriculum, worldDetails } from './mocks/curriculum';
import { createMockEngine } from './mocks/engine';
import { createAudio } from './audio';
import { advanceAvailability, createRealFrontendPort, productionCurriculum } from '@world-network/integration';
import type { CameraCommand, Quality } from './scene/WorldScene';
const WorldScene = lazy(() => import('./scene/WorldScene'));
const icons = [Mountain, Network, Telescope, Map, Flag, Compass];
interface Props { curriculum?: CurriculumPort; createEngine?: (level: LevelConfig) => FrontendPort; mockMode?: boolean }
const PROGRESS_STORAGE_KEY = 'the-world-is-a-network-progress-v1';
const realEngineFactory = (level: LevelConfig): FrontendPort =>
 createRealFrontendPort(level as unknown as Parameters<typeof createRealFrontendPort>[0]) as unknown as FrontendPort;
function initialAvailability(curriculum: CurriculumPort) {
 if (typeof window === 'undefined') return curriculum.availability;
 try {
  const saved = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  if (!saved) return curriculum.availability;
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) return curriculum.availability;
  const statusById = new Map(parsed.filter((item): item is { levelId: string; status: 'available' | 'completed' | 'locked' } =>
   typeof item === 'object' && item !== null && typeof (item as { levelId?: unknown }).levelId === 'string' &&
   ['available', 'completed', 'locked'].includes(String((item as { status?: unknown }).status)))
   .map(item => [item.levelId, item.status]));
  return curriculum.availability.map(item => ({ ...item, status: statusById.get(item.levelId) ?? item.status }));
 } catch { return curriculum.availability; }
}
export default function Game(props: Props) {
 const mockMode = props.mockMode ?? import.meta.env.VITE_GAME_MOCK_MODE === 'true';
 const curriculum = props.curriculum ?? (mockMode ? mockCurriculum : productionCurriculum as unknown as CurriculumPort);
 const createEngine = props.createEngine ?? (mockMode ? createMockEngine : realEngineFactory);
 const [screen, setScreen] = useState<'menu' | 'world' | 'mission'>('menu');
 const [worldId, setWorldId] = useState<WorldId>(curriculum.worlds[0]?.id ?? 'island-explorer');
 const [levelId, setLevelId] = useState(curriculum.levels[0]?.id ?? 'island-explorer-1');
 const [availability, setAvailability] = useState(() => initialAvailability(curriculum));
 const [strategy, setStrategy] = useState('');
 const [routeMetric, setRouteMetric] = useState('');
 const [coordinateAnswer, setCoordinateAnswer] = useState({ x: '', y: '' });
 const [numericAnswers, setNumericAnswers] = useState<Record<string, string>>({});
 const [choiceAnswers, setChoiceAnswers] = useState<Record<string, string | boolean>>({});
 const [visual, setVisual] = useState(initialVisualState);
 const [selected, setSelected] = useState<string | null>(null);
 const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
 const [playing, setPlaying] = useState(false);
 const [panel, setPanel] = useState<'settings' | 'progress' | null>(null);
 const [hint, setHint] = useState(0);
 const [quality, setQuality] = useState<Quality>('medium');
 const [reduced, setReduced] = useState(false);
 const [sound, setSound] = useState(false);
 const [speed, setSpeed] = useState(1);
 const [cameraCommand, setCameraCommand] = useState<CameraCommand>({ mode: 'isometric', serial: 0 });
 const [completionDismissed, setCompletionDismissed] = useState(false);
 const errors = useMemo(() => validateCurriculum(curriculum), [curriculum]);
 const world = curriculum.worlds.find(w => w.id === worldId) ?? curriculum.worlds[0];
 const level = curriculum.levels.find(l => l.id === levelId) ?? curriculum.levels[0];
 const engine = useMemo(() => level ? createEngine(level) : null, [level, createEngine]);
 const audio = useMemo(createAudio, []);
 const camera = (mode: CameraCommand['mode']) => setCameraCommand(c => ({ mode, serial: c.serial + 1 }));
 useEffect(() => { const mq = window.matchMedia('(prefers-reduced-motion: reduce)'); setReduced(mq.matches); }, []);
 useEffect(() => { audio.setEnabled(sound); }, [sound, audio]);
 useEffect(() => () => audio.dispose(), [audio]);
 useEffect(() => {
  if (!engine || !level) return;
  setVisual(initialVisualState()); setPlaying(false); setCompletionDismissed(false); setHint(0); setSelected(null); setSelectedEdge(null);
  setStrategy(''); setRouteMetric(''); setCoordinateAnswer({ x: '', y: '' }); setNumericAnswers({}); setChoiceAnswers({});
  const unsub = engine.subscribe(event => {
   setVisual(v => consumeEvent(v, event, level.graph));
   if (event.type === 'NODE_VISITED') audio.play();
   if (event.type === 'MISSION_STATE_UPDATED') {
    setPlaying(false);
    const payload = event.payload as { completed?: boolean };
    if (payload?.completed === true) {
     setAvailability(previous => {
      const updated = advanceAvailability(previous, level.id);
      try { window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(updated)); } catch { /* storage is optional */ }
      return updated;
     });
    }
   }
  });
  engine.reset(); return () => { unsub(); engine.dispose(); };
 }, [engine, level, audio]);
 const chooseWorld = (id: WorldId) => { engine?.pause(); setPlaying(false); setWorldId(id); const l = curriculum.levels.find(l => l.worldId === id); if (l) setLevelId(l.id); setScreen('world'); camera('reset'); };
 const startLevel = (id: string) => { const a = availability.find(a => a.levelId === id); if (a?.status === 'locked') return; const l = curriculum.levels.find(l => l.id === id); if (!l) return; setWorldId(l.worldId); setLevelId(id); setScreen('mission'); setCompletionDismissed(false); engine?.pause(); setPlaying(false); camera('reset'); void audio.unlock(); };
 const reset = () => { engine?.reset(); setPlaying(false); setCompletionDismissed(false); setHint(0); };
 const next = availability.find(a => a.levelId === level?.id)?.nextLevelId;
 const nextAvailable = next && availability.find(a => a.levelId === next)?.status !== 'locked';
 const missionLevels = curriculum.levels.filter(l => l.worldId === worldId);
 const visitedCount = visual.visited.length;
 const nodeCount = level?.graph?.nodes.length ?? 0;
 const selection = level?.graph?.nodes.find(n => n.id === selected);
 const edgeSelection = level?.graph?.edges.find(e => e.id === selectedEdge);
 const positionCondition = level.mission.successConditions.find(condition => ['position-within-tolerance', 'coordinate-match'].includes(String(condition.type)));
 const numericConditions = level.mission.successConditions.filter(condition => condition.type === 'numeric-value-within-tolerance');
 const otherChoiceConditions = level.mission.successConditions.filter(condition => condition.type === 'choice-selected' && !['search-strategy', 'route-metric'].includes(String(condition.interactionId)));
 if (errors.length || !world || !level) return <main className="p-8"><h1 className="text-2xl font-bold">This expedition isn’t ready yet.</h1><p>Its mission information needs a little attention.</p><pre className="mt-4 text-sm">{errors.join('\n')}</pre></main>;
 return <div className="game-shell" onPointerDown={() => { void audio.unlock(); }}>
  <header className="app-header">
   <Button variant="ghost" className="brand" onClick={() => { engine?.pause(); setPlaying(false); setScreen('menu'); }}><span className="brand-symbol"><Compass size={24} /></span><span>THE WORLD<br /><strong>IS A NETWORK</strong></span></Button>
   <nav className="header-nav" aria-label="Main navigation">
    <Button variant="ghost" className={screen !== 'menu' ? 'nav-active' : ''} onClick={() => chooseWorld(worldId)}><Globe2 />Explore worlds</Button>
    <Button variant="ghost" onClick={() => setPanel('progress')}><Trophy />My progress</Button>
   </nav>
   <div className="header-tools"><span className="demo-label">{mockMode ? 'EXPLORER PREVIEW' : 'EXPEDITION'}</span><Button variant="ghost" size="icon" title={sound ? 'Mute sound' : 'Enable sound'} aria-label={sound ? 'Mute sound' : 'Enable sound'} onClick={() => setSound(s => !s)}>{sound ? <Volume2 /> : <VolumeX />}</Button><Button variant="ghost" size="icon" title="Settings" aria-label="Settings" onClick={() => setPanel('settings')}><Settings2 /></Button></div>
  </header>
  <main>
   <section className={`expedition ${screen === 'menu' ? 'opening' : screen === 'world' ? 'world-view' : 'mission-view'}`}>
    <Suspense fallback={<div className="scene-loading"><Compass className="animate-pulse" />Preparing your world…</div>}><WorldScene world={worldId} level={level} visual={visual} selected={selected} onSelect={id => { setSelected(id); setSelectedEdge(null); }} onEdge={id => { setSelectedEdge(id); setSelected(null); }} menu={screen !== 'mission'} reduced={reduced} quality={quality} cameraCommand={cameraCommand} /></Suspense>
    {screen === 'menu' ? <div className="opening-copy">
     <p className="eyebrow"><span className="small-line" /> AN ADVENTURE IN CONNECTIONS</p>
     <h1>The World<br />Is a <span>Network.</span></h1>
     <p className="opening-description">Every place is connected.<br />Let’s find out how.</p>
     <Button size="lg" className="explore-button" onClick={() => chooseWorld(worldId)}>Start exploring <ArrowRight /></Button>
     <Button variant="ghost" className="continue-button" onClick={() => startLevel(levelId)}><Play size={14} />Continue expedition</Button>
     <div className="opening-detail"><span className="detail-icon"><MapPin /></span><span>6 extraordinary worlds<br /><strong>One connected adventure</strong></span></div>
    </div> : screen === 'world' ? <div className="world-copy">
     <Button variant="ghost" className="back-link" onClick={() => setScreen('menu')}><ArrowLeft />All adventures</Button>
     <p className="eyebrow">WORLD {String(world.order).padStart(2, '0')}</p><h1>{world.title}</h1><p className="world-description">{world.description}</p>
     <div className="mission-trail" aria-label="Mission selection">{missionLevels.map((l, i) => { const status = availability.find(a => a.levelId === l.id)?.status ?? 'locked'; return <Button key={l.id} variant="ghost" className="mission-marker" disabled={status === 'locked'} onClick={() => startLevel(l.id)}><span className={`mission-number ${status === 'locked' ? 'locked' : ''}`}>{status === 'locked' ? <LockKeyhole size={17} /> : status === 'completed' ? <Check /> : String(i + 1).padStart(2, '0')}</span><span className="mission-marker-copy"><strong>{l.title}</strong><small>{status === 'locked' ? 'Locked expedition' : l.difficulty}</small></span>{status !== 'locked' && <ArrowRight />}</Button>; })}</div>
    </div> : <>
     <div className="mission-heading"><Button variant="ghost" size="icon" aria-label="Back to missions" title="Back to missions" onClick={() => { engine?.pause(); setPlaying(false); setScreen('world'); }}><ArrowLeft /></Button><div><p className="eyebrow">{world.title} / MISSION {String(level.order).padStart(2, '0')}</p><h1>{level.title}</h1></div></div>
     <aside className="mission-sidebar"><p className="eyebrow">YOUR EXPEDITION</p><h2>Discover the connections.</h2><p>{level.mission.objective}</p><div className="exploration-progress"><span>Locations explored<strong>{visitedCount} / {nodeCount}</strong></span><div className="progress-track"><progress value={visitedCount} max={Math.max(1, nodeCount)} /></div></div>
     <div className="mission-status" aria-live="polite"><span className="status-dot" />{visual.completed ? 'Expedition complete' : visual.backtracking ? 'Retracing the trail' : playing ? 'Exploring the network' : visitedCount ? 'Paused at a location' : 'Ready when you are'}</div>
     {selection && <div className="selection-info"><MapPin size={18} /><span><strong>{selection.id}</strong><small>{visual.visited.includes(selection.id) ? '✓ Explored location' : 'Unexplored location'}{worldId === 'grid-city' ? ` · (${selection.position?.x}, ${selection.position?.y})` : ''}</small></span></div>}
     {edgeSelection && <div className="selection-info"><Network size={18} /><span><strong>{edgeSelection.source} → {edgeSelection.target}</strong><small>{visual.blocked.includes(edgeSelection.id) ? 'Closed connection' : 'Open connection'}{edgeSelection.weights?.time ? ` · ${edgeSelection.weights.time} min` : ''}</small></span></div>}
     {edgeSelection && level.mission.allowedInteractions.some(action => ['block-edge', 'unblock-edge', 'block-road', 'unblock-road'].includes(action)) && <Button variant="outline" onClick={() => engine?.setEdgeBlocked?.(edgeSelection.id, !visual.blocked.includes(edgeSelection.id))}>{visual.blocked.includes(edgeSelection.id) ? 'Reopen this road' : 'Close this road'}</Button>}
     {level.mission.allowedInteractions.includes('choose-search-strategy') && <label className="mission-choice">Search strategy<select aria-label="Search strategy" value={strategy} onChange={event => { const value = event.target.value; setStrategy(value); if (value === 'bfs' || value === 'dfs') { engine?.selectAlgorithm?.(value); setPlaying(false); } }}><option value="">Choose BFS or DFS</option>{level.engineRequirements.includes('traversal.bfs') && <option value="bfs">Breadth-first search (BFS)</option>}{level.engineRequirements.includes('traversal.dfs') && <option value="dfs">Depth-first search (DFS)</option>}</select></label>}
     {level.mission.allowedInteractions.some(action => ['choose-route-metric', 'choose-metric'].includes(action)) && <label className="mission-choice">Route metric<select aria-label="Route metric" value={routeMetric} onChange={event => { const value = event.target.value; setRouteMetric(value); if (value === 'distance' || value === 'time' || value === 'cost') { engine?.selectMetric?.(value); setPlaying(false); } }}><option value="">Choose a route metric</option><option value="distance">Distance</option><option value="time">Time</option><option value="cost">Cost</option></select></label>}
     {positionCondition && <form className="mission-answer-form" onSubmit={event => { event.preventDefault(); if (!coordinateAnswer.x.trim() || !coordinateAnswer.y.trim()) return; const x = Number(coordinateAnswer.x); const y = Number(coordinateAnswer.y); if (Number.isFinite(x) && Number.isFinite(y)) engine?.submitPosition?.({ x, y }); }}><strong>Place your answer on the coordinate grid</strong><div className="answer-coordinate-fields"><label>X coordinate<input aria-label="X coordinate" inputMode="decimal" type="number" step="any" value={coordinateAnswer.x} onChange={event => setCoordinateAnswer(answer => ({ ...answer, x: event.target.value }))} /></label><label>Y coordinate<input aria-label="Y coordinate" inputMode="decimal" type="number" step="any" value={coordinateAnswer.y} onChange={event => setCoordinateAnswer(answer => ({ ...answer, y: event.target.value }))} /></label></div><Button type="submit" variant="outline">Submit position</Button></form>}
     {numericConditions.map(condition => { const interactionId = String(condition.interactionId ?? condition.id ?? 'numeric-answer'); return <form className="mission-answer-form" key={interactionId} onSubmit={event => { event.preventDefault(); const raw = numericAnswers[interactionId] ?? ''; if (raw.trim()) { const value = Number(raw); if (Number.isFinite(value)) engine?.submitNumericAnswer?.(interactionId, value); } }}><label>{condition.prompt ? String(condition.prompt) : 'Enter your measured value'}<input aria-label="Numeric answer" type="number" step="any" value={numericAnswers[interactionId] ?? ''} onChange={event => setNumericAnswers(current => ({ ...current, [interactionId]: event.target.value }))} /></label><Button type="submit" variant="outline">Submit answer</Button></form>; })}
     {otherChoiceConditions.map(condition => { const interactionId = String(condition.interactionId ?? condition.id ?? 'choice'); const expected = condition.value; const selectedChoice = choiceAnswers[interactionId]; const isBoolean = typeof expected === 'boolean'; const isStrategy = interactionId === 'best-strategy'; const isNodeChoice = interactionId === 'most-direct-connections' && !!level.graph; const nodeOptions = (level.graph?.nodes ?? []).map(node => ({ value: node.id.startsWith(`${level.id}-`) ? node.id.slice(level.id.length + 1) : node.id, label: typeof node.metadata?.label === 'string' ? node.metadata.label : node.id })); return <div className="mission-answer-form" key={interactionId}><strong>{interactionId === 'most-direct-connections' ? 'Which place has the most direct connections?' : interactionId === 'comparison-completed' ? 'Have you compared the routes?' : interactionId === 'best-strategy' ? 'Which strategy is best for this mission?' : 'Choose your answer'}</strong>{isBoolean ? <label className="answer-checkbox"><input type="checkbox" checked={selectedChoice === true} onChange={event => setChoiceAnswers(current => ({ ...current, [interactionId]: event.target.checked }))} /> I have completed this comparison</label> : isStrategy ? <select aria-label="Best search strategy" value={typeof selectedChoice === 'string' ? selectedChoice : ''} onChange={event => setChoiceAnswers(current => ({ ...current, [interactionId]: event.target.value }))}><option value="">Choose a strategy</option><option value="BFS">Breadth-first search (BFS)</option><option value="DFS">Depth-first search (DFS)</option></select> : isNodeChoice ? <select aria-label="Choose a location" value={typeof selectedChoice === 'string' ? selectedChoice : ''} onChange={event => setChoiceAnswers(current => ({ ...current, [interactionId]: event.target.value }))}><option value="">Choose a location</option>{nodeOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input aria-label="Your answer" type="text" value={typeof selectedChoice === 'string' ? selectedChoice : ''} onChange={event => setChoiceAnswers(current => ({ ...current, [interactionId]: event.target.value }))} placeholder="Type your answer" />}<Button variant="outline" disabled={selectedChoice === undefined || selectedChoice === '' || selectedChoice === false} onClick={() => { if (typeof selectedChoice === 'string' || typeof selectedChoice === 'boolean') { engine?.submitChoice?.(interactionId, selectedChoice); if (isStrategy && (selectedChoice === 'BFS' || selectedChoice === 'DFS')) engine?.selectAlgorithm?.(selectedChoice.toLowerCase() as 'bfs' | 'dfs'); } }}>{isBoolean ? 'Confirm comparison' : 'Submit choice'}</Button></div>; })}
     {visual.error && <p role="alert" className="text-destructive">{visual.error}</p>}
     <div className="hint-section"><Button variant="ghost" onClick={() => { if (hint < level.hints.length) engine?.recordHintUsed?.(); setHint(h => Math.min(level.hints.length, h + 1)); }}><HelpCircle />A little hint <Plus /></Button>{hint > 0 && <p aria-live="polite">{level.hints[hint - 1]?.message}</p>}</div>
     <div className="location-choices" aria-label="Select a location">{level.graph?.nodes.map(n => <Button variant="ghost" key={n.id} aria-pressed={selected === n.id} onClick={() => { setSelected(n.id); setSelectedEdge(null); }}>{visual.visited.includes(n.id) ? <Check size={12} /> : <MapPin size={12} />}{n.id}</Button>)}</div>
     </aside>
     <div className="playback-controls"><Button className="play-button" aria-label={playing ? 'Pause exploration' : 'Play exploration'} onClick={() => { if (playing) engine?.pause(); else engine?.play(); setPlaying(p => !p); }}>{playing ? <Pause /> : <Play />}{playing ? 'Pause' : 'Explore'}</Button><Button variant="ghost" size="icon" title="Next step" aria-label="Next step" onClick={() => { engine?.pause(); setPlaying(false); engine?.step(); }}><SkipForward /></Button><span className="toolbar-divider" /><Button variant="ghost" size="icon" title="Reset expedition" aria-label="Reset expedition" onClick={reset}><RotateCcw /></Button><select aria-label="Exploration speed" value={speed} onChange={e => { const v = Number(e.target.value); setSpeed(v); engine?.setSpeed(v); }}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option></select></div>
    </>}
    <div className="scene-caption"><span className="caption-line" /><span>{screen === 'menu' ? '01 / ISLAND EXPLORER' : `${String(world.order).padStart(2, '0')} / ${world.learningThemes[0]}`}</span><Compass size={15} /></div>
    <div className="camera-controls" aria-label="Camera controls">{[{ mode: 'isometric' as const, icon: Layers, name: 'Isometric view' }, { mode: 'top' as const, icon: Map, name: 'Top-down view' }, { mode: 'zoom-in' as const, icon: Plus, name: 'Zoom in' }, { mode: 'zoom-out' as const, icon: Minus, name: 'Zoom out' }, { mode: 'reset' as const, icon: RotateCcw, name: 'Reset camera' }].map(c => <Button key={c.mode} variant="ghost" size="icon" title={c.name} aria-label={c.name} onClick={() => camera(c.mode)}><c.icon /></Button>)}</div>
   </section>
   <section className="world-destinations" aria-label="Choose a world"><div className="destinations-heading"><p className="eyebrow">YOUR NEXT DESTINATION</p><span>A world of possibilities <ArrowRight size={14} /></span></div><div className="destinations-grid">{curriculum.worlds.map((w, i) => { const Icon = icons[i] ?? Globe2; return <Button key={w.id} variant="ghost" className={`destination destination-${i} ${worldId === w.id ? 'destination-active' : ''}`} onClick={() => chooseWorld(w.id)}><span className="destination-icon"><Icon strokeWidth={1.4} /></span><span><small>WORLD {String(w.order).padStart(2, '0')}</small><strong>{w.title}</strong></span>{worldId === w.id && <span className="destination-indicator" />}</Button>; })}</div></section>
  </main>
  <footer className="app-footer"><span><Compass size={13} /> A little curiosity goes a long way.</span><span>{mockMode ? 'Demonstration missions · No saved assessment' : 'The World Is a Network'}</span></footer>
  <Dialog open={panel !== null} onOpenChange={open => { if (!open) setPanel(null); }}><DialogContent className="settings-dialog"><DialogTitle>{panel === 'settings' ? 'Make yourself at home.' : 'Your explorer journal'}</DialogTitle><DialogDescription>{panel === 'settings' ? 'A few small things, just for you.' : mockMode ? 'Preview expeditions. Progress is not saved or assessed.' : 'Your expedition progress.'}</DialogDescription>{panel === 'settings' ? <div className="settings-list"><label>Sound effects<Switch checked={sound} onCheckedChange={setSound} /></label><label>Reduced motion<Switch checked={reduced} onCheckedChange={setReduced} /></label><label>Scene quality<select aria-label="Scene quality" value={quality} onChange={e => setQuality(e.target.value as Quality)}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label></div> : <div className="journal-list">{curriculum.worlds.map(w => { const done = availability.filter(a => a.status === 'completed' && w.levelIds.includes(a.levelId)).length; return <div key={w.id}><span>{w.title}</span><strong>{done} / {w.levelIds.length}</strong></div>; })}</div>}</DialogContent></Dialog>
  <Dialog open={visual.completed && !completionDismissed && screen === 'mission'} onOpenChange={open => { if (!open) setCompletionDismissed(true); }}><DialogContent className="completion-dialog"><span className="completion-symbol"><Flag /></span><p className="eyebrow">A NEW CONNECTION DISCOVERED</p><DialogTitle>{level.feedback.successMessage}</DialogTitle><DialogDescription>{level.feedback.explanation}</DialogDescription><div className="completion-evidence"><Check />{mockMode ? 'Demonstration expedition complete' : 'Expedition complete'}</div>{visual.assessment?.skillEvidence.map(e => <p key={e.skillId} className="text-sm text-muted-foreground">{e.description ?? e.evidenceType}</p>)}<div className="completion-actions">{nextAvailable && next && <Button onClick={() => { startLevel(next); engine?.reset(); }}>Next expedition <ArrowRight /></Button>}<Button variant="outline" onClick={() => { setCompletionDismissed(true); engine?.replay(); setPlaying(true); }}>Replay <RotateCcw /></Button></div></DialogContent></Dialog>
 </div>;
}
