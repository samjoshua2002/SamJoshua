// The coaches: some of the people you can play against. The game server uses `voice` from people.js when it asks Azure for a sentence; the page uses the rest.
import { PEOPLE } from './people.js';
export const COACHES = {
  Ermes: { about: 'Loud and on your side', hello: 'I am Ermes. You make a mistake, I yell. You do well, I yell louder.' },
  Katsuragi: { about: 'Careful and formal', hello: 'I am Katsuragi. We will avoid risks that do not have to be taken.' },
  Horikita: { about: 'Blunt, and right', hello: 'I am Horikita. I will tell you what was wrong. Do not take it personally.' },
  Sakayanagi: { about: 'Polite and merciless', hello: 'I am Sakayanagi. It will be a pleasure to watch you improve.' },
  Ayanokoji: { about: 'Says little, sees all', hello: 'I am not suited to teaching. But if you like.' },
  Joseph: { about: 'Tricks and nerve', hello: 'Joseph! Next you will say: teach me everything!' },
  Koichi: { about: 'Learning with you', hello: 'Hi, I am Koichi! I am still learning too, so let us work it out together.' },
};
/** Against the computer nobody else joins in: the opponent talks about your moves, in their own voice. */
export const VOICES = Object.fromEntries(Object.entries(PEOPLE).map(([k, v]) => [k, v.voice]));
/** Those who do not joke. */
export const EARNEST = ['Ayanokoji', 'Horikita', 'Katsuragi', 'Jotaro', 'Giorno', 'Mikasa', 'Pucci', 'Weather', 'Ryuen'];
