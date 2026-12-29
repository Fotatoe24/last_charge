import { it } from 'vitest';
import { checkWholeStory } from './whole';

it('plays the whole story in one go, leaving everything', () => checkWholeStory('alt'), 90_000);
