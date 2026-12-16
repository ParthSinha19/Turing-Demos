import { useEffect, useState } from 'react';
import { CURRICULUM, CURRICULUM_LESSONS } from '../curriculum/years3to6.js';
import { getWinningMoves, DEFAULT_SETTINGS } from '../engine/index.js';
import { useApp } from '../store/AppContext.jsx';
import { MascotSays } from '../components/Mascot.jsx';
import '../styles/curriculum.css';

function BoardPuzzle({ puzzle, onComplete, alreadyComplete }) {
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [passed, setPassed] = useState(alreadyComplete);

  useEffect(() => setPassed(alreadyComplete), [alreadyComplete]);

  function checkMove() {
    const targetMark = puzzle.targetMark ?? puzzle.mark;
    const winningMoves = getWinningMoves(puzzle.board, targetMark, DEFAULT_SETTINGS);
    if (winningMoves.includes(selected)) {
      setPassed(true);
      setFeedback(puzzle.goal === 'block'
        ? 'Correct block. You stopped the opponent from completing the line.'
        : 'Correct move. You found the winning square.');
      onComplete();
    } else {
      setFeedback('Not quite. Look for the empty square that completes your line.');
    }
  }

  return (
    <div className="lesson-puzzle">
      <strong>Board challenge</strong>
      <p>{puzzle.prompt}</p>
      <div className="lesson-mini-board" role="group" aria-label="Tic-Tac-Toe practice board">
        {puzzle.board.map((mark, index) => (
          <button
            key={index}
            type="button"
            className={`lesson-mini-cell ${selected === index ? 'selected' : ''} ${mark ? `mark-${mark.toLowerCase()}` : ''}`}
            disabled={Boolean(mark) || passed}
            onClick={() => { setSelected(index); setFeedback(''); }}
            aria-label={`Square ${index + 1}${mark ? `, ${mark}` : ', empty'}`}
          >
            {mark ?? (selected === index ? '?' : '')}
          </button>
        ))}
      </div>
      <div className="lesson-puzzle-actions">
        <button className="btn-secondary" type="button" onClick={checkMove} disabled={selected === null || passed}>
          Check move
        </button>
        {passed && <span className="lesson-success">Challenge complete</span>}
      </div>
      {feedback && <p className={`lesson-feedback ${passed ? 'correct' : 'incorrect'}`} role="status">{feedback}</p>}
    </div>
  );
}

