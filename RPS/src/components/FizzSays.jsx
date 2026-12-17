import React from 'react';
import Mascot from './Mascot.jsx';
import { MASCOT_NAME } from '../config/brand.js';

/** The helper bot with a speech bubble. Use at the top of a screen to guide the learner. */
export default function FizzSays({ mood = 'happy', children, size = 76, className = '', bob = true }) {
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <Mascot mood={mood} size={size} bob={bob} title={MASCOT_NAME} className="mt-1" />
      <div className="bubble flex-1 min-w-0">{children}</div>
    </div>
  );
}
