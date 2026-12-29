const { conn, Shop, ShopsDetail, Client, Product } = require("../../db");

//* el bloqueo evita que dos cancelaciones simultáneas devuelvan el saldo dos veces
const cancelShop = (shopId) =>
  conn.transaction(async (transaction) => {
    const shop = await Shop.findByPk(shopId, { lock: true, transaction });
    if (!shop) throw new Error("Shop not found");

    const details = await ShopsDetail.findAll({ where: { ShopId: shop.id }, transaction });
    for (const { ProductId, count } of details)
      await Product.increment({ stock: count }, { where: { id: ProductId }, transaction });

    const client = await Client.findByPk(shop.ClientId, { lock: true, transaction });
    await client.update(
      { balance: (client.balance || 0) - (shop.amount - shop.discount) },
      { transaction }
    );
    await shop.destroy({ transaction });
    return true;
  });

module.exports = cancelShop;
