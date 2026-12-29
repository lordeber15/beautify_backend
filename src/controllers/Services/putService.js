const { Service } = require("../../db");
const pick = require("../../utils/pick");

const putService = async (id, newValues) => {
  const service = await Service.findByPk(id);
  return service.update(
    pick(newValues, ["name", "description", "price", "image", "duration"])
  );
};

module.exports = putService;
