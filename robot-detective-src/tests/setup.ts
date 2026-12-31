import { expect } from 'vitest';
import '@testing-library/jest-dom/vitest';
// Node 25+ ships an unusable global localStorage that hides jsdom's own.
const dom=(globalThis as unknown as {jsdom?:{window:Window}}).jsdom;
if(dom)Object.defineProperty(globalThis,'localStorage',{configurable:true,get:()=>dom.window.localStorage});
