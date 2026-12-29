// Agrega productos de prueba. Se puede repetir: no duplica los que ya existen (por nombre).
// Uso: docker compose exec backend node src/data/seedTestProducts.js
const { conn, Product, Category } = require("../db");

// [nombre, categoria, precio, descuento, stock, valoracion]
const products = [
  ["Test Matte Lipstick Ruby", "Lipstick", 12.5, null, 40, 4.5],
  ["Test Satin Lipstick Nude", "Lipstick", 11, 1.5, 25, 4],
  ["Test Volume Mascara", "Mascara", 14.9, null, 35, 4.2],
  ["Test Waterproof Mascara", "Mascara", 16, 2, 0, 3.8],
  ["Test Liquid Foundation Beige", "Foundation", 22, 3, 30, 4.7],
  ["Test Compact Foundation Ivory", "Foundation", 19.5, null, 18, 3.9],
  ["Test Eyeshadow Palette Sunset", "Eyeshadow", 28, 5, 15, 4.8],
  ["Test Blush Peach", "Blush", 10, null, 50, 4.1],
  ["Test Bronzer Golden", "Bronzer", 13.5, null, 22, 3.6],
  ["Test Nail Polish Coral", "Nail_polish", 6, null, 80, 4.3],
  ["Test Nail Polish Black", "Nail_polish", 6, 1, 3, 4],
  ["Test Eyeliner Precision", "Eyeliner", 9, null, 45, 4.4],
];

const seed = async () => {
  let created = 0;
  await conn.transaction(async (transaction) => {
    for (const [name, category, price, discount, stock, rate] of products) {
      if (await Product.findOne({ where: { name }, transaction })) continue;
      const [dbCategory] = await Category.findOrCreate({
        where: { name: category },
        transaction,
      });
      await Product.create(
        {
          name,
          description: `${name} - producto de prueba`,
          image: `https://placehold.co/400x400/png?text=${encodeURIComponent(name)}`,
          price,
          discount,
          stock,
          state: true,
          arrayRates: [rate],
          CategoryId: dbCategory.id,
        },
        { transaction }
      );
      created++;
    }
  });
  console.log(`Productos creados: ${created}, ya existentes: ${products.length - created}`);
};

seed()
  .catch((error) => {
    console.error("Error en la semilla:", error.message);
    process.exitCode = 1;
  })
  .finally(() => conn.close());
