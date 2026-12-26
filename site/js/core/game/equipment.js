// How many equipment options a team may take. This rule is not in the PDFs.
const MAX_EQUIPMENT = 4;

// Some operatives give their team one more.
export const hasExtraEquipment = (chosen, card) => chosen.some(o => card(o.op)?.extraEquipment);
export const maxEquipment = (chosen, card) => MAX_EQUIPMENT + (hasExtraEquipment(chosen, card) ? 1 : 0);
