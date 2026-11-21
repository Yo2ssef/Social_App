"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = exports.NotificationService = void 0;
const firebase_admin_1 = require("firebase-admin");
const messaging_1 = require("firebase-admin/messaging");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const index_1 = require("./index");
const serviceAccount = JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.resolve)("./src/config/firebase-admin.json"), 'utf8'));
class NotificationService {
    cacheService;
    client;
    constructor() {
        this.client = (0, firebase_admin_1.initializeApp)({
            credential: (0, firebase_admin_1.cert)(serviceAccount)
        });
        this.cacheService = index_1.cacheService;
    }
    key({ userId }) {
        return `User:FCM:${userId.toString()}`;
    }
    async addFCM({ userId, FCM }) {
        return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCM });
    }
    async removeFCM({ userId, FCM }) {
        return await this.cacheService.sRem({ key: this.key({ userId }), value: FCM });
    }
    async getFCMsByUser({ userId }) {
        return await this.cacheService.sMembers({ key: this.key({ userId }) });
    }
    async hasFCMs({ userId }) {
        return await this.cacheService.sCard({ key: this.key({ userId }) });
    }
    async removeFCMUser({ userId }) {
        return await this.cacheService.del({ key: this.key({ userId }) });
    }
    async getFCMsByUsers({ userIds }) {
        if (!userIds.length)
            return [];
        const result = await Promise.all(userIds.map(userId => this.getFCMsByUser({ userId })));
        return [...new Set(result.flat())];
    }
    async sendNotification({ token, notification }) {
        return await (0, messaging_1.getMessaging)(this.client).send({
            token,
            notification,
        });
    }
    async sendNotifications({ tokens, notification }) {
        return await Promise.allSettled(tokens.map(token => this.sendNotification({ token, notification })));
    }
}
exports.NotificationService = NotificationService;
exports.notificationService = new NotificationService();
