"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reactionSchema = exports.updatePostSchema = exports.getPostSchema = exports.getPostsUserSchema = exports.createPostSchema = void 0;
const zod_1 = __importDefault(require("zod"));
const utils_1 = require("../../common/utils");
const enum_1 = require("../../common/enum");
const { content, file, id, page, limit } = utils_1.generalValidationFields;
const createPostSchema = (lang) => {
    return zod_1.default.object({
        body: zod_1.default.strictObject({
            content: content(lang).optional(),
            mentions: zod_1.default.array(id(lang)).min(1).max(5).optional(),
            allowShare: zod_1.default.coerce.boolean().default(true).optional(),
            privacy: zod_1.default.enum(enum_1.PrivacyEnum).default(enum_1.PrivacyEnum.PUBLIC).optional()
        }),
        files: zod_1.default.array(file({ lang, fieldname: "attachments" })).max(3).optional()
    }).superRefine((data, ctx) => {
        if (!data.body?.content?.length && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ["content", "files"],
                message: "Message content or file attachment is required."
            });
        }
        if (data.body.mentions?.length) {
            data.body.mentions = [...new Set(data.body.mentions)];
        }
    });
};
exports.createPostSchema = createPostSchema;
const getPostsUserSchema = (lang) => {
    return zod_1.default.object({
        query: zod_1.default.strictObject({
            page: page(lang),
            limit: limit(lang)
        })
    });
};
exports.getPostsUserSchema = getPostsUserSchema;
const getPostSchema = (lang) => {
    return zod_1.default.object({
        params: zod_1.default.strictObject({
            id: id(lang)
        })
    });
};
exports.getPostSchema = getPostSchema;
const updatePostSchema = (lang) => {
    return zod_1.default.object({
        body: zod_1.default.strictObject({
            content: content(lang).optional(),
            allowShare: zod_1.default.coerce.boolean().default(true).optional(),
            privacy: zod_1.default.enum(enum_1.PrivacyEnum).default(enum_1.PrivacyEnum.PUBLIC).optional()
        }),
        files: zod_1.default.array(file({ lang, fieldname: "attachments" })).max(3).optional(),
        params: zod_1.default.strictObject({
            id: id(lang)
        })
    }).superRefine((data, ctx) => {
        if (!data.body?.content && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ["content", "files"],
                message: "Message content or file attachment is required."
            });
        }
    });
};
exports.updatePostSchema = updatePostSchema;
const reactionSchema = (lang) => {
    return zod_1.default.object({
        body: zod_1.default.strictObject({
            reaction: zod_1.default.enum(enum_1.ReactionEnum, {
                error: lang == enum_1.languageEnum.EN ?
                    "Invalid reaction type. Valid values are: like, Love, Happy, Sad." :
                    "نوع التفاعل غير صالح. القيم الصحيحة هي: like, Love, Happy, Sad."
            }).default(enum_1.ReactionEnum.LIKE)
        }),
        params: zod_1.default.strictObject({
            id: id(lang)
        })
    });
};
exports.reactionSchema = reactionSchema;
