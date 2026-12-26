// The public form of a document: names, page numbers and team sizes. Never rule text.
const publicEntry = ({ title, category, page, of, extraEquipment }) =>
  ({ title, category, page, ...(of && { of }), ...(extraEquipment && { extraEquipment }) });

export const toReference = d => ({
  id: d.id, name: d.name, type: d.type, ...(d.roster && { roster: d.roster }), entries: d.entries.map(publicEntry),
});
