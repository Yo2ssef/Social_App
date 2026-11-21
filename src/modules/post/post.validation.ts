import z from 'zod';
import { generalValidationFields } from '../../common/utils';
import { languageEnum, PrivacyEnum, ReactionEnum } from '../../common/enum';
const { content, file, id, page, limit } = generalValidationFields;
export const createPostSchema = (lang: languageEnum) => {
    return z.object({
        body: z.strictObject({
            content: content(lang).optional(),
            mentions: z.array(id(lang)).min(1).max(5).optional(),
            allowShare: z.coerce.boolean().default(true).optional(),
            privacy: z.enum(PrivacyEnum).default(PrivacyEnum.PUBLIC).optional()
        }),
        files: z.array(file({ lang, fieldname: "attachments" })).max(3).optional()
    }).superRefine((data, ctx) => {
        if (!data.body?.content?.length && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ["content", "files"],
                message: "Message content or file attachment is required."
            })
        }
        if (data.body.mentions?.length) {
            data.body.mentions = [...new Set(data.body.mentions)]
        }
    })
}
export const getPostsUserSchema = (lang: languageEnum) => {
    return z.object({
        query: z.strictObject({
            page: page(lang),
            limit: limit(lang)
        })
    })
}
export const getPostSchema = (lang: languageEnum) => {
    return z.object({
        params: z.strictObject({
            id: id(lang)
        })
    })
}
export const updatePostSchema = (lang: languageEnum) => {
    return z.object({
        body: z.strictObject({
            content: content(lang).optional(),
            allowShare: z.coerce.boolean().default(true).optional(),
            privacy: z.enum(PrivacyEnum).default(PrivacyEnum.PUBLIC).optional()
        }),
        files: z.array(file({ lang, fieldname: "attachments" })).max(3).optional(),
        params: z.strictObject({
            id: id(lang)
        })
    }).superRefine((data, ctx) => {
        if (!data.body?.content && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ["content", "files"],
                message: "Message content or file attachment is required."
            })
        }
    })
}
export const reactionSchema = (lang: languageEnum) => {
    return z.object({
        body: z.strictObject({
            reaction: z.enum(ReactionEnum, {
                error: lang == languageEnum.EN ?
                    "Invalid reaction type. Valid values are: like, Love, Happy, Sad." :
                    "نوع التفاعل غير صالح. القيم الصحيحة هي: like, Love, Happy, Sad."
            }).default(ReactionEnum.LIKE)
        }),
        params: z.strictObject({
            id: id(lang)
        })
    })
}