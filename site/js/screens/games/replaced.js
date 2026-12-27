// Tells the other screens that another game is open, or a new one. app.js decides what they do.
let action = () => {};
export const onReplaced = tell => { action = tell; };
// report: the id of the report of the game that just ended, if it has one.
export const replaced = report => action(report);
