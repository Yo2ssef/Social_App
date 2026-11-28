"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seenNotificationSchema = exports.getNotificationSchema = exports.getFollowSchema = exports.suggestionsSchema = exports.coverImageSchema = exports.userProfileImageSchema = exports.allUsersSchema = exports.getUserSchema = exports.userDataSchemaToUpdate = exports.tokenSchema = void 0;
const zod_1 = __importDefault(require("zod"));
const utils_1 = require("../../common/utils");
const enum_1 = require("../../common/enum");
const { userName, phone, dateOfBirth, gender, jwt, id, file, page, limit, booleanFormData } = utils_1.generalValidationFields;
const tokenSchema = (lang) => {
    return zod_1.default.object({
        token: jwt(lang)
    });
};
exports.tokenSchema = tokenSchema;
const userDataSchemaToUpdate = (lang) => {
    return zod_1.default.object({
        body: zod_1.default.strictObject({
            userName: userName(lang).optional(),
            phone: phone(lang).optional(),
            dateOfBirth: dateOfBirth(lang).optional(),
            gender: gender(lang).optional()
        })
    });
};
exports.userDataSchemaToUpdate = userDataSchemaToUpdate;
const getUserSchema = (lang) => {
    return zod_1.default.object({
        params: zod_1.default.strictObject({
            id: id(lang)
        })
    });
};
exports.getUserSchema = getUserSchema;
const allUsersSchema = (lang) => {
    return zod_1.default.object({
        query: zod_1.default.strictObject({
            userName: zod_1.default.string().min(3).max(20).regex(/^[a-zA-Z]+(?: [a-zA-Z]+)?$/).optional(),
            page: page(lang),
            limit: limit(lang)
        })
    });
};
exports.allUsersSchema = allUsersSchema;
const userProfileImageSchema = (lang) => {
    return zod_1.default.object({
        file: file({ lang, fieldname: "avatar" }).optional()
    });
};
exports.userProfileImageSchema = userProfileImageSchema;
const coverImageSchema = (lang) => {
    return zod_1.default.object({
        files: zod_1.default.array(file({ lang, fieldname: "attachment" })).max(2).optional()
    });
};
exports.coverImageSchema = coverImageSchema;
const suggestionsSchema = (lang) => {
    return zod_1.default.object({
        query: zod_1.default.strictObject({
            limit: limit(lang)
        })
    });
};
exports.suggestionsSchema = suggestionsSchema;
const getFollowSchema = (lang) => {
    return zod_1.default.object({
        params: zod_1.default.strictObject({
            id: id(lang)
        }),
        query: zod_1.default.strictObject({
            page: page(lang),
            limit: limit(lang)
        })
    });
};
exports.getFollowSchema = getFollowSchema;
const getNotificationSchema = (lang) => {
    return zod_1.default.object({
        query: zod_1.default.strictObject({
            page: page(lang),
            limit: limit(lang),
            isSeen: booleanFormData(lang).optional()
        })
    });
};
exports.getNotificationSchema = getNotificationSchema;
const seenNotificationSchema = (lang) => {
    return zod_1.default.object({
        body: zod_1.default.object({
            action: zod_1.default.enum(enum_1.NotificationSeenEnum).default(enum_1.NotificationSeenEnum.ONE).optional()
        }),
        params: zod_1.default.strictObject({
            id: id(lang)
        })
    }).superRefine((data, ctx) => {
        if (data.body.action === enum_1.NotificationSeenEnum.ONE && !data.params.id) {
            ctx.addIssue({
                code: "custom",
                path: ["action", "params"],
                message: "Notification ID is required when action is set to ONE.",
            });
        }
    });
};
exports.seenNotificationSchema = seenNotificationSchema;
