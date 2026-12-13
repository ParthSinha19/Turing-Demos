import { mountChapter10 } from './shared.js';
import { judgeMastery } from './data.js';
export const judge = judgeMastery;
export default {
  id: 'ch10-l10',
  title: "Mastery: The Grand Inspection",
  briefing: {
    story: "The whole factory is ready for inspection. Run the source sentence through the encoder and generate an answer with the decoder.",
    goal: "Complete the grand Transformer inspection.",
    why: "The original Transformer is encoder-decoder; modern GPT-style chatbots are usually decoder-only.",
    term: "Transformer architecture",
    mood: 'wow'
  },
  hints: ["Run the complete machine and check that it produces “ahoy” before &lt;end&gt;.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter10(ctx, 10); }
};
