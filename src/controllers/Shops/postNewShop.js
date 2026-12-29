const { conn, Shop, ShopsDetail, Product } = require("../../db");

//* registra la compra, sus detalles y descuenta el stock, todo o nada
const createShop = async (shopData, transaction) => {
  const newShop = await Shop.create(
    {
      amount: shopData.amount,
      discount: shopData.discount,
      ClientId: shopData.clientId,
    },
    { transaction }
  );

  const details = [];
  for (const { productId, price, count } of shopData.details) {
    const product = await Product.findByPk(productId, { lock: true, transaction });
    const newDetail = await ShopsDetail.create(
      { price, count, ProductId: productId, ShopId: newShop.id },
      { transaction }
    );
    await product.update(
      { stock: Math.max(product.stock - count, 0) },
      { transaction }
    );
    details.push({
      id: newDetail.id,
      price,
      count,
      productId,
      productName: product.name,
    });
  }

  return {
    id: newShop.id,
    amount: newShop.amount,
    discount: newShop.discount,
    clientId: newShop.ClientId,
    details,
  };
};

const postNewShop = (shopData, transaction) =>
  transaction
    ? createShop(shopData, transaction)
    : conn.transaction((newTransaction) => createShop(shopData, newTransaction));

module.exports = postNewShop;
