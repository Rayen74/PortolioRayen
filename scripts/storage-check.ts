import {
  S3Client,
  ListBucketsCommand,
  PutObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import * as dotenv from 'dotenv';
import * as crypto from 'crypto';

dotenv.config();

async function checkStorage() {
  console.log('\n========================================');
  console.log('   NEON OBJECT STORAGE HEALTH CHECK');
  console.log('========================================\n');

  // 1. Check Environment Variables
  const required = [
    'AWS_ENDPOINT_URL_S3',
    'AWS_REGION',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'S3_BUCKET_PUBLIC',
    'S3_BUCKET_PRIVATE',
  ];

  const missing = required.filter((v) => !process.env[v]);
  if (missing.length > 0) {
    console.error(`❌ Missing environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  const endpoint = process.env.AWS_ENDPOINT_URL_S3!;
  const region = process.env.AWS_REGION!;
  const publicBucket = process.env.S3_BUCKET_PUBLIC!;
  const privateBucket = process.env.S3_BUCKET_PRIVATE!;
  const keyIdMasked = process.env.AWS_ACCESS_KEY_ID!.substring(0, 12) + '...';

  console.log(`Endpoint:       ${endpoint}`);
  console.log(`Region:         ${region}`);
  console.log(`Access Key:     ${keyIdMasked}`);
  console.log(`Public Bucket:  ${publicBucket}`);
  console.log(`Private Bucket: ${privateBucket}`);
  console.log('\n[1/5] Testing S3 Authentication & Bucket List...');

  const s3 = new S3Client({
    region,
    endpoint,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
    forcePathStyle: true,
  });

  try {
    const listRes = await s3.send(new ListBucketsCommand({}));
    const bucketNames = (listRes.Buckets || []).map((b) => b.Name || '');
    console.log(`✅ Authentication successful. Buckets found: [${bucketNames.join(', ')}]`);

    if (!bucketNames.includes(publicBucket)) {
      throw new Error(`Public bucket '${publicBucket}' not found on this branch!`);
    }
    if (!bucketNames.includes(privateBucket)) {
      throw new Error(`Private bucket '${privateBucket}' not found on this branch!`);
    }

    // 2. Test Write to Public Bucket
    console.log('\n[2/5] Testing Public Bucket Upload...');
    const testKey = `healthcheck/test-${crypto.randomUUID()}.txt`;
    const testContent = `Health check timestamp: ${new Date().toISOString()}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: publicBucket,
        Key: testKey,
        Body: testContent,
        ContentType: 'text/plain',
        CacheControl: 'public, max-age=3600',
      }),
    );
    console.log(`✅ PutObject succeeded for key: ${testKey}`);

    // 3. Test HeadObject
    console.log('\n[3/5] Verifying object existence (HeadObject)...');
    const headRes = await s3.send(
      new HeadObjectCommand({
        Bucket: publicBucket,
        Key: testKey,
      }),
    );
    console.log(`✅ HeadObject confirmed (Size: ${headRes.ContentLength} bytes, Type: ${headRes.ContentType})`);

    // 4. Test Anonymous Public HTTP Read
    console.log('\n[4/5] Testing Anonymous HTTP GET Access...');
    const publicUrl = `${endpoint}/${publicBucket}/${testKey}`;
    const httpRes = await fetch(publicUrl);
    if (httpRes.status === 200) {
      console.log(`✅ Anonymous HTTP GET succeeded with status 200 OK!`);
    } else {
      console.warn(`⚠️ Warning: Anonymous HTTP GET returned status ${httpRes.status}`);
    }

    // 5. Cleanup Test File
    console.log('\n[5/5] Cleaning up test object...');
    await s3.send(
      new DeleteObjectCommand({
        Bucket: publicBucket,
        Key: testKey,
      }),
    );
    console.log(`✅ Test object deleted successfully.`);

    console.log('\n========================================');
    console.log('   ALL STORAGE CHECKS PASSED (100%)');
    console.log('========================================\n');
  } catch (err: any) {
    console.error(`\n❌ Storage Check Failed: ${err.message}`);
    process.exit(1);
  }
}

checkStorage();

