const { Client, conn } = require("../db");

//* Firebase guarda los emails en minúsculas; en la base puede haber mayúsculas
const findClientByEmail = (email) =>
  Client.findOne({
    where: conn.where(
      conn.fn("lower", conn.col("email")),
      String(email).toLowerCase()
    ),
  });

module.exports = findClientByEmail;
