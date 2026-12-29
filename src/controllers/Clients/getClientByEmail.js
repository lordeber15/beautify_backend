const findClientByEmail = require("../../utils/findClientByEmail");


const getClientByEmail = async (email) => {
  const client = await findClientByEmail(email);
  return client.dataValues;
};

module.exports = getClientByEmail;

