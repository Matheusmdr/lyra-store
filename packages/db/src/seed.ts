import { randomBytes, scryptSync } from "node:crypto";

import { createPrismaClient, type Database } from "./index";

function hashCredentialPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password.normalize("NFKC"), salt, 64, {
    N: 16384,
    r: 16,
    p: 1,
    maxmem: 128 * 16384 * 16 * 2,
  }).toString("hex");
  return `${salt}:${derivedKey}`;
}

export const INITIAL_CATEGORIES = [
  { name: "Áudio", slug: "audio", sortOrder: 1, active: true },
  { name: "Periféricos", slug: "perifericos", sortOrder: 2, active: true },
  { name: "Hardware", slug: "hardware", sortOrder: 3, active: true },
  { name: "Setup & Luz", slug: "setup-luz", sortOrder: 4, active: true },
] as const;

export const INITIAL_PRODUCTS = [
  {
    slug: "lyra-pulse-anc-headphones",
    name: "Lyra Pulse ANC Studio",
    subtitle: "Fones circumaurais sem fio com cancelamento adaptativo híbrido",
    description:
      "Drivers planares de 40mm calibrados em estúdio, DAC USB-C integrado para áudio lossless 24-bit/96kHz e almofadas em couro sintético acústico com 42 horas de autonomia.",
    priceCents: 189900,
    category: "Áudio",
    imageUrl: "/products/pulse-anc.svg",
    badge: "Edição Studio",
    specs: ["Drivers planares 40mm", "ANC híbrido -45dB", "USB-C Lossless + Bluetooth 5.4", "42h de bateria"],
    stock: 18,
    active: true,
  },
  {
    slug: "lyra-key-75-aluminum",
    name: "Lyra Key 75 Alumínio",
    subtitle: "Teclado mecânico gasket-mount fresado em CNC",
    description:
      "Chassi em alumínio anodizado prata glacial, switches lineares lubrificados de fábrica, placa em policarbonato, conexão tri-mode e knob rotativo em aço escovado.",
    priceCents: 124900,
    category: "Periféricos",
    imageUrl: "/products/key-75.svg",
    badge: "Mais Vendido",
    specs: ["Alumínio CNC 6063", "Layout 75% Gasket-Mount", "QMK / VIA sem fio", "Hot-swap 5 pinos"],
    stock: 24,
    active: true,
  },
  {
    slug: "lyra-dock-thunderbolt-5",
    name: "Lyra Dock Core TB5",
    subtitle: "Estação de acoplamento 14 portas com entrega de 140W",
    description:
      "Expansão de alta largura de banda para setups minimalistas: dual display 6K 60Hz, leitor SD UHS-II, Ethernet 2.5GbE e chassi térmico silencioso sem ventoinhas.",
    priceCents: 159000,
    category: "Hardware",
    imageUrl: "/products/dock-tb5.svg",
    badge: "Lançamento",
    specs: ["14 portas integradas", "Power Delivery 140W", "Dual 6K ou Triple 4K", "Ethernet 2.5GbE"],
    stock: 14,
    active: true,
  },
  {
    slug: "lyra-glide-precision-mouse",
    name: "Lyra Glide Pro 8K",
    subtitle: "Mouse ergonômico ultraleve de 49g com polling de 8000Hz",
    description:
      "Sensor óptico flagship de 30.000 DPI, switches ópticos de zero double-click, pés em PTFE virgem e receptor magnético de baixa latência em alumínio.",
    priceCents: 68900,
    category: "Periféricos",
    imageUrl: "/products/glide-mouse.svg",
    badge: null,
    specs: ["Peso de 49 gramas", "Polling 8000Hz sem fio", "Sensor óptico 30K DPI", "90h de bateria"],
    stock: 32,
    active: true,
  },
  {
    slug: "lyra-soundbar-monitor-light",
    name: "Lyra Halo Light Bar",
    subtitle: "Barra de iluminação assimétrica com controle wireless",
    description:
      "Óptica assimétrica livre de reflexos na tela, CRI Ra>97 para fidelidade de cores, ajuste contínuo de temperatura (2700K–6500K) e puck controlador em vidro fosco.",
    priceCents: 54900,
    category: "Setup & Luz",
    imageUrl: "/products/halo-light.svg",
    badge: null,
    specs: ["CRI Ra > 97", "2700K a 6500K", "Puck wireless em alumínio", "Óptica antirreflexo"],
    stock: 29,
    active: true,
  },
  {
    slug: "lyra-synth-dac-amp",
    name: "Lyra Glass DAC/Amp",
    subtitle: "Conversor desktop balanceado com display OLED translúcido",
    description:
      "Arquitetura dual-mono ESS Sabre com saídas balanceadas 4.4mm Pentaconn e 6.35mm, pré-amplificador classe A e painel superior em vidro temperado.",
    priceCents: 219000,
    category: "Áudio",
    imageUrl: "/products/glass-dac.svg",
    badge: "Audiófilo",
    specs: ["Dual ESS ES9039Q2M", "Saída 4.4mm Balanceada", "3.200mW @ 32Ω", "PCM 768kHz / DSD512"],
    stock: 9,
    active: true,
  },
  {
    slug: "lyra-nomad-mag-charger",
    name: "Lyra Nomad Qi2 Stand",
    subtitle: "Base magnética 3-em-1 dobrável em titânio e vidro",
    description:
      "Carregamento rápido Qi2 de 15W para smartphone, módulo retrátil para relógio e base dedicada para fones em um bloco compacto de viagem.",
    priceCents: 47900,
    category: "Setup & Luz",
    imageUrl: "/products/nomad-qi2.svg",
    badge: "Compacto",
    specs: ["Certificação Qi2 15W", "Dobrável em titânio", "Cabo USB-C trançado 1.5m", "Proteção térmica"],
    stock: 21,
    active: true,
  },
] as const;

