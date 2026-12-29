import { it } from 'vitest';
import { checkWholeStory } from './whole';

it('plays the whole story in one go, helping himself to everything', () => checkWholeStory('act'), 90_000);
