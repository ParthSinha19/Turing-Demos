import { humanFeatureValue } from '../data/aliens.js';

export const creatureLabel = (alien) => `${alien.name}, ${humanFeatureValue(alien, 'color')} ${humanFeatureValue(alien, 'shape')} alien`;