export async function seedDatabase(
  db: Database,
  options: { includeDemoAccounts?: boolean } = {},
) {
  const categoryMap = new Map<string, string>();
  for (const cat of INITIAL_CATEGORIES) {
    const record = await db.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        sortOrder: cat.sortOrder,
        active: cat.active,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        sortOrder: cat.sortOrder,
        active: cat.active,
      },
    });
    categoryMap.set(cat.name, record.id);
  }

  for (const product of INITIAL_PRODUCTS) {
    const categoryId = categoryMap.get(product.category);
    if (!categoryId) {
      throw new Error(`Categoria "${product.category}" não encontrada no seed.`);
    }
    await db.product.upsert({
      where: { slug: product.slug },
      update: {
        name: product.name,
        subtitle: product.subtitle,
        description: product.description,
        priceCents: product.priceCents,
        categoryId,
        imageUrl: product.imageUrl,
        badge: product.badge,
        specs: [...product.specs],
        active: product.active,
        requiresShipping: true,
      },
      create: {
        slug: product.slug,
        name: product.name,
        subtitle: product.subtitle,
        description: product.description,
        priceCents: product.priceCents,
        categoryId,
        imageUrl: product.imageUrl,
        badge: product.badge,
        specs: [...product.specs],
        stock: product.stock,
        active: product.active,
        requiresShipping: true,
      },
    });
  }

  if (!options.includeDemoAccounts) return;

  const adminEmail = "admin@lyra.store";
  const existingAdmin = await db.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const adminId = "user_lyra_admin";
    await db.user.create({
      data: {
        id: adminId,
        name: "Administrador Lyra",
        email: adminEmail,
        emailVerified: true,
        role: "ADMIN",
        accounts: {
          create: {
            id: "acc_lyra_admin",
            accountId: adminId,
            providerId: "credential",
            password: hashCredentialPassword("Admin@12345"),
          },
        },
      },
    });
  } else if (existingAdmin.role !== "ADMIN") {
    await db.user.update({
      where: { id: existingAdmin.id },
      data: { role: "ADMIN" },
    });
  }

  const customerEmail = "cliente@lyra.store";
  const existingCustomer = await db.user.findUnique({ where: { email: customerEmail } });
  if (!existingCustomer) {
    const customerId = "user_lyra_customer";
    await db.user.create({
      data: {
        id: customerId,
        name: "Mariana Costa",
        email: customerEmail,
        emailVerified: true,
        role: "CUSTOMER",
        accounts: {
          create: {
            id: "acc_lyra_customer",
            accountId: customerId,
            providerId: "credential",
            password: hashCredentialPassword("Cliente@12345"),
          },
        },
      },
    });
  }
}

async function runCli() {
  const databaseUrl =
    process.env.DATABASE_URL ?? "postgresql://postgres:password@localhost:5432/fullstack_app";
  const db = createPrismaClient({ DATABASE_URL: databaseUrl });

  try {
    const includeDemoAccounts = process.env.ENABLE_DEMO_ACCOUNTS === "true";
    await seedDatabase(db, { includeDemoAccounts });
    console.log(`Seed da Lyra Store concluído (7 produtos físicos${includeDemoAccounts ? " e contas de demonstração" : ""}).`);
  } finally {
    await db.$disconnect();
  }
}

const isExecutedDirectly =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith("seed.ts");

if (isExecutedDirectly) {
  runCli().catch((error) => {
    console.error("Erro ao executar seed:", error);
    process.exit(1);
  });
}
