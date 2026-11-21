"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cloudService = exports.CloudService = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const lib_storage_1 = require("@aws-sdk/lib-storage");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const config_1 = require("../../config");
const node_crypto_1 = require("node:crypto");
const exception_1 = require("../exception");
class CloudService {
    client;
    constructor() {
        this.client = new client_s3_1.S3Client({
            region: config_1.REGION,
            credentials: {
                accessKeyId: config_1.AWS_S3_ACCESS_KEY_ID,
                secretAccessKey: config_1.AWS_S3_ACCESS_KEY_SECRET,
            }
        });
    }
    async uploadAsset({ Bucket = config_1.BUCKET_NAME, ACL = client_s3_1.ObjectCannedACL.private, file, path = "Public" }) {
        const command = new client_s3_1.PutObjectCommand({
            Bucket,
            Key: `${config_1.APP_NAME}/${path}/${(0, node_crypto_1.randomUUID)()}_${file.originalname}`,
            ACL,
            Body: file.buffer,
            ContentType: file.mimetype,
        });
        if (!command.input.Key) {
            throw new exception_1.BadRequestException("Fail to upload this asset");
        }
        await this.client.send(command);
        return command.input.Key;
    }
    async uploadLargeAsset({ Bucket = config_1.BUCKET_NAME, ACL = client_s3_1.ObjectCannedACL.private, file, path = "Public", partSize = 5 }) {
        const upload = new lib_storage_1.Upload({
            client: this.client,
            params: {
                Bucket,
                Key: `${config_1.APP_NAME}/${path}/${(0, node_crypto_1.randomUUID)()}_${file.originalname}`,
                ACL,
                Body: file.buffer,
            },
            partSize: Math.max(partSize * 1024 * 1024, 5 * 1024 * 1024)
        });
        upload.on("httpUploadProgress", (progress) => {
            console.log(`Upload is ${Math.round(progress.loaded / progress.total * 100)}%`);
        });
        return await upload.done();
    }
    async uploadAssets({ Bucket = config_1.BUCKET_NAME, ACL = client_s3_1.ObjectCannedACL.private, files, path = "Public" }) {
        const urls = await Promise.all(files.map((file) => this.uploadAsset({ Bucket, ACL, file, path })));
        return urls.map((file) => { return file; });
    }
    async getAsset({ Bucket = config_1.BUCKET_NAME, Key }) {
        const command = new client_s3_1.GetObjectCommand({
            Bucket,
            Key,
        });
        return await this.client.send(command);
    }
    async deleteAsset({ Bucket = config_1.BUCKET_NAME, Key }) {
        const command = new client_s3_1.DeleteObjectCommand({
            Bucket,
            Key,
        });
        return await this.client.send(command);
    }
    async deleteAssets({ Bucket = config_1.BUCKET_NAME, Keys }) {
        const command = new client_s3_1.DeleteObjectsCommand({
            Bucket,
            Delete: {
                Objects: Keys.map((key) => { return { Key: key }; })
            }
        });
        return await this.client.send(command);
    }
    async listFilesDir({ Bucket = config_1.BUCKET_NAME, prefix }) {
        const command = new client_s3_1.ListObjectsV2Command({
            Bucket,
            Prefix: `${config_1.APP_NAME}/${prefix}`
        });
        return await this.client.send(command);
    }
    async deleteFilesDir({ Bucket = config_1.BUCKET_NAME, prefix }) {
        const { Contents } = await this.listFilesDir({ Bucket, prefix });
        const Keys = Contents?.map(content => content.Key);
        return await this.deleteAssets({ Bucket, Keys });
    }
    async createUploadPreSignedAssetLink({ Bucket = config_1.BUCKET_NAME, ContentType, path = "Public", originalname, expiresIn = config_1.AWS_S3_PRE_SIGNED_URL_EXPIRES_IN, }) {
        const command = new client_s3_1.PutObjectCommand({
            Bucket,
            Key: `${config_1.APP_NAME}/${path}/${(0, node_crypto_1.randomUUID)()}_${originalname}`,
            ContentType,
        });
        if (!command.input.Key) {
            throw new exception_1.BadRequestException("Fail to upload this asset");
        }
        const url = await (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn });
        return { url, Key: command.input.Key };
    }
}
exports.CloudService = CloudService;
exports.cloudService = new CloudService();
