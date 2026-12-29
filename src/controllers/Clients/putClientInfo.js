const { Client } = require("../../db");
const pick = require("../../utils/pick");

const putClientInfo = async (id, newValues) => {
  const client = await Client.findByPk(id);
  return client.update(pick(newValues, ["fullName", "phone", "adress", "image"]));
};

module.exports = putClientInfo;
