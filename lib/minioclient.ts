import { Client } from "minio";

export const minioClient = new Client({
  endPoint: process.env.MINIO_ENDPOINT || "cdn.webofen.com", // یا IP سرور
  port: parseInt(process.env.MINIO_PORT || "9001"),
  useSSL: process.env.MINIO_USE_SSL === "true", // اگر با HTTPS ست کردی
  accessKey: process.env.MINIO_ACCESS_KEY || "admin",
  secretKey: process.env.MINIO_SECRET_KEY || "Moji!(!(3821",
});