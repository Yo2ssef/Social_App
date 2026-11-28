"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reactionSchema = exports.updatePostSchema = exports.getPostSchema = exports.getPostsUserSchema = exports.createPostSchema = void 0;
const zod_1 = __importDefault(require("zod"));
const utils_1 = require("../../common/utils");
const enum_1 = require("../../common/enum");
const { content, file, id, page, limit, booleanFormData } = utils_1.generalValidationFields;
const createPostSchema = (lang) => {
    return zod_1.default.object({
        body: zod_1.default.strictObject({
            content: content(lang).optional(),
            mentions: zod_1.default.array(id(lang)).min(1).max(5).optional(),
            allowShare: booleanFormData(lang).default(true).optional(),
            allowComments: booleanFormData(lang).default(true).optional(),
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
            mentions: zod_1.default.array(id(lang)).min(1).max(5).optional(),
            removeMentions: zod_1.default.array(id(lang)).min(1).max(5).optional(),
            allowShare: booleanFormData(lang).optional(),
            allowComments: booleanFormData(lang).optional(),
            privacy: zod_1.default.enum(enum_1.PrivacyEnum).optional(),
            removeAttachments: zod_1.default.array(zod_1.default.string()).optional(),
        }),
        files: zod_1.default.array(file({ lang, fieldname: "attachments" })).max(3).optional(),
        params: zod_1.default.strictObject({
            id: id(lang)
        })
    }).superRefine((data, ctx) => {
        const { mentions = [], removeMentions = [] } = data.body;
        data.body.mentions = [...new Set(mentions)];
        data.body.removeMentions = [...new Set(removeMentions)];
        const mentionsSet = new Set(data.body.mentions);
        const hasConflict = data.body.removeMentions.some(id => mentionsSet.has(id));
        if (hasConflict) {
            ctx.addIssue({
                code: "custom",
                path: ["mentions", "removeMentions"],
                message: "The same user cannot be added and removed simultaneously."
            });
        }
        if (data.files?.length) {
            data.files = [...new Set(data.files)];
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
            }).default(enum_1.ReactionEnum.LIKE).optional()
        }),
        params: zod_1.default.strictObject({
            id: id(lang)
        })
    });
};
exports.reactionSchema = reactionSchema;
