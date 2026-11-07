import {
  S3Client,
  PutObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import * as crypto from 'crypto';

dotenv.config();

const isDryRun = process.argv.includes('--dry-run');

interface AssetMapping {
  projectSlug: string;
  type: 'cover' | 'gallery';
  localPath: string;
  mimeType: string;
}

const PROJECT_COVERS: Record<string, string> = {
  yajoura: 'public/assets/Yajoura_AI.png',
  oliverar: 'public/assets/OliveRAR.png',
  'registration-agent': 'public/assets/RegistrationAgent.png',
  arsii: 'public/assets/ARSII.png',
  'jci-sakiet-ezzit': 'public/assets/JCI_AI.png',
  'cancer-classification': 'public/assets/Cancer.png',
  'fake-news': 'public/assets/FakeNews.png',
  'tech-news-agent': 'public/assets/TechNewsAgent.png',
  'pestgm-solar-dispatch': 'public/assets/PESTGM_Solar_Forecast.jpg',
};

const PROJECT_GALLERIES: Record<string, string[]> = {
  'cancer-classification': Array.from({ length: 10 }, (_, i) => {
    const num = String(i + 1).padStart(2, '0');
    return `public/assets/projects/CancerClassification/ProjetAFD_Final_(1)-${num}.png`;
  }),
  'fake-news': Array.from({ length: 21 }, (_, i) => {
    const num = String(i + 1).padStart(2, '0');
    return `public/assets/projects/FakeNewsCategory/fake_news_categorisation (2)-${num}.png`;
  }),
  'pestgm-solar-dispatch': ['public/assets/PESTGM_Grid_Dispatch.jpg'],
};

function getMime(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  return 'application/octet-stream';
}

async function runMigration() {
  console.log('\n======================================================');
  console.log(`   NEON OBJECT STORAGE MIGRATION — [${isDryRun ? 'DRY-RUN PREVIEW' : 'LIVE EXECUTION'}]`);
  console.log('======================================================\n');

  const endpoint = process.env.AWS_ENDPOINT_URL_S3!;
  const region = process.env.AWS_REGION!;
  const publicBucket = process.env.S3_BUCKET_PUBLIC || 'portfolio-public';

  const prisma = new PrismaClient();
  const s3 = new S3Client({
    region,
    endpoint,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
    forcePathStyle: true,
  });

  const allProjects = await prisma.project.findMany();
  const projectMap = new Map(allProjects.map((p) => [p.slug, p]));

  const assetsToMigrate: AssetMapping[] = [];

  // 1. Collect Covers
  for (const [slug, relPath] of Object.entries(PROJECT_COVERS)) {
    const fullPath = path.resolve(process.cwd(), relPath);
    if (fs.existsSync(fullPath)) {
      assetsToMigrate.push({
        projectSlug: slug,
        type: 'cover',
        localPath: relPath,
        mimeType: getMime(relPath),
      });
    } else {
      console.warn(`⚠️ Warning: Cover file not found on disk: ${relPath}`);
    }
  }

  // 2. Collect Galleries
  for (const [slug, files] of Object.entries(PROJECT_GALLERIES)) {
    for (const relPath of files) {
      const fullPath = path.resolve(process.cwd(), relPath);
      if (fs.existsSync(fullPath)) {
        assetsToMigrate.push({
          projectSlug: slug,
          type: 'gallery',
          localPath: relPath,
          mimeType: getMime(relPath),
        });
      } else {
        console.warn(`⚠️ Warning: Gallery file not found on disk: ${relPath}`);
      }
    }
  }

  console.log(`Discovered ${assetsToMigrate.length} total project assets for migration.\n`);
  console.log('Plan summary:');
  console.log('-----------------------------------------------------------------------------------------------------');
  console.log('| Project Slug           | Type    | Size (KB) | Local File                                           |');
  console.log('-----------------------------------------------------------------------------------------------------');

  let totalBytes = 0;
  for (const asset of assetsToMigrate) {
    const fullPath = path.resolve(process.cwd(), asset.localPath);
    const stat = fs.statSync(fullPath);
    totalBytes += stat.size;
    const sizeKb = (stat.size / 1024).toFixed(1).padStart(7);
    const slugCol = asset.projectSlug.padEnd(22);
    const typeCol = asset.type.padEnd(7);
    console.log(`| ${slugCol} | ${typeCol} | ${sizeKb} | ${asset.localPath.padEnd(48)} |`);
  }
  console.log('-----------------------------------------------------------------------------------------------------');
  console.log(`Total payload size: ${(totalBytes / 1024 / 1024).toFixed(2)} MB\n`);

  if (isDryRun) {
    console.log('💡 DRY-RUN FINISHED:');
    console.log('   - 0 files were uploaded.');
    console.log('   - 0 database records were modified.');
    console.log('   - All source files validated.');
    console.log('   - Review this report. When ready, approve live migration.\n');
    await prisma.$disconnect();
    return;
  }

  // Live Execution (only runs if not dry-run)
  console.log('🚀 Executing Live Migration to Neon Object Storage...\n');
  let migratedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  for (let i = 0; i < assetsToMigrate.length; i++) {
    const asset = assetsToMigrate[i];
    const project = projectMap.get(asset.projectSlug);
    if (!project) {
      console.warn(`⚠️ Project not found in database: ${asset.projectSlug}, skipping.`);
      errorCount++;
      continue;
    }

    const fullPath = path.resolve(process.cwd(), asset.localPath);
    const fileBuffer = fs.readFileSync(fullPath);
    const ext = path.extname(asset.localPath).toLowerCase();
    const baseName = path.basename(asset.localPath, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const storageKey = `projects/${project.id}/${asset.type}/${baseName}${ext}`;
    const publicUrl = `${endpoint.replace(/\/+$/, '')}/${publicBucket}/${storageKey}`;

    try {
      // Check if already in S3
      let alreadyInS3 = false;
      try {
        await s3.send(new HeadObjectCommand({ Bucket: publicBucket, Key: storageKey }));
        alreadyInS3 = true;
      } catch {
        alreadyInS3 = false;
      }

      if (!alreadyInS3) {
        await s3.send(
          new PutObjectCommand({
            Bucket: publicBucket,
            Key: storageKey,
            Body: fileBuffer,
            ContentType: asset.mimeType,
            CacheControl: 'public, max-age=31536000, immutable',
          }),
        );
      }

      // Upsert MediaAsset in PostgreSQL
      const mediaAsset = await prisma.mediaAsset.upsert({
        where: { storageKey: publicUrl },
        update: {
          originalName: path.basename(asset.localPath),
          mimeType: asset.mimeType,
          size: BigInt(fileBuffer.length),
        },
        create: {
          originalName: path.basename(asset.localPath),
          storageKey: publicUrl,
          bucketName: publicBucket,
          mimeType: asset.mimeType,
          size: BigInt(fileBuffer.length),
          projectId: project.id,
          orderIndex: i,
        },
      });

      // Update project cover if type === 'cover'
      if (asset.type === 'cover') {
        await prisma.project.update({
          where: { id: project.id },
          data: { coverImageId: mediaAsset.id },
        });
      }

      migratedCount++;
      console.log(`[${i + 1}/${assetsToMigrate.length}] ✅ Migrated ${asset.localPath} -> ${storageKey}`);
    } catch (err: any) {
      errorCount++;
      console.error(`[${i + 1}/${assetsToMigrate.length}] ❌ Failed ${asset.localPath}: ${err.message}`);
    }
  }

  console.log('\n======================================================');
  console.log(`   MIGRATION COMPLETED: ${migratedCount} succeeded, ${skippedCount} skipped, ${errorCount} failed`);
  console.log('======================================================\n');

  await prisma.$disconnect();
}

runMigration().catch((e) => {
  console.error('Fatal migration error:', e);
  process.exit(1);
});

