/** "Teacher Info" dialog: notes for whoever is leading the lesson. */
(function () {
  'use strict';

  const trigger = document.getElementById('teacherBtn');
  if (!trigger) return;

  const NOTES = `
    <p><b>Inside the Text Machine</b> is Part 2 of AI Lab. In Part 1, learners built a chatbot that looks up answers.
    Here they see how a computer can build new sentences from patterns in text. It suits any age group that can read
    short sentences, and needs about 45 to 60 minutes.</p>

    <h3>Learning aims</h3>
    <ul>
      <li>A model learns word patterns from training data.</li>
      <li>It predicts the next word from the context.</li>
      <li>Repeating the prediction generates text.</li>
      <li>Fluent text is not the same as true or sensible text.</li>
    </ul>

    <h3>The six stages</h3>
    <ol>
      <li><b>Predict:</b> learners guess the next word themselves.</li>
      <li><b>Learn:</b> they read the training sentences and train the model.</li>
      <li><b>Context:</b> they compare two starting phrases.</li>
      <li><b>Choose:</b> they compare the most common word with a varied choice.</li>
      <li><b>Generate:</b> they watch a sentence grow one word at a time.</li>
      <li><b>Experiment:</b> they change the training data and confuse the model.</li>
    </ol>

    <h3>How the model works</h3>
    <p>It counts which word followed the last two words. If it has not seen those two words together, it uses one word,
    then overall word counts. It is not a neural network and does not understand meaning. Tools such as ChatGPT are far
    larger and work differently inside, although they also predict what comes next.</p>

    <h3>Curriculum task: the strangest sentence</h3>
    <p>Learners add up to three sentences so that the model writes something strange, then explain why.</p>
    <p><b>Worked example:</b> with “Starter mix”, add “The cat drank the ocean.” twice and train. Start with
    “The dog drank the”. The model writes “ocean”: it only looks at “drank the”, and “ocean” now follows those words
    more often than “milk”. It does not know that the sentence was about a cat.</p>
    <p><b>A good answer</b> names the added sentences, identifies the two words the model looked at, and explains that
    the model copied a pattern without checking its meaning.</p>

    <h3>Questions for discussion</h3>
    <ul>
      <li>Why can the model write a sentence that nobody taught it?</li>
      <li>What would happen if all the training sentences gave the same opinion?</li>
      <li>How could you check whether something written by a computer is true?</li>
    </ul>

    <h3>Practical notes</h3>
    <ul>
      <li>Everything runs on the device. Sentences that learners type are not sent anywhere.</li>
      <li>Reloading the page removes added sentences and the trained model, so record results first.</li>
      <li>A basic filter refuses a few unkind words. It does not replace supervision.</li>
    </ul>`;

  trigger.onclick = () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'tl-dialog tl-teacher';
    dialog.setAttribute('aria-labelledby', 'tl-teacher-title');
    dialog.innerHTML = '<h2 id="tl-teacher-title" tabindex="-1">Teacher Info</h2>' + NOTES +
      '<div class="tl-dialog-actions"><button type="button" class="tl-btn tl-primary">Close</button></div>';
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.addEventListener('close', () => { dialog.remove(); trigger.focus(); });
    document.body.appendChild(dialog);
    dialog.showModal();
    dialog.querySelector('h2').focus({ preventScroll: true });
    dialog.scrollTop = 0;
  };
})();
