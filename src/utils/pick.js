//* copia sólo los campos permitidos: evita que se modifiquen otros desde el body
const pick = (source, fields) =>
  Object.fromEntries(
    fields.filter((key) => source[key] !== undefined).map((key) => [key, source[key]])
  );

module.exports = pick;
