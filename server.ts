import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import { serviceRequests, storeSettings, users, vehicles } from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { hashPassword, signSessionToken, verifyPassword } from './src/lib/auth-crypto.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  getStorageProviderLabel,
  isR2Configured,
  LOCAL_UPLOAD_DIR,
  storeImageBuffer,
} from './src/lib/storage.ts';
import { requireAuth, requireRole, type AuthRequest } from './src/middleware/auth.ts';
import type {
  ServiceRequestStatus,
  UserRole,
  VehicleAvailability,
  VehicleRecord,
  VehicleSpec,
} from './src/types.ts';

const OWNER_ALLOWED_GOOGLE_EMAIL = 'automecanicakaen@gmail.com';
const VALID_AVAILABILITIES = new Set<VehicleAvailability>([
  'disponivel',
  'sob_encomenda',
  'indisponivel',
]);
const VALID_REQUEST_STATUSES = new Set<ServiceRequestStatus>([
  'novo',
  'em_contato',
  'agendado',
  'concluido',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

function serializeVehicle(row: typeof vehicles.$inferSelect): VehicleRecord {
  let images: string[] = [];
  let specs: VehicleSpec[] = [];
  try {
    const parsedImages = JSON.parse(row.imagesJson);
    if (Array.isArray(parsedImages)) {
      images = parsedImages.filter((item): item is string => typeof item === 'string');
    }
  } catch {
    images = [];
  }
  try {
    const parsedSpecs = JSON.parse(row.specsJson);
    if (Array.isArray(parsedSpecs)) {
      specs = parsedSpecs.filter(
        (item): item is VehicleSpec =>
          Boolean(item) && typeof item.label === 'string' && typeof item.value === 'string',
      );
    }
  } catch {
    specs = [];
  }

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    model: row.model,
    category: row.category,
    description: row.description,
    autonomy: row.autonomy,
    topSpeed: row.topSpeed,
    chargeTime: row.chargeTime,
    powerSpec: row.powerSpec,
    priceCents: row.priceCents ?? null,
    availability: (VALID_AVAILABILITIES.has(row.availability as VehicleAvailability)
      ? row.availability
      : 'disponivel') as VehicleAvailability,
    featured: row.featured,
    active: row.active,
    images,
    specs,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function cleanText(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidImageUrl(url: string): boolean {
  if (!url) return true;
  return (
    url.startsWith('/src/assets/images/') ||
    url.startsWith('/api/media/') ||
    url.startsWith('https://') ||
    url.startsWith('http://')
  );
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // ============================================================================
  // MEDIA SERVING (Local protected fallback + R2 proxy when public URL not set)
  // ============================================================================
  app.get('/api/media/:filename', async (req, res) => {
    const rawName = req.params.filename;
    if (!rawName || !/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).json({ error: 'Nome de arquivo inválido.' });
      return;
    }

    if (isR2Configured()) {
      try {
        const accountId = process.env['R2_ACCOUNT_ID']!.trim();
        const s3 = new S3Client({
          region: 'auto',
          endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
          credentials: {
            accessKeyId: process.env['R2_ACCESS_KEY_ID']!.trim(),
            secretAccessKey: process.env['R2_SECRET_ACCESS_KEY']!.trim(),
          },
        });
        const obj = await s3.send(
          new GetObjectCommand({
            Bucket: process.env['R2_BUCKET_NAME']!.trim(),
            Key: rawName,
          }),
        );
        if (obj.ContentType) {
          res.setHeader('Content-Type', obj.ContentType);
        }
        res.setHeader('Cache-Control', 'public, max-age=86400');
        const bytes = await obj.Body?.transformToByteArray();
        if (!bytes) {
          res.status(404).end();
          return;
        }
        res.send(Buffer.from(bytes));
        return;
      } catch (err) {
        console.error('Erro ao buscar mídia no R2:', err);
        res.status(404).json({ error: 'Arquivo não encontrado.' });
        return;
      }
    }

    const resolvedPath = path.resolve(LOCAL_UPLOAD_DIR, rawName);
    if (!resolvedPath.startsWith(LOCAL_UPLOAD_DIR + path.sep)) {
      res.status(403).json({ error: 'Acesso negado.' });
      return;
    }
    try {
      await fs.access(resolvedPath);
      res.sendFile(resolvedPath);
    } catch {
      res.status(404).json({ error: 'Arquivo não encontrado.' });
    }
  });

  // ============================================================================
  // PUBLIC STOREFRONT API
  // ============================================================================
  app.get('/api/public/bootstrap', async (_req, res) => {
    try {
      await ensureSeeded();
      const [settings] = await db.select().from(storeSettings).limit(1);
      const featuredRows = await db
        .select()
        .from(vehicles)
        .where(and(eq(vehicles.active, true), eq(vehicles.featured, true)))
        .orderBy(desc(vehicles.updatedAt))
        .limit(6);
      const [activeCountRow] = await db
        .select({ value: count() })
        .from(vehicles)
        .where(eq(vehicles.active, true));

      res.json({
        settings: settings
          ? {
              ...settings,
              updatedAt: settings.updatedAt.toISOString(),
            }
          : null,
        featuredVehicles: featuredRows.map(serializeVehicle),
        catalogCount: activeCountRow?.value ?? 0,
      });
    } catch (error) {
      console.error('Erro ao carregar bootstrap público:', error);
      res.status(500).json({ error: 'Não foi possível carregar os dados da loja.' });
    }
  });

  app.get('/api/public/vehicles', async (req, res) => {
    try {
      await ensureSeeded();
      const category = cleanText(req.query['category'], 60);
      const availability = cleanText(req.query['availability'], 30);
      const search = cleanText(req.query['search'], 100);

      const conditions = [eq(vehicles.active, true)];
      if (category && category !== 'Todas') {
        conditions.push(eq(vehicles.category, category));
      }
      if (availability && VALID_AVAILABILITIES.has(availability as VehicleAvailability)) {
        conditions.push(eq(vehicles.availability, availability));
      }
      if (search) {
        const pattern = `%${search}%`;
        conditions.push(
          or(
            ilike(vehicles.name, pattern),
            ilike(vehicles.brand, pattern),
            ilike(vehicles.model, pattern),
            ilike(vehicles.category, pattern),
          )!,
        );
      }

      const rows = await db
        .select()
        .from(vehicles)
        .where(and(...conditions))
        .orderBy(desc(vehicles.featured), desc(vehicles.updatedAt));

      res.json({ vehicles: rows.map(serializeVehicle) });
    } catch (error) {
      console.error('Erro ao listar catálogo público:', error);
      res.status(500).json({ error: 'Não foi possível carregar o catálogo de veículos.' });
    }
  });

  app.get('/api/public/vehicles/:slug', async (req, res) => {
    try {
      await ensureSeeded();
      const slug = cleanText(req.params.slug, 100);
      const [row] = await db
        .select()
        .from(vehicles)
        .where(and(eq(vehicles.slug, slug), eq(vehicles.active, true)))
        .limit(1);

      if (!row) {
        res.status(404).json({ error: 'Veículo não encontrado.' });
        return;
      }

      res.json({ vehicle: serializeVehicle(row) });
    } catch (error) {
      console.error('Erro ao buscar veículo:', error);
      res.status(500).json({ error: 'Não foi possível carregar os detalhes do veículo.' });
    }
  });

  app.post('/api/public/service-requests', async (req, res) => {
    try {
      await ensureSeeded();
      const customerName = cleanText(req.body?.customerName, 120);
      const whatsapp = cleanText(req.body?.whatsapp, 40);
      const vehicleModel = cleanText(req.body?.vehicleModel, 120);
      const serviceType = cleanText(req.body?.serviceType, 80) || 'Assistência Técnica';
      const problemDescription = cleanText(req.body?.problemDescription, 1200);
      const preferredDate = cleanText(req.body?.preferredDate, 40);

      if (customerName.length < 2) {
        res.status(400).json({ error: 'Informe seu nome completo.' });
        return;
      }
      if (whatsapp.replace(/\D/g, '').length < 8) {
        res.status(400).json({ error: 'Informe um número de WhatsApp ou telefone válido.' });
        return;
      }
      if (vehicleModel.length < 2) {
        res.status(400).json({ error: 'Informe o modelo ou tipo do veículo elétrico.' });
        return;
      }
      if (problemDescription.length < 5) {
        res.status(400).json({ error: 'Descreva brevemente o serviço ou problema desejado.' });
        return;
      }

      const [created] = await db
        .insert(serviceRequests)
        .values({
          customerName,
          whatsapp,
          vehicleModel,
          serviceType,
          problemDescription,
          preferredDate,
          status: 'novo',
          internalNotes: '',
        })
        .returning();

      res.status(201).json({
        request: {
          ...created,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('Erro ao registrar solicitação de atendimento:', error);
      res.status(500).json({ error: 'Erro ao enviar solicitação. Tente novamente.' });
    }
  });

  // ============================================================================
  // AUTHENTICATION API (Own email/password + First-run owner claim + Firebase)
  // ============================================================================
  app.get('/api/auth/status', async (_req, res) => {
    try {
      await ensureSeeded();
      const [ownerRow] = await db
        .select({ id: users.id, passwordHash: users.passwordHash })
        .from(users)
        .where(eq(users.role, 'owner'))
        .limit(1);

      res.json({
        ownerConfigured: Boolean(ownerRow && ownerRow.passwordHash),
      });
    } catch (error) {
      console.error('Erro ao verificar status de autenticação:', error);
      res.status(500).json({ error: 'Erro ao verificar configuração de acesso.' });
    }
  });

  app.post('/api/auth/bootstrap-owner', async (req, res) => {
    try {
      await ensureSeeded();
      const [existingOwner] = await db
        .select({ id: users.id, passwordHash: users.passwordHash })
        .from(users)
        .where(eq(users.role, 'owner'))
        .limit(1);

      if (existingOwner && existingOwner.passwordHash) {
        res.status(403).json({
          error: 'O acesso inicial do dono já foi configurado. Use a tela de login.',
        });
        return;
      }

      const name = cleanText(req.body?.name, 100);
      const email = cleanText(req.body?.email, 160).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (name.length < 2) {
        res.status(400).json({ error: 'Informe o nome do responsável.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Informe um e-mail válido.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'A senha deve ter pelo menos 8 caracteres.' });
        return;
      }

      const passwordHash = hashPassword(password);
      const [ownerUser] = await db
        .insert(users)
        .values({
          email,
          name,
          passwordHash,
          role: 'owner',
          active: true,
        })
        .onConflictDoUpdate({
          target: users.email,
          set: {
            name,
            passwordHash,
            role: 'owner',
            active: true,
            updatedAt: new Date(),
          },
        })
        .returning();

      const token = signSessionToken({
        userId: ownerUser.id,
        email: ownerUser.email,
        role: 'owner',
      });

      res.status(201).json({
        token,
        user: {
          id: ownerUser.id,
          email: ownerUser.email,
          name: ownerUser.name,
          role: ownerUser.role as UserRole,
        },
      });
    } catch (error) {
      console.error('Erro ao configurar dono inicial:', error);
      res.status(500).json({ error: 'Não foi possível criar o acesso inicial do dono.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      await ensureSeeded();
      const email = cleanText(req.body?.email, 160).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'Informe e-mail e senha.' });
        return;
      }

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (!user || !user.active || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({ error: 'E-mail ou senha inválidos.' });
        return;
      }

      const token = signSessionToken({
        userId: user.id,
        email: user.email,
        role: user.role as UserRole,
      });

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role as UserRole,
        },
      });
    } catch (error) {
      console.error('Erro no login:', error);
      res.status(500).json({ error: 'Erro interno ao autenticar.' });
    }
  });

  app.post('/api/auth/firebase', async (req, res) => {
    try {
      await ensureSeeded();
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Token Google ausente.' });
        return;
      }
      const idToken = authHeader.slice('Bearer '.length).trim();
      const decoded = await adminAuth.verifyIdToken(idToken);
      const email = (decoded.email ?? '').trim().toLowerCase();
      if (!email) {
        res.status(401).json({ error: 'Conta Google sem e-mail.' });
        return;
      }

      const [existing] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (existing) {
        if (!existing.active) {
          res.status(403).json({ error: 'Usuário desativado.' });
          return;
        }
        const [updated] = await db
          .update(users)
          .set({ uid: decoded.uid, updatedAt: new Date() })
          .where(eq(users.id, existing.id))
          .returning();

        const sessionToken = signSessionToken({
          userId: updated.id,
          email: updated.email,
          role: updated.role as UserRole,
        });

        res.json({
          token: sessionToken,
          user: {
            id: updated.id,
            email: updated.email,
            name: updated.name,
            role: updated.role as UserRole,
          },
        });
        return;
      }

      if (email === OWNER_ALLOWED_GOOGLE_EMAIL) {
        const [createdOwner] = await db
          .insert(users)
          .values({
            uid: decoded.uid,
            email,
            name: decoded.name || 'Proprietário REGIS MOBI',
            role: 'owner',
            active: true,
          })
          .returning();

        const sessionToken = signSessionToken({
          userId: createdOwner.id,
          email: createdOwner.email,
          role: 'owner',
        });

        res.json({
          token: sessionToken,
          user: {
            id: createdOwner.id,
            email: createdOwner.email,
            name: createdOwner.name,
            role: createdOwner.role as UserRole,
          },
        });
        return;
      }

      res.status(403).json({
        error: 'Este e-mail Google não está autorizado na equipe REGIS MOBI.',
      });
    } catch (error) {
      console.error('Erro na autenticação Google:', error);
      res.status(401).json({ error: 'Falha ao validar login Google.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.authUser });
  });

  // ============================================================================
  // PROTECTED ADMIN API (Role-checked on server)
  // ============================================================================
  const staffRoles: UserRole[] = ['owner', 'seller', 'technician', 'finance'];

  app.get('/api/admin/overview', requireAuth, requireRole(staffRoles), async (_req, res) => {
    try {
      await ensureSeeded();
      const [totalVehicles] = await db.select({ value: count() }).from(vehicles);
      const [activeVehicles] = await db
        .select({ value: count() })
        .from(vehicles)
        .where(eq(vehicles.active, true));
      const [pendingRequests] = await db
        .select({ value: count() })
        .from(serviceRequests)
        .where(eq(serviceRequests.status, 'novo'));
      const [totalRequests] = await db.select({ value: count() }).from(serviceRequests);
      const [settings] = await db.select().from(storeSettings).limit(1);

      res.json({
        metrics: {
          totalVehicles: totalVehicles?.value ?? 0,
          activeVehicles: activeVehicles?.value ?? 0,
          pendingRequests: pendingRequests?.value ?? 0,
          totalRequests: totalRequests?.value ?? 0,
          storageProvider: getStorageProviderLabel(),
        },
        settings: settings
          ? { ...settings, updatedAt: settings.updatedAt.toISOString() }
          : null,
      });
    } catch (error) {
      console.error('Erro no overview administrativo:', error);
      res.status(500).json({ error: 'Não foi possível carregar os indicadores.' });
    }
  });

  app.get('/api/admin/settings', requireAuth, requireRole(staffRoles), async (_req, res) => {
    try {
      await ensureSeeded();
      const [settings] = await db.select().from(storeSettings).limit(1);
      res.json({
        settings: settings ? { ...settings, updatedAt: settings.updatedAt.toISOString() } : null,
        storageProvider: getStorageProviderLabel(),
      });
    } catch (error) {
      console.error('Erro ao ler configurações:', error);
      res.status(500).json({ error: 'Erro ao carregar configurações da loja.' });
    }
  });

  app.put('/api/admin/settings', requireAuth, requireRole(['owner']), async (req, res) => {
    try {
      await ensureSeeded();
      const [existing] = await db.select().from(storeSettings).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Configuração não encontrada.' });
        return;
      }

      const brandName = cleanText(req.body?.brandName, 100) || existing.brandName;
      const slogan = cleanText(req.body?.slogan, 180) || existing.slogan;
      const address = cleanText(req.body?.address, 250);
      const city = cleanText(req.body?.city, 100) || existing.city;
      const whatsappNumber = cleanText(req.body?.whatsappNumber, 40);
      const contactEmail = cleanText(req.body?.contactEmail, 160);
      const instagramHandle = cleanText(req.body?.instagramHandle, 80) || '@regis.mobi';
      const businessHours = cleanText(req.body?.businessHours, 200) || existing.businessHours;
      const logoUrl = cleanText(req.body?.logoUrl, 400);

      if (address.length < 5) {
        res.status(400).json({ error: 'O endereço da loja não pode ficar vazio.' });
        return;
      }
      if (!isValidImageUrl(logoUrl)) {
        res.status(400).json({ error: 'URL do logotipo inválida.' });
        return;
      }

      const [updated] = await db
        .update(storeSettings)
        .set({
          brandName,
          slogan,
          address,
          city,
          whatsappNumber,
          contactEmail,
          instagramHandle,
          businessHours,
          logoUrl,
          updatedAt: new Date(),
        })
        .where(eq(storeSettings.id, existing.id))
        .returning();

      res.json({
        settings: { ...updated, updatedAt: updated.updatedAt.toISOString() },
      });
    } catch (error) {
      console.error('Erro ao atualizar configurações:', error);
      res.status(500).json({ error: 'Não foi possível salvar as configurações.' });
    }
  });

  app.post(
    '/api/admin/upload',
    requireAuth,
    requireRole(['owner', 'seller']),
    upload.single('file'),
    async (req, res) => {
      try {
        if (!req.file) {
          res.status(400).json({ error: 'Nenhum arquivo enviado.' });
          return;
        }
        const folder = req.body?.folder === 'branding' ? 'branding' : 'vehicles';
        const stored = await storeImageBuffer(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype,
          folder,
        );
        res.status(201).json(stored);
      } catch (error) {
        console.error('Erro no upload de imagem:', error);
        const msg = error instanceof Error ? error.message : 'Erro ao salvar imagem.';
        res.status(400).json({ error: msg });
      }
    },
  );

  app.get('/api/admin/vehicles', requireAuth, requireRole(staffRoles), async (_req, res) => {
    try {
      await ensureSeeded();
      const rows = await db.select().from(vehicles).orderBy(desc(vehicles.updatedAt));
      res.json({ vehicles: rows.map(serializeVehicle) });
    } catch (error) {
      console.error('Erro ao listar veículos no painel:', error);
      res.status(500).json({ error: 'Erro ao carregar veículos.' });
    }
  });

  app.post('/api/admin/vehicles', requireAuth, requireRole(['owner', 'seller']), async (req, res) => {
    try {
      const name = cleanText(req.body?.name, 120);
      const brand = cleanText(req.body?.brand, 80);
      const model = cleanText(req.body?.model, 80);
      const category = cleanText(req.body?.category, 60);
      const description = cleanText(req.body?.description, 2000);
      const autonomy = cleanText(req.body?.autonomy, 80);
      const topSpeed = cleanText(req.body?.topSpeed, 80);
      const chargeTime = cleanText(req.body?.chargeTime, 80);
      const powerSpec = cleanText(req.body?.powerSpec, 120);
      const availability = cleanText(req.body?.availability, 30) as VehicleAvailability;
      const featured = Boolean(req.body?.featured);
      const active = req.body?.active !== false;

      if (name.length < 2 || brand.length < 2 || model.length < 1 || category.length < 2) {
        res.status(400).json({ error: 'Preencha nome, marca, modelo e categoria.' });
        return;
      }

      const rawPrice = req.body?.priceCents;
      const priceCents =
        typeof rawPrice === 'number' && Number.isFinite(rawPrice) && rawPrice > 0
          ? Math.round(rawPrice)
          : null;

      const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
      const images = rawImages
        .filter((item: unknown): item is string => typeof item === 'string' && isValidImageUrl(item))
        .slice(0, 8);

      const rawSpecs = Array.isArray(req.body?.specs) ? req.body.specs : [];
      const specs = rawSpecs
        .filter(
          (item: unknown): item is VehicleSpec =>
            Boolean(item) &&
            typeof (item as VehicleSpec).label === 'string' &&
            typeof (item as VehicleSpec).value === 'string' &&
            (item as VehicleSpec).label.trim().length > 0 &&
            (item as VehicleSpec).value.trim().length > 0,
        )
        .slice(0, 20);

      const baseSlug = slugify(name) || `veiculo-${Date.now()}`;
      const [existingSlug] = await db
        .select({ id: vehicles.id })
        .from(vehicles)
        .where(eq(vehicles.slug, baseSlug))
        .limit(1);
      const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

      const [created] = await db
        .insert(vehicles)
        .values({
          slug,
          name,
          brand,
          model,
          category,
          description: description || 'Consulte nossa equipe para detalhes completos.',
          autonomy,
          topSpeed,
          chargeTime,
          powerSpec,
          priceCents,
          availability: VALID_AVAILABILITIES.has(availability) ? availability : 'disponivel',
          featured,
          active,
          imagesJson: JSON.stringify(images),
          specsJson: JSON.stringify(specs),
        })
        .returning();

      res.status(201).json({ vehicle: serializeVehicle(created) });
    } catch (error) {
      console.error('Erro ao criar veículo:', error);
      res.status(500).json({ error: 'Não foi possível cadastrar o veículo.' });
    }
  });

  app.put('/api/admin/vehicles/:id', requireAuth, requireRole(['owner', 'seller']), async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID inválido.' });
        return;
      }

      const [existing] = await db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Veículo não encontrado.' });
        return;
      }

      const name = cleanText(req.body?.name, 120) || existing.name;
      const brand = cleanText(req.body?.brand, 80) || existing.brand;
      const model = cleanText(req.body?.model, 80) || existing.model;
      const category = cleanText(req.body?.category, 60) || existing.category;
      const description = cleanText(req.body?.description, 2000);
      const autonomy = cleanText(req.body?.autonomy, 80);
      const topSpeed = cleanText(req.body?.topSpeed, 80);
      const chargeTime = cleanText(req.body?.chargeTime, 80);
      const powerSpec = cleanText(req.body?.powerSpec, 120);
      const availability = cleanText(req.body?.availability, 30) as VehicleAvailability;
      const featured = Boolean(req.body?.featured);
      const active = req.body?.active !== false;

      const rawPrice = req.body?.priceCents;
      const priceCents =
        typeof rawPrice === 'number' && Number.isFinite(rawPrice) && rawPrice > 0
          ? Math.round(rawPrice)
          : null;

      const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
      const images = rawImages
        .filter((item: unknown): item is string => typeof item === 'string' && isValidImageUrl(item))
        .slice(0, 8);

      const rawSpecs = Array.isArray(req.body?.specs) ? req.body.specs : [];
      const specs = rawSpecs
        .filter(
          (item: unknown): item is VehicleSpec =>
            Boolean(item) &&
            typeof (item as VehicleSpec).label === 'string' &&
            typeof (item as VehicleSpec).value === 'string' &&
            (item as VehicleSpec).label.trim().length > 0 &&
            (item as VehicleSpec).value.trim().length > 0,
        )
        .slice(0, 20);

      const [updated] = await db
        .update(vehicles)
        .set({
          name,
          brand,
          model,
          category,
          description: description || existing.description,
          autonomy,
          topSpeed,
          chargeTime,
          powerSpec,
          priceCents,
          availability: VALID_AVAILABILITIES.has(availability) ? availability : existing.availability,
          featured,
          active,
          imagesJson: JSON.stringify(images),
          specsJson: JSON.stringify(specs),
          updatedAt: new Date(),
        })
        .where(eq(vehicles.id, id))
        .returning();

      res.json({ vehicle: serializeVehicle(updated) });
    } catch (error) {
      console.error('Erro ao atualizar veículo:', error);
      res.status(500).json({ error: 'Não foi possível salvar as alterações do veículo.' });
    }
  });

  app.delete('/api/admin/vehicles/:id', requireAuth, requireRole(['owner']), async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID inválido.' });
        return;
      }

      const [deleted] = await db.delete(vehicles).where(eq(vehicles.id, id)).returning();
      if (!deleted) {
        res.status(404).json({ error: 'Veículo não encontrado.' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Erro ao excluir veículo:', error);
      res.status(500).json({ error: 'Não foi possível excluir o veículo.' });
    }
  });

  app.get('/api/admin/service-requests', requireAuth, requireRole(staffRoles), async (_req, res) => {
    try {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(serviceRequests)
        .orderBy(desc(serviceRequests.createdAt));

      res.json({
        requests: rows.map((r) => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
          updatedAt: r.updatedAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('Erro ao listar solicitações:', error);
      res.status(500).json({ error: 'Erro ao carregar agendamentos do site.' });
    }
  });

  app.patch(
    '/api/admin/service-requests/:id',
    requireAuth,
    requireRole(['owner', 'seller', 'technician']),
    async (req, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          res.status(400).json({ error: 'ID inválido.' });
          return;
        }

        const status = cleanText(req.body?.status, 30) as ServiceRequestStatus;
        const internalNotes = cleanText(req.body?.internalNotes, 1000);

        if (!VALID_REQUEST_STATUSES.has(status)) {
          res.status(400).json({ error: 'Status inválido.' });
          return;
        }

        const [updated] = await db
          .update(serviceRequests)
          .set({
            status,
            internalNotes,
            updatedAt: new Date(),
          })
          .where(eq(serviceRequests.id, id))
          .returning();

        if (!updated) {
          res.status(404).json({ error: 'Solicitação não encontrada.' });
          return;
        }

        res.json({
          request: {
            ...updated,
            createdAt: updated.createdAt.toISOString(),
            updatedAt: updated.updatedAt.toISOString(),
          },
        });
      } catch (error) {
        console.error('Erro ao atualizar solicitação:', error);
        res.status(500).json({ error: 'Não foi possível atualizar o agendamento.' });
      }
    },
  );

  // ============================================================================
  // VITE / STATIC SERVING
  // ============================================================================
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env['PORT']) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`REGIS MOBI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Falha ao iniciar servidor:', err);
  process.exit(1);
});
