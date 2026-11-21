import { CompleteMultipartUploadCommandOutput, DeleteObjectCommand, DeleteObjectCommandOutput, DeleteObjectsCommand, DeleteObjectsCommandOutput, GetObjectCommand, GetObjectCommandOutput, ListObjectsV2Command, ListObjectsV2CommandOutput, ObjectCannedACL, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Progress, Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { APP_NAME, AWS_S3_ACCESS_KEY_ID, AWS_S3_ACCESS_KEY_SECRET, AWS_S3_PRE_SIGNED_URL_EXPIRES_IN, BUCKET_NAME, REGION } from '../../config';
import { randomUUID } from 'node:crypto';
import { FileType } from '../types';
import { BadRequestException } from '../exception';
export class CloudService {
    private readonly client: S3Client;
    constructor() {
        this.client = new S3Client({
            region: REGION,
            credentials: {
                accessKeyId: AWS_S3_ACCESS_KEY_ID,
                secretAccessKey: AWS_S3_ACCESS_KEY_SECRET,
            }
        });
    }
    async uploadAsset({
        Bucket = BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        file,
        path = "Public"
    }: { Bucket?: string, ACL?: ObjectCannedACL, file: FileType, path: string }): Promise<string> {
        const command = new PutObjectCommand({
            Bucket,
            Key: `${APP_NAME}/${path}/${randomUUID()}_${file.originalname}`,
            ACL,
            Body: file.buffer,
            ContentType: file.mimetype,
        })
        if (!command.input.Key) {
            throw new BadRequestException("Fail to upload this asset");
        }
        await this.client.send(command)
        return command.input.Key
    }
    async uploadLargeAsset({
        Bucket = BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        file,
        path = "Public",
        partSize = 5
    }: { Bucket?: string, ACL?: ObjectCannedACL, file: FileType, path: string, partSize?: number }): Promise<CompleteMultipartUploadCommandOutput> {
        const upload = new Upload({
            client: this.client,
            params: {
                Bucket,
                Key: `${APP_NAME}/${path}/${randomUUID()}_${file.originalname}`,
                ACL,
                Body: file.buffer,
            },
            partSize: Math.max(partSize * 1024 * 1024, 5 * 1024 * 1024)
        })
        upload.on("httpUploadProgress", (progress: Progress) => {
            console.log(`Upload is ${Math.round((progress.loaded as number) / (progress.total as number) * 100)}%`);
        })
        return await upload.done()
    }
    async uploadAssets({
        Bucket = BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        files,
        path = "Public"
    }: { Bucket?: string, ACL?: ObjectCannedACL, files: FileType[], path: string }): Promise<string[]> {
        const urls = await Promise.all(
            files.map((file) => this.uploadAsset({ Bucket, ACL, file, path }))
        )
        return urls.map((file) => { return file }) as string[]
    }
    async getAsset({
        Bucket = BUCKET_NAME,
        Key
    }: { Bucket?: string; Key: string }): Promise<GetObjectCommandOutput> {
        const command = new GetObjectCommand({
            Bucket,
            Key,
        })
        return await this.client.send(command)
    }
    async deleteAsset({
        Bucket = BUCKET_NAME,
        Key
    }: { Bucket?: string; Key: string }): Promise<DeleteObjectCommandOutput> {
        const command = new DeleteObjectCommand({
            Bucket,
            Key,
        })
        return await this.client.send(command)
    }
    async deleteAssets({
        Bucket = BUCKET_NAME,
        Keys
    }: { Bucket?: string; Keys: string[] }): Promise<DeleteObjectsCommandOutput> {
        const command = new DeleteObjectsCommand({
            Bucket,
            Delete: {
                Objects: Keys.map((key) => { return { Key: key } })
            }
        })
        return await this.client.send(command)
    }
    async listFilesDir({
        Bucket = BUCKET_NAME,
        prefix
    }: { Bucket?: string; prefix: string }): Promise<ListObjectsV2CommandOutput> {
        const command = new ListObjectsV2Command({
            Bucket,
            Prefix: `${APP_NAME}/${prefix}`
        })
        return await this.client.send(command)
    }
    async deleteFilesDir({
        Bucket = BUCKET_NAME,
        prefix
    }: { Bucket?: string; prefix: string }): Promise<DeleteObjectsCommandOutput> {
        const { Contents } = await this.listFilesDir({ Bucket, prefix })
        const Keys = Contents?.map(content => content.Key) as string[]
        return await this.deleteAssets({ Bucket, Keys })
    }
    async createUploadPreSignedAssetLink({
        Bucket = BUCKET_NAME,
        ContentType,
        path = "Public",
        originalname,
        expiresIn = AWS_S3_PRE_SIGNED_URL_EXPIRES_IN,
    }: { Bucket?: string, ContentType: string, path: string, originalname: string, expiresIn?: number }):
        Promise<{ url: string, Key: string }> {
        const command = new PutObjectCommand({
            Bucket,
            Key: `${APP_NAME}/${path}/${randomUUID()}_${originalname}`,
            ContentType,
        })
        if (!command.input.Key) {
            throw new BadRequestException("Fail to upload this asset");
        }
        const url = await getSignedUrl(this.client, command, { expiresIn })
        return { url, Key: command.input.Key }
    }
}
export const cloudService = new CloudService();

// export class CloudService {
//     private readonly client = cloudinary;
//     constructor() {
//         this.client.config({
//             cloud_name: CLOUD_NAME,
//             api_key: API_KEY,
//             api_secret: API_SECRET
//         });
//     }
//     async uploadAsset({ file, nameFolder = "users" }: { file: FileType; nameFolder?: string }) {
//         try {
//             return await this.client.uploader.upload(file.path, {
//                 folder: `${APP_NAME}/${nameFolder}`
//             })
//         } finally {
//             await unlink(file.path).catch(() => { })
//         }
//     }

//     async uploadAssets({ files, nameFolder = "users" }: { files: FileType[]; nameFolder?: string }) {
//         return Promise.all(
//             files.map(file => this.uploadAsset({ file, nameFolder }))
//         )
//     }

//     async deleteAsset(idImage: string) {
//         return await this.client.uploader.destroy(idImage)
//     }

//     async deleteAssets(images: IImage[]) {
//         return await this.client.api.delete_resources(images.map(image => image.idImage))
//     }

//     async uploadImage({ file, nameFolder = "users" }: { file: FileType; nameFolder?: string; }) {
//         const uploadedFile = await this.uploadAsset({
//             file,
//             nameFolder
//         });
//         return {
//             idImage: uploadedFile.public_id,
//             urlImage: uploadedFile.secure_url
//         };
//     }

//     async uploadImages({ files, nameFolder = "users" }: { files: FileType[]; nameFolder?: string; }) {
//         return Promise.all(
//             files.map(file => this.uploadImage({ file, nameFolder }))
//         );
//     }
// }
// export const cloudService = new CloudService();