function LessonCard({ lesson, index, done, answer, onAnswer, onCheckAnswer, onPuzzleComplete, onPractice }) {
  const selectedAnswer = answer?.selected ?? '';
  const feedback = answer?.feedback ?? '';
  const passed = answer?.passed ?? false;

  return (
    <article className={`lesson-card ${done ? 'completed' : ''}`}>
      <div className="lesson-card-heading">
        <div>
          <span className="lesson-number">LESSON {index + 1}</span>
          <h3>{lesson.title}</h3>
        </div>
        <span className={`lesson-status ${done ? 'done' : ''}`}>{done ? 'Completed' : 'In progress'}</span>
      </div>
      <p className="lesson-objective">{lesson.objective}</p>
      <div className="lesson-section">
        <strong>Learn</strong>
        <p>{lesson.explanation}</p>
      </div>
      <div className="lesson-section">
        <strong>Try it</strong>
        <p>{lesson.activity}</p>
      </div>

      {lesson.puzzle && (
        <BoardPuzzle
          puzzle={lesson.puzzle}
          onComplete={onPuzzleComplete}
          alreadyComplete={done}
        />
      )}

      <div className="lesson-assessment">
        <strong>Knowledge check</strong>
        <p>{lesson.assessment.question}</p>
        <div className="lesson-answer-options">
          {lesson.assessment.options.map((option) => (
            <label key={option.value} className={`lesson-answer ${selectedAnswer === option.value ? 'selected' : ''}`}>
              <input
                type="radio"
                name={`answer-${lesson.id}`}
                value={option.value}
                checked={selectedAnswer === option.value}
                onChange={() => onAnswer(lesson.id, option.value)}
                disabled={passed}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        <div className="lesson-assessment-actions">
          <button className="btn-secondary" type="button" onClick={() => onCheckAnswer(lesson)} disabled={!selectedAnswer || passed}>
            Check answer
          </button>
          {lesson.practice && (
            <button className="btn-ghost" type="button" onClick={() => onPractice(lesson.practice)}>
              {lesson.practice.label}
            </button>
          )}
        </div>
        {feedback && <p className={`lesson-feedback ${passed ? 'correct' : 'incorrect'}`} role="status">{feedback}</p>}
        {!passed && selectedAnswer && <p className="lesson-hint">Hint: {lesson.assessment.hint}</p>}
      </div>
    </article>
  );
}

export default function Missions({ goTo }) {
  const { missionProgress, completeMission, showToast } = useApp();
  const [activeYear, setActiveYear] = useState(CURRICULUM[0].year);
  const [answers, setAnswers] = useState({});
  const [puzzlesPassed, setPuzzlesPassed] = useState({});

  useEffect(() => {
    for (const lesson of CURRICULUM_LESSONS) {
      const assessmentPassed = answers[lesson.id]?.passed;
      const puzzlePassed = !lesson.puzzle || puzzlesPassed[lesson.id];
      if (assessmentPassed && puzzlePassed && !missionProgress[lesson.id]) {
        completeMission(lesson.id);
        showToast(`${lesson.title} completed!`);
      }
    }
  }, [answers, puzzlesPassed, missionProgress, completeMission, showToast]);

  const currentYear = CURRICULUM.find((year) => year.year === activeYear) ?? CURRICULUM[0];
  const completedCount = CURRICULUM_LESSONS.filter((lesson) => missionProgress[lesson.id]).length;
  const progressPercent = Math.round((completedCount / CURRICULUM_LESSONS.length) * 100);

  function selectAnswer(lessonId, value) {
    setAnswers((previous) => ({ ...previous, [lessonId]: { selected: value, passed: false, feedback: '' } }));
  }

  function checkAnswer(lesson) {
    const selected = answers[lesson.id]?.selected;
    if (selected === lesson.assessment.answer) {
      setAnswers((previous) => ({
        ...previous,
        [lesson.id]: { selected, passed: true, feedback: lesson.assessment.feedback },
      }));
    } else {
      setAnswers((previous) => ({
        ...previous,
        [lesson.id]: { selected, passed: false, feedback: `Not quite. ${lesson.assessment.hint}` },
      }));
    }
  }

  function openPractice(practice) {
    goTo(practice.screen, practice.mode);
  }

  return (
    <div className="screen curriculum-screen">
      <h2 className="title-font">Years 3–6 Learning Path</h2>
      <MascotSays size="small" text="Choose a year group, explore each lesson and complete the activities to earn your progress stars." />

      <section className="curriculum-progress panel" aria-label="Curriculum progress">
        <div className="curriculum-progress-copy">
          <div>
            <strong>Course progress</strong>
            <span>{completedCount} of {CURRICULUM_LESSONS.length} lessons completed</span>
          </div>
          <strong>{progressPercent}%</strong>
        </div>
        <div className="curriculum-progress-track"><span style={{ width: `${progressPercent}%` }} /></div>
      </section>

      <div className="year-tabs" role="tablist" aria-label="Choose year group">
        {CURRICULUM.map((year) => {
          const done = year.lessons.filter((lesson) => missionProgress[lesson.id]).length;
          return (
            <button
              key={year.year}
              type="button"
              role="tab"
              aria-selected={activeYear === year.year}
              className={`year-tab ${activeYear === year.year ? 'active' : ''}`}
              onClick={() => setActiveYear(year.year)}
            >
              <strong>{year.year}</strong>
              <span>{year.age}</span>
              <small>{done}/{year.lessons.length} complete</small>
            </button>
          );
        })}
      </div>

      <section className="year-intro panel">
        <div>
          <span className="lesson-number">{currentYear.age}</span>
          <h3>{currentYear.theme}</h3>
          <p>{currentYear.overview}</p>
        </div>
      </section>

      <div className="lesson-list">
        {currentYear.lessons.map((lesson, index) => (
          <LessonCard
            key={lesson.id}
            lesson={lesson}
            index={index}
            done={Boolean(missionProgress[lesson.id])}
            answer={answers[lesson.id]}
            onAnswer={selectAnswer}
            onCheckAnswer={checkAnswer}
            onPuzzleComplete={() => setPuzzlesPassed((previous) => ({ ...previous, [lesson.id]: true }))}
            onPractice={openPractice}
          />
        ))}
      </div>
    </div>
  );
}
