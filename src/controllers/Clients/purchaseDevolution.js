const { Client, Shop } = require("../../db");
const cancelShop = require("../Shops/cancelShop");

const purchaseDevolution = async ({ shopId }) => {
  const { ClientId } = await Shop.findByPk(shopId);
  await cancelShop(shopId);
  const client = await Client.findByPk(ClientId);
  return {
    success: "Balance added to your beautify wallet",
    newBalance: client.balance,
  };
};

module.exports = purchaseDevolution;
