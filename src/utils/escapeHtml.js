const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => entities[char]);

module.exports = escapeHtml;
