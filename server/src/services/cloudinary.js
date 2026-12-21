import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { serviceUnavailable } from '../utils/errors.js';

if (env.cloudinary.configured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

/**
 * Generate a signed payload for direct browser -> Cloudinary uploads.
 */
export function getSignedUploadParams({ folder = env.cloudinary.folder } = {}) {
  if (!env.cloudinary.configured) {
    return {
      mode: 'demo',
      folder,
      message: 'Set CLOUDINARY_* environment variables to enable signed uploads.',
    };
  }
  const timestamp = Math.round(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request({ timestamp, folder }, env.cloudinary.apiSecret);
  return {
    mode: 'live',
    timestamp,
    signature,
    folder,
    apiKey: env.cloudinary.apiKey,
    cloudName: env.cloudinary.cloudName,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/image/upload`,
  };
}

/**
 * Upload an image buffer from multer straight to Cloudinary.
 */
export function uploadImageBuffer(buffer, { folder = env.cloudinary.folder, publicId } = {}) {
  if (!env.cloudinary.configured) {
    throw serviceUnavailable('Cloudinary credentials are not configured on the server.');
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'image',
        transformation: [{ quality: 'auto:good', fetch_format: 'auto' }],
      },
      (err, result) => {
        if (err) return reject(err);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
        });
      }
    );
    stream.end(buffer);
  });
}

export async function deleteAsset(publicId) {
  if (!env.cloudinary.configured) {
    throw serviceUnavailable('Cloudinary credentials are not configured on the server.');
  }
  const result = await cloudinary.uploader.destroy(publicId);
  return { mode: 'live', result: result.result };
}

export const optimizedUrl = (publicId, width = 900) =>
  env.cloudinary.configured
    ? cloudinary.url(publicId, { width, crop: 'limit', quality: 'auto', fetch_format: 'auto', secure: true })
    : publicId;
