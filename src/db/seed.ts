import { count } from 'drizzle-orm';
import { db, getActiveNeonUrl, pool } from './index.ts';
import { storeSettings, vehicles } from './schema.ts';

let seedPromise: Promise<void> | null = null;

async function ensureNeonTablesIfNeeded(): Promise<void> {
  if (!getActiveNeonUrl()) return;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "users" (
      "id" serial PRIMARY KEY NOT NULL,
      "uid" text UNIQUE,
      "email" text NOT NULL UNIQUE,
      "name" text NOT NULL,
      "password_hash" text,
      "role" text DEFAULT 'customer' NOT NULL,
      "active" boolean DEFAULT true NOT NULL,
      "created_at" timestamp DEFAULT now() NOT NULL,
      "updated_at" timestamp DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "store_settings" (
      "id" serial PRIMARY KEY NOT NULL,
      "brand_name" text NOT NULL,
      "slogan" text NOT NULL,
      "address" text NOT NULL,
      "city" text NOT NULL,
      "whatsapp_number" text DEFAULT '' NOT NULL,
      "contact_email" text DEFAULT '' NOT NULL,
      "instagram_handle" text DEFAULT '@regis.mobi' NOT NULL,
      "business_hours" text DEFAULT 'Segunda a Sexta, 08h30 às 18h00 · Sábado, 09h00 às 13h00' NOT NULL,
      "logo_url" text DEFAULT '' NOT NULL,
      "updated_at" timestamp DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "vehicles" (
      "id" serial PRIMARY KEY NOT NULL,
      "slug" text NOT NULL UNIQUE,
      "name" text NOT NULL,
      "brand" text NOT NULL,
      "model" text NOT NULL,
      "category" text NOT NULL,
      "description" text NOT NULL,
      "autonomy" text DEFAULT '' NOT NULL,
      "top_speed" text DEFAULT '' NOT NULL,
      "charge_time" text DEFAULT '' NOT NULL,
      "power_spec" text DEFAULT '' NOT NULL,
      "price_cents" integer,
      "availability" text DEFAULT 'disponivel' NOT NULL,
      "featured" boolean DEFAULT false NOT NULL,
      "active" boolean DEFAULT true NOT NULL,
      "images_json" text DEFAULT '[]' NOT NULL,
      "specs_json" text DEFAULT '[]' NOT NULL,
      "created_at" timestamp DEFAULT now() NOT NULL,
      "updated_at" timestamp DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "service_requests" (
      "id" serial PRIMARY KEY NOT NULL,
      "customer_name" text NOT NULL,
      "whatsapp" text NOT NULL,
      "vehicle_model" text NOT NULL,
      "service_type" text NOT NULL,
      "problem_description" text NOT NULL,
      "preferred_date" text DEFAULT '' NOT NULL,
      "status" text DEFAULT 'novo' NOT NULL,
      "internal_notes" text DEFAULT '' NOT NULL,
      "created_at" timestamp DEFAULT now() NOT NULL,
      "updated_at" timestamp DEFAULT now() NOT NULL
    );
  `);
}

async function runSeed(): Promise<void> {
  await ensureNeonTablesIfNeeded();

  const settingsCount = await db.select({ value: count() }).from(storeSettings);
  if ((settingsCount[0]?.value ?? 0) === 0) {
    await db.insert(storeSettings).values({
      brandName: 'REGIS MOBI',
      slogan: 'Sua mobilidade, nossa especialidade!',
      address: 'Av. Pref. Jonas Banks Leite, 170 – Centro, Registro – SP',
      city: 'Registro – SP',
      whatsappNumber: '',
      contactEmail: '',
      instagramHandle: '@regis.mobi',
      businessHours: 'Segunda a Sexta, 08h30 às 18h00 · Sábado, 09h00 às 13h00',
      logoUrl: '',
    });
  }

  const vehiclesCount = await db.select({ value: count() }).from(vehicles);
  if ((vehiclesCount[0]?.value ?? 0) === 0) {
    await db.insert(vehicles).values([
      {
        slug: 'scooter-urbana-rm-1000',
        name: 'Scooter Urbana RM-1000',
        brand: 'Linha Urbana (Modelo de Exemplo)',
        model: 'RM-1000',
        category: 'Scooter Elétrica',
        description:
          'Modelo ilustrativo inicial para testes do catálogo. Edite ou substitua pelo painel administrativo com as especificações e preços reais da REGIS MOBI.',
        autonomy: '',
        topSpeed: '',
        chargeTime: '',
        powerSpec: 'Motor elétrico · Modelo configurável no painel',
        priceCents: null,
        availability: 'disponivel',
        featured: true,
        active: true,
        imagesJson: JSON.stringify(['/src/assets/images/vehicle_urban_scooter_1797451427423.jpg']),
        specsJson: JSON.stringify([
          { label: 'Categoria', value: 'Scooter Elétrica Urbana' },
          { label: 'Assistência', value: 'Suporte técnico e peças na REGIS MOBI' },
          { label: 'Personalização', value: 'Edite ficha técnica completa no painel' },
        ]),
      },
      {
        slug: 'autopropelido-trail-x1',
        name: 'Autopropelido Trail X1',
        brand: 'Linha Aventura (Modelo de Exemplo)',
        model: 'Trail X1',
        category: 'Autopropelido',
        description:
          'Modelo ilustrativo inicial com pneus largos e suspensão reforçada para trajetos urbanos em Registro e região. Dados reais editáveis no painel.',
        autonomy: '',
        topSpeed: '',
        chargeTime: '',
        powerSpec: 'Autopropelido · Configurável no painel',
        priceCents: null,
        availability: 'disponivel',
        featured: true,
        active: true,
        imagesJson: JSON.stringify([
          '/src/assets/images/vehicle_autopropelido_pro_1797451428722.jpg',
        ]),
        specsJson: JSON.stringify([
          { label: 'Categoria', value: 'Autopropelido Fat-Tire' },
          { label: 'Uso recomendado', value: 'Deslocamento diário urbano' },
          { label: 'Pós-venda', value: 'Manutenção preventiva e corretiva local' },
        ]),
      },
      {
        slug: 'triciclo-urbano-confort',
        name: 'Triciclo Urbano Confort',
        brand: 'Linha Conforto (Modelo de Exemplo)',
        model: 'Confort Trike',
        category: 'Triciclo Elétrico',
        description:
          'Modelo ilustrativo inicial com assento amplo e três rodas para estabilidade no dia a dia. Informações técnicas e valor podem ser ajustados pelo dono no painel.',
        autonomy: '',
        topSpeed: '',
        chargeTime: '',
        powerSpec: 'Triciclo elétrico · Configurável no painel',
        priceCents: null,
        availability: 'sob_encomenda',
        featured: true,
        active: true,
        imagesJson: JSON.stringify(['/src/assets/images/vehicle_cargo_trike_1797451427927.jpg']),
        specsJson: JSON.stringify([
          { label: 'Categoria', value: 'Triciclo Elétrico' },
          { label: 'Estabilidade', value: 'Estrutura de 3 rodas com cesto frontal' },
          { label: 'Disponibilidade', value: 'Sob consulta ou encomenda na loja' },
        ]),
      },
      {
        slug: 'bicicleta-eletrica-dobravel-city',
        name: 'Bike Elétrica Dobrável City',
        brand: 'Linha Compacta (Modelo de Exemplo)',
        model: 'City Fold',
        category: 'Bicicleta Elétrica',
        description:
          'Modelo ilustrativo inicial compacto e prático para deslocamentos curtos e médios. Substitua pelas bicicletas elétricas oficiais da loja quando desejar.',
        autonomy: '',
        topSpeed: '',
        chargeTime: '',
        powerSpec: 'Bicicleta elétrica · Configurável no painel',
        priceCents: null,
        availability: 'disponivel',
        featured: false,
        active: true,
        imagesJson: JSON.stringify(['/src/assets/images/vehicle_city_ebike_1797451429340.jpg']),
        specsJson: JSON.stringify([
          { label: 'Categoria', value: 'Bicicleta Elétrica' },
          { label: 'Estrutura', value: 'Quadro dobrável com bateria integrada' },
          { label: 'Revisão', value: 'Atendimento especializado em Registro – SP' },
        ]),
      },
    ]);
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}
