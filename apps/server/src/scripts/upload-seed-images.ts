import fs from "node:fs/promises";
import path from "node:path";

import { db, storageGateway } from "../services";

async function main() {
  const productsDir = path.resolve(process.cwd(), "../web/public/products");
  const files = await fs.readdir(productsDir);
  const svgFiles = files.filter((file) => file.endsWith(".svg"));

  console.log(`Encontrados ${svgFiles.length} arquivos em ${productsDir}`);
  await storageGateway.ensureBucket();

  for (const fileName of svgFiles) {
    const filePath = path.join(productsDir, fileName);
    const buffer = await fs.readFile(filePath);
    const key = `products/${fileName}`;

    const uploaded = await storageGateway.uploadObject({
      key,
      body: buffer,
      contentType: "image/svg+xml",
    });

    const oldUrl = `/products/${fileName}`;
    const result = await db.product.updateMany({
      where: { imageUrl: oldUrl },
      data: { imageUrl: uploaded.url },
    });

    console.log(`Uploaded ${fileName} -> ${uploaded.url} (${result.count} produto(s) atualizado(s))`);
  }

  await db.$disconnect();
}

main().catch((error) => {
  console.error("Erro ao enviar imagens para o MinIO:", error);
  process.exit(1);
});
