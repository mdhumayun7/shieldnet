import { $, load } from './common.js';
import { auditGame, timeline, wide, redraw } from './pictures.js';
const D = JSON.parse($('#years-data').textContent); redraw(() => { $('#years').innerHTML = timeline(D, { w: wide($('#years'), 1100) }); });
auditGame($('#game'), (await load('data-aa24b3ee/story.json').then((r) => r.json())).audit);
