import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('customer'), // owner | seller | technician | finance | customer
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const storeSettings = pgTable('store_settings', {
  id: serial('id').primaryKey(),
  brandName: text('brand_name').notNull(),
  slogan: text('slogan').notNull(),
  address: text('address').notNull(),
  city: text('city').notNull(),
  whatsappNumber: text('whatsapp_number').notNull().default(''),
  contactEmail: text('contact_email').notNull().default(''),
  instagramHandle: text('instagram_handle').notNull().default('@regis.mobi'),
  businessHours: text('business_hours')
    .notNull()
    .default('Segunda a Sexta, 08h30 às 18h00 · Sábado, 09h00 às 13h00'),
  logoUrl: text('logo_url').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const vehicles = pgTable('vehicles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  brand: text('brand').notNull(),
  model: text('model').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  autonomy: text('autonomy').notNull().default(''),
  topSpeed: text('top_speed').notNull().default(''),
  chargeTime: text('charge_time').notNull().default(''),
  powerSpec: text('power_spec').notNull().default(''),
  priceCents: integer('price_cents'),
  availability: text('availability').notNull().default('disponivel'),
  featured: boolean('featured').notNull().default(false),
  active: boolean('active').notNull().default(true),
  imagesJson: text('images_json').notNull().default('[]'),
  specsJson: text('specs_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const serviceRequests = pgTable('service_requests', {
  id: serial('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  whatsapp: text('whatsapp').notNull(),
  vehicleModel: text('vehicle_model').notNull(),
  serviceType: text('service_type').notNull(),
  problemDescription: text('problem_description').notNull(),
  preferredDate: text('preferred_date').notNull().default(''),
  status: text('status').notNull().default('novo'),
  internalNotes: text('internal_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
