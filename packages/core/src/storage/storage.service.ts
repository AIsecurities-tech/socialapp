import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3Client = new S3Client({
  region: process.env.S3_REGION || "us-east-1",
  endpoint: process.env.S3_ENDPOINT || undefined,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY || "mock-access-key",
    secretAccessKey: process.env.S3_SECRET_KEY || "mock-secret-key",
  },
  forcePathStyle: true,
});

const BUCKET = process.env.S3_BUCKET || "ai-social-studio-media";

export class StorageService {
  static async upload(buffer: Buffer, key: string, contentType: string): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    });
    
    // In dev, if there are no real credentials, mock the upload
    if (!process.env.S3_ACCESS_KEY && !process.env.S3_ENDPOINT) {
      console.warn("S3_ACCESS_KEY missing. Mocking upload for", key);
      return `https://mock-storage.local/${key}`;
    }

    await s3Client.send(command);

    return `https://${BUCKET}.s3.${process.env.S3_REGION || "us-east-1"}.amazonaws.com/${key}`;
  }

  static async getPresignedUrl(key: string): Promise<string> {
    if (key.startsWith("http")) return key; // already absolute
    
    if (!process.env.S3_ACCESS_KEY && !process.env.S3_ENDPOINT) {
      return `https://mock-storage.local/${key}`;
    }

    const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
    return getSignedUrl(s3Client, command, { expiresIn: 3600 });
  }
}
