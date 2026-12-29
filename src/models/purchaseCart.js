const { DataTypes } = require("sequelize");

//* Definiendo la función que crea el modelo Products
module.exports = (sequelize) => {
  sequelize.define(
    "Purchase",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      preferenceId: {
        allowNull: false,
        type: DataTypes.STRING
      },
      clientMail: {
        allowNull: false,
        type: DataTypes.STRING
      },
      returnUrl: {
        allowNull: false,
        type: DataTypes.STRING
      },
      appointmentData: {
        allowNull: true,
        type: DataTypes.JSON
      },
      //* identificador aleatorio que MercadoPago devuelve como external_reference
      reference: {
        type: DataTypes.UUID
      },
      clientId: {
        type: DataTypes.INTEGER
      },
      amount: {
        type: DataTypes.FLOAT
      },
      balance: {
        type: DataTypes.FLOAT
      },
      details: {
        type: DataTypes.JSON
      }
    },
    { timestamps: false }
  );
};
