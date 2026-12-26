// What the characters say besides chess, by name. The words themselves are in people.js.
import { PEOPLE } from './people.js';
const each = k => Object.fromEntries(Object.entries(PEOPLE).map(([n, x]) => [n, x[k]]));
/** When you make them wait, ask for a hint or talk to them. */
export const CHAT = each('chat');
/** What they say when you touch them: a tap on the head, a tap on the cheek, being stroked, many taps, and too many. */
export const TOUCH = each('touch');
/** What you can say to them, and which of their answers it gets. */
export const SAY = [['hello', 'Hello!', 'start', 'hello'], ['nice', 'Nice move!', 'nice', 'joy'], ['oops', 'Oops.', 'oops', 'laugh'], ['scared', 'Are you scared?', 'scared', 'smug'], ['joke', 'Tell me a joke', 'joke', 'laugh']];
