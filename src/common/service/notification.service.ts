import { App, cert, initializeApp } from 'firebase-admin';
import { getMessaging } from 'firebase-admin/messaging';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cacheService, CacheService } from './index';
import { IdType } from '../types';
const serviceAccount = JSON.parse(readFileSync(resolve("./src/config/firebase-admin.json"), 'utf8'))
export class NotificationService {
    private readonly cacheService: CacheService;
    private readonly client: App;
    constructor() {
        this.client = initializeApp({
            credential: cert(serviceAccount)
        });
        this.cacheService = cacheService;
    }
    key({ userId }: { userId: IdType }) {
        return `User:FCM:${userId.toString()}`
    }
    async addFCM({ userId, FCM }: { userId: IdType, FCM: string }) {
        return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCM })
    }
    async removeFCM({ userId, FCM }: { userId: IdType, FCM: string }) {
        return await this.cacheService.sRem({ key: this.key({ userId }), value: FCM })
    }
    async getFCMsByUser({ userId }: { userId: IdType }) {
        return await this.cacheService.sMembers({ key: this.key({ userId }) })
    }
    async hasFCMs({ userId }: { userId: IdType }) {
        return await this.cacheService.sCard({ key: this.key({ userId }) })
    }
    async removeFCMUser({ userId }: { userId: IdType }) {
        return await this.cacheService.del({ key: this.key({ userId }) })
    }
    async getFCMsByUsers({ userIds }: { userIds: IdType[] }) {
        if (!userIds.length) return [];
        const result = await Promise.all(
            userIds.map(userId => this.getFCMsByUser({ userId }))
        );
        return [...new Set(result.flat())];
    }
    async sendNotification({
        token,
        notification
    }: {
        token: string,
        notification: { title: string, body: string, imageUrl?: string }
    }) {
        return await getMessaging(this.client).send({
            token,
            notification,
        })
    }
    async sendNotifications({
        tokens,
        notification
    }: {
        tokens: string[],
        notification: { title: string, body: string, imageUrl?: string }
    }) {
        return await Promise.allSettled(tokens.map(token => this.sendNotification({ token, notification })))
    }
}
export const notificationService = new NotificationService